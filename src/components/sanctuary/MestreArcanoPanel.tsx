"use client";

import Image from "next/image";
import { FormEvent, useRef, useState } from "react";

import type { MestreArcanoHelpLevel } from "@/domains/intelligence";

type AgentResponse = {
  output?: unknown;
  error?: unknown;
};

const STARTER_PROMPTS = [
  {
    text: "O que devo estudar agora?",
    helpLevel: "unspecified",
  },
  {
    text: "Quero tentar primeiro. Me dê uma pista sem entregar a resposta.",
    helpLevel: "hint",
  },
  {
    text: "Ajude-me a decompor o problema em passos.",
    helpLevel: "decomposition",
  },
  {
    text: "Quero a resposta direta e depois verifico se entendi.",
    helpLevel: "direct-answer",
  },
] as const satisfies readonly {
  text: string;
  helpLevel: MestreArcanoHelpLevel;
}[];

const arcaneCore = "/assets/intelligence/aa-arcane-core.svg";

/**
 * Normaliza erros de requisição para exibição: usa a mensagem do `Error`
 * quando disponível e o texto de reserva (`fallback`) para qualquer outra
 * falha.
 */
function requestErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

/**
 * Lê o corpo da resposta como JSON, devolvendo `null` quando ele não é JSON
 * válido (ex.: página de erro de um intermediário). Sem isso, o `SyntaxError`
 * do parser vazaria como mensagem técnica para o estudante.
 */
async function parseAgentResponse(response: Response): Promise<AgentResponse | null> {
  try {
    return (await response.json()) as AgentResponse;
  } catch {
    return null;
  }
}

/** True when the response succeeded and carries the agent's textual output. */
function hasAgentOutput(
  response: Response,
  payload: AgentResponse | null,
): payload is AgentResponse & { output: string } {
  return (
    response.ok && payload !== null && typeof payload.output === "string"
  );
}

/** The error reported by the server when the payload carries one, else the fallback. */
function agentResponseError(
  payload: AgentResponse | null,
  fallbackError: string,
): Error {
  return new Error(
    payload && typeof payload.error === "string" ? payload.error : fallbackError,
  );
}

const PENDING_COMPARISON_KEY_STORAGE = "aa:mestre-comparison-pending-key";
const LEGACY_MISSING_MESSAGE_ERROR = "Informe uma mensagem para o Mestre Arcano.";
const ROLLOUT_UNAVAILABLE_ERROR =
  "A comparação está temporariamente indisponível durante uma atualização. Tente novamente em instantes.";

/**
 * Calcula uma impressão digital SHA-256 dos textos normalizados para
 * reutilizar a chave de idempotência após recarregar a aba sem gravar o
 * conteúdo das fontes no `sessionStorage`.
 */
async function hashComparisonPayload(
  body: Record<string, unknown>,
): Promise<string | null> {
  try {
    if (!globalThis.crypto?.subtle) return null;
    const encoded = new TextEncoder().encode(JSON.stringify(body));
    const digest = await globalThis.crypto.subtle.digest("SHA-256", encoded);
    return Array.from(new Uint8Array(digest), (byte) =>
      byte.toString(16).padStart(2, "0"),
    ).join("");
  } catch {
    return null;
  }
}

type StoredComparisonKey = { fingerprint: string; key: string };

/** Narrow untrusted JSON to a plain object before reading its fields. */
function isStoredComparisonRecord(
  value: unknown,
): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/** Check that the stored request still belongs to the current source fingerprint. */
function hasMatchingComparisonFingerprint(
  stored: Record<string, unknown>,
  fingerprint: string,
): boolean {
  return stored.fingerprint === fingerprint;
}

/** Accept only keys supported by the server's idempotency contract. */
function isValidStoredComparisonKey(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9._~-]{1,128}$/.test(value);
}

/** Validate stored data before reusing a pending comparison key. */
function isStoredComparisonKey(
  value: unknown,
  fingerprint: string,
): value is StoredComparisonKey {
  return (
    isStoredComparisonRecord(value) &&
    hasMatchingComparisonFingerprint(value, fingerprint) &&
    isValidStoredComparisonKey(value.key)
  );
}

/** Read the pending idempotency key from sessionStorage if its hash matches. */
function readStoredComparisonKey(fingerprint: string | null): string | null {
  if (!fingerprint) return null;
  try {
    const raw = globalThis.sessionStorage?.getItem(PENDING_COMPARISON_KEY_STORAGE);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isStoredComparisonKey(parsed, fingerprint) ? parsed.key : null;
  } catch {
    return null;
  }
}

/** Persist only the SHA-256 fingerprint and UUID key in sessionStorage. */
function writeStoredComparisonKey(fingerprint: string | null, key: string): void {
  if (!fingerprint) return;
  try {
    globalThis.sessionStorage?.setItem(
      PENDING_COMPARISON_KEY_STORAGE,
      JSON.stringify({ fingerprint, key }),
    );
  } catch {
    // Ignore storage unavailability (private browsing or quota limits).
  }
}

/** Remove any pending comparison key saved in sessionStorage. */
function clearStoredComparisonKey(): void {
  try {
    globalThis.sessionStorage?.removeItem(PENDING_COMPARISON_KEY_STORAGE);
  } catch {
    // Ignore storage unavailability.
  }
}

/** Identify the known rollout response that is safe to retry once. */
function isLegacyRolloutValidation(
  body: Record<string, unknown>,
  response: Response,
  payload: AgentResponse | null,
): boolean {
  return (
    body.mode === "source-comparison" &&
    response.status === 400 &&
    payload?.error === LEGACY_MISSING_MESSAGE_ERROR
  );
}

/** Whether the comparison result may exist even though this response is not definitive. */
function isUncertainComparisonResponse(
  response: Response,
  payload: AgentResponse | null,
): boolean {
  return (
    payload === null ||
    response.headers.get("Idempotency-Status") === "pending" ||
    (response.status >= 500 &&
      response.headers.get("Idempotency-Status") !== "completed")
  );
}

type MestreArcanoTransportResult = {
  response: Response;
  payload: AgentResponse | null;
};

/** Fetch and parse one request, preserving uncertainty for idempotent retries. */
async function fetchMestreArcanoResponse(
  fallbackError: string,
  idempotencyKey: string | undefined,
  headers: Record<string, string>,
  serializedBody: string,
): Promise<MestreArcanoTransportResult> {
  let response: Response;
  try {
    response = await fetch("/api/agent/mestre-arcano", {
      method: "POST",
      headers,
      body: serializedBody,
    });
  } catch (error) {
    if (idempotencyKey) throw new UncertainComparisonError(fallbackError);
    throw error;
  }
  return { response, payload: await parseAgentResponse(response) };
}

/** Translate a parsed response into output, a safe legacy retry, or an error. */
function resolveMestreArcanoResponse(
  body: Record<string, unknown>,
  fallbackError: string,
  idempotencyKey: string | undefined,
  response: Response,
  payload: AgentResponse | null,
): string | null {
  if (hasAgentOutput(response, payload)) return payload.output;
  if (isLegacyRolloutValidation(body, response, payload)) return null;

  const error = agentResponseError(payload, fallbackError);
  if (idempotencyKey && isUncertainComparisonResponse(response, payload)) {
    throw new UncertainComparisonError(error.message);
  }
  throw error;
}

/** Execute one request attempt and return null only for safe legacy validation retries. */
async function sendMestreArcanoRequest(
  body: Record<string, unknown>,
  fallbackError: string,
  idempotencyKey: string | undefined,
  headers: Record<string, string>,
  serializedBody: string,
): Promise<string | null> {
  const { response, payload } = await fetchMestreArcanoResponse(
    fallbackError,
    idempotencyKey,
    headers,
    serializedBody,
  );
  return resolveMestreArcanoResponse(
    body,
    fallbackError,
    idempotencyKey,
    response,
    payload,
  );
}

/**
 * Envia um payload JSON ao endpoint do Mestre Arcano e devolve a resposta
 * textual do agente. Reenvia uma vez apenas quando uma instância antiga rejeita
 * a validação antes de consumir cota ou chamar o modelo.
 */
async function postMestreArcanoRequest(
  body: Record<string, unknown>,
  fallbackError: string,
  idempotencyKey?: string,
): Promise<string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
  };
  const serializedBody = JSON.stringify(body);
  const firstResult = await sendMestreArcanoRequest(
    body, fallbackError, idempotencyKey, headers, serializedBody,
  );
  if (firstResult !== null) return firstResult;

  // This legacy validation happens before quota/model access, so one retry is safe.
  await new Promise((resolve) => setTimeout(resolve, 1000));
  const retryResult = await sendMestreArcanoRequest(
    body, fallbackError, idempotencyKey, headers, serializedBody,
  );
  if (retryResult !== null) return retryResult;
  throw new Error(ROLLOUT_UNAVAILABLE_ERROR);
}

/** The comparison outcome is uncertain; retain the same idempotency key for retry. */
class UncertainComparisonError extends Error {}

/**
 * Monta o corpo da requisição do modo `source-comparison`, incluindo a
 * origem somente quando informada (textos já normalizados pelo chamador).
 */
function comparisonRequestBody(
  sourceA: string,
  sourceB: string,
  origin: string,
): Record<string, unknown> {
  return {
    mode: "source-comparison",
    sourceA,
    sourceB,
    ...(origin ? { origin } : {}),
  };
}

/**
 * Devolve o texto de estado da comparação: envio em andamento, textos
 * prontos para comparar ou aguardando o preenchimento das duas fontes.
 */
function comparisonStatusText(
  pending: boolean,
  hasBothSources: boolean,
): string {
  if (pending) {
    return "Enviando fontes para comparação...";
  }

  return hasBothSources
    ? "Os dois textos foram preenchidos e estão prontos para comparação."
    : "Aguardando preenchimento dos dois textos";
}

type ComparisonFeedbackProps = {
  error: string | null;
  output: string | null;
};

/**
 * Blocos de feedback da comparação de fontes: alerta de erro (role="alert")
 * e resposta do modelo (aria-live="polite"), renderizados somente quando há
 * conteúdo.
 */
function ComparisonFeedback({ error, output }: ComparisonFeedbackProps) {
  return (
    <>
      {error ? (
        <div className="aa-empty aa-mestre-feedback" role="alert"><p>{error}</p></div>
      ) : null}
      {output ? (
        <div className="aa-mestre-response" aria-live="polite">
          <p className="aa-eyebrow">Comparação das fontes</p>
          <div>{output}</div>
        </div>
      ) : null}
    </>
  );
}

type MestreSourceFieldProps = {
  id: string;
  title: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
};

/**
 * Campo de texto obrigatório da comparação de fontes (primeiro ou segundo texto; F01-A/F01-B no servidor), com
 * rótulo, marcador de obrigatoriedade, textarea de até 3.000 caracteres e
 * dica de estado associada.
 */
function MestreSourceField({
  id,
  title,
  placeholder,
  value,
  onChange,
  disabled,
}: MestreSourceFieldProps) {
  return (
    <div className="aa-mestre-source-field">
      <label htmlFor={id}>
        {title} <span className="aa-mestre-source-required">Obrigatória</span>
      </label>
      <textarea
        id={id}
        className="aa-input aa-mestre-source-text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-describedby={`${id}-hint`}
        rows={8}
        maxLength={3000}
        required
        disabled={disabled}
      />
      <p className="aa-state-copy" id={`${id}-hint`}>
        Obrigatória · até 3.000 caracteres
      </p>
    </div>
  );
}

/**
 * Seção de comparação direta de fontes: mantém o estado dos dois textos
 * (F01-A/F01-B) e da origem opcional, envia o modo `source-comparison` ao
 * endpoint do Mestre Arcano e exibe o resultado ou o erro da comparação.
 */
function MestreSourceComparisonSection() {
  const [sourceA, setSourceA] = useState("");
  const [sourceB, setSourceB] = useState("");
  const [sourceOrigin, setSourceOrigin] = useState("");
  const [comparisonOutput, setComparisonOutput] = useState<string | null>(null);
  const [comparisonError, setComparisonError] = useState<string | null>(null);
  const [comparisonPending, setComparisonPending] = useState(false);
  const comparisonKey = useRef<string | null>(null);
  const hasBothSources = Boolean(sourceA.trim() && sourceB.trim());

  /**
   * Limpa o resultado e o erro da comparação anterior assim que qualquer
   * campo da seção é editado, evitando exibir resposta obsoleta que não
   * corresponde mais aos textos preenchidos.
   */
  function clearComparisonFeedback() {
    if (comparisonKey.current !== null) {
      comparisonKey.current = null;
      clearStoredComparisonKey();
    }
    setComparisonOutput(null);
    setComparisonError(null);
  }

  /**
   * Valida localmente os dois textos, envia a comparação ao endpoint do
   * Mestre Arcano e publica a resposta ou a mensagem de erro no estado da
   * seção, sempre limpando o resultado anterior antes da requisição.
   */
  async function submitSourceComparison(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalizedSourceA = sourceA.trim();
    const normalizedSourceB = sourceB.trim();
    const normalizedOrigin = sourceOrigin.trim();
    if (!normalizedSourceA || !normalizedSourceB || comparisonPending) return;

    setComparisonPending(true);
    setComparisonError(null);
    setComparisonOutput(null);

    const requestBody = comparisonRequestBody(
      normalizedSourceA,
      normalizedSourceB,
      normalizedOrigin,
    );
    const fingerprint = await hashComparisonPayload(requestBody);
    const key =
      comparisonKey.current ??
      readStoredComparisonKey(fingerprint) ??
      crypto.randomUUID();
    comparisonKey.current = key;
    writeStoredComparisonKey(fingerprint, key);
    try {
      const output = await postMestreArcanoRequest(
        requestBody,
        "Não foi possível comparar as fontes.",
        key,
      );
      comparisonKey.current = null;
      clearStoredComparisonKey();
      setComparisonOutput(output);
    } catch (requestError) {
      // Keep the key until a definitive response, or until the student edits the input.
      if (!(requestError instanceof UncertainComparisonError)) {
        comparisonKey.current = null;
        clearStoredComparisonKey();
      }
      setComparisonError(
        requestErrorMessage(requestError, "Não foi possível comparar as fontes."),
      );
    } finally {
      setComparisonPending(false);
    }
  }

  return (
    <details className="aa-mestre-source-comparison">
      <summary className="aa-mestre-source-heading">
        <span className="aa-mestre-source-summary" id="mestre-source-comparison-title">
          Comparar dois textos
        </span>
      </summary>
      <p className="aa-state-copy">
        Cole dois trechos (por exemplo, duas versões de um resumo) para receber uma
        comparação. A origem é opcional; links informados não serão abertos
        automaticamente.
      </p>
      <form aria-labelledby="mestre-source-comparison-title" className="aa-mestre-source-form" onSubmit={submitSourceComparison}>
        <div className="aa-mestre-source-fields">
          <MestreSourceField
            id="mestre-source-a"
            title="Primeiro texto"
            placeholder="Cole aqui o primeiro texto..."
            value={sourceA}
            onChange={(value) => {
              setSourceA(value);
              clearComparisonFeedback();
            }}
            disabled={comparisonPending}
          />
          <MestreSourceField
            id="mestre-source-b"
            title="Segundo texto"
            placeholder="Cole aqui o segundo texto..."
            value={sourceB}
            onChange={(value) => {
              setSourceB(value);
              clearComparisonFeedback();
            }}
            disabled={comparisonPending}
          />
        </div>
        <div className="aa-mestre-source-field">
          <label htmlFor="mestre-source-origin">Origem (opcional)</label>
          <input
            id="mestre-source-origin"
            className="aa-input"
            value={sourceOrigin}
            onChange={(event) => {
              setSourceOrigin(event.target.value);
              clearComparisonFeedback();
            }}
            placeholder="Documento, URL ou referência"
            maxLength={500}
            disabled={comparisonPending}
          />
        </div>
        <p className="aa-state-copy" role="status" aria-live="polite">
          {comparisonStatusText(comparisonPending, hasBothSources)}
        </p>
        <button
          className="aa-button aa-button-primary"
          type="submit"
          disabled={!hasBothSources || comparisonPending}
        >
          {comparisonPending ? "Comparando..." : "Comparar os textos"}
        </button>
      </form>
      <ComparisonFeedback error={comparisonError} output={comparisonOutput} />
    </details>
  );
}

/**
 * Painel do Mestre Arcano no Santuário: consulta livre ao tutor com nível de
 * ajuda configurável, sugestões de perguntas e a seção de comparação direta
 * de fontes (F01-A/F01-B).
 */
export function MestreArcanoPanel() {
  const [input, setInput] = useState("");
  const [helpLevel, setHelpLevel] =
    useState<MestreArcanoHelpLevel>("unspecified");
  const [output, setOutput] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  /**
   * Envia a mensagem livre (com o nível de ajuda selecionado) ao endpoint do
   * Mestre Arcano e publica a resposta ou o erro, bloqueando reenvios
   * enquanto uma consulta estiver em andamento.
   */
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized = input.trim();
    if (!normalized || pending) return;

    setPending(true);
    setError(null);
    setOutput(null);

    try {
      const result = await postMestreArcanoRequest(
        {
          input: normalized,
          ...(helpLevel === "unspecified" ? {} : { helpLevel }),
        },
        "Não foi possível consultar o Mestre Arcano.",
      );
      setOutput(result);
    } catch (requestError) {
      setError(
        requestErrorMessage(
          requestError,
          "Não foi possível consultar o Mestre Arcano.",
        ),
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="aa-surface aa-mestre-panel" aria-labelledby="mestre-arcano-title">
      <div className="aa-mestre-header">
        <div className="aa-mestre-core" aria-hidden="true">
          <Image src={arcaneCore} alt="" width={72} height={72} priority />
        </div>
        <div className="aa-surface-header aa-mestre-header-copy">
          <div>
            <p className="aa-eyebrow">Inteligência · Mestre Arcano</p>
            <h2 id="mestre-arcano-title">Seu próximo passo pode começar aqui.</h2>
            <p>Consulte o tutor usando apenas o contexto autorizado da sua conta.</p>
          </div>
        </div>
      </div>

      <div className="aa-mestre-prompts" aria-label="Sugestões de perguntas">
        {STARTER_PROMPTS.map((prompt) => (
          <button
            className="aa-mestre-prompt"
            key={prompt.text}
            type="button"
            onClick={() => {
              setInput(prompt.text);
              setHelpLevel(prompt.helpLevel);
            }}
            disabled={pending}
          >
            {prompt.text}
          </button>
        ))}
      </div>

      <form className="aa-mestre-form" onSubmit={submit}>
        <label className="aa-visually-hidden" htmlFor="mestre-arcano-input">
          Mensagem para o Mestre Arcano
        </label>
        <textarea
          id="mestre-arcano-input"
          className="aa-input aa-mestre-input"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Pergunte sobre seu estudo, planejamento ou próximo passo..."
          rows={3}
          maxLength={8000}
          disabled={pending}
        />
        <label className="aa-mestre-help-label" htmlFor="mestre-arcano-help-level">Como prefere receber ajuda?</label>
        <select
          id="mestre-arcano-help-level"
          className="aa-input"
          value={helpLevel}
          onChange={(event) =>
            setHelpLevel(event.target.value as MestreArcanoHelpLevel)
          }
          disabled={pending}
        >
          <option value="unspecified">Sem preferência</option>
          <option value="hint">Uma pista</option>
          <option value="decomposition">Passo a passo</option>
          <option value="direct-answer">Resposta direta</option>
        </select>
        <button
          className="aa-button aa-button-primary"
          type="submit"
          disabled={pending || !input.trim()}
        >
          {pending ? "Consultando..." : "Consultar Mestre Arcano"}
        </button>
      </form>

      {error ? (
        <div className="aa-empty aa-mestre-feedback" role="alert">
          <p>{error}</p>
        </div>
      ) : null}

      {output ? (
        <div className="aa-mestre-response" aria-live="polite">
          <p className="aa-eyebrow">Resposta</p>
          <div>{output}</div>
        </div>
      ) : null}

      <MestreSourceComparisonSection />
    </section>
  );
}
