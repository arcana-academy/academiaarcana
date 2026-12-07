import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { executeMestreArcano } from "@/application/intelligence/execute-mestre-arcano";
import { resolveMestreArcanoHelpLevel } from "@/domains/intelligence";
import { createClient } from "@/lib/supabase/server";
import {
  runMestreArcano,
  runMestreArcanoSourceComparison,
} from "@/infrastructure/openai/mestre-arcano";
import { createMestreArcanoToolContext } from "@/infrastructure/openai/mestre-arcano-tool-context";
import {
  decryptMicrosoftSharePointCredentials,
  encryptMicrosoftSharePointCredentials,
  getValidMicrosoftSharePointCredentials,
  MICROSOFT_SHAREPOINT_CREDENTIALS_COOKIE,
} from "@/infrastructure/integrations/microsoft-sharepoint";
import { getAuthenticatedUserClaims } from "@/lib/auth/get-authenticated-user-claims";
import { consumeApiRateLimit } from "@/application/security/api-rate-limit";
import { SupabaseApiRateLimitRepository } from "@/infrastructure/supabase/security/api-rate-limit-repository";
import { apiRateLimitResponse } from "@/lib/http/api-rate-limit-response";
import {
  beginComparison,
  comparisonInputHash,
  finishComparison,
  type ComparisonReservation,
} from "@/infrastructure/supabase/intelligence/mestre-comparison-idempotency";

export const dynamic = "force-dynamic";

const MAX_MESSAGE_LENGTH = 8000;
const MAX_SOURCE_TEXT_LENGTH = 3000;
const MAX_SOURCE_ORIGIN_LENGTH = 500;
const MAX_COMPARISON_INPUT_LENGTH = 16000;
// Teto de bytes do corpo bruto, aplicado ANTES do parse JSON: o maior payload
// legítimo é a mensagem de 8.000 caracteres com o pior escaping JSON (\uXXXX,
// 6 bytes por caractere) ≈ 48 KB, então 64 KiB nunca recusa uma requisição
// válida e impede que um corpo enorme seja materializado em memória antes dos
// limites de campo e do rate limit.
const MAX_REQUEST_BODY_BYTES = 65_536;
// Prazo de parede para a leitura completa do corpo: um stream que para de
// avançar não pode segurar a requisição (e o rate limit) indefinidamente.
// Privado: route.ts só pode exportar handlers e configuração do Next. O
// teste de estouro (route.test.ts) referencia este valor com fake timers.
const BODY_READ_TIMEOUT_MS = 10_000;

type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>;

type JsonErrorResponse = ReturnType<typeof NextResponse.json>;

type MestreArcanoHelpLevelValue = NonNullable<
  ReturnType<typeof resolveMestreArcanoHelpLevel>
>;

/**
 * Resultado de uma etapa de parsing/validação: ou o valor pronto para uso
 * (`ok: true`) ou a resposta de erro que deve ser devolvida ao cliente
 * (`ok: false`).
 */
type StepResult<T> =
  | { ok: true; value: T }
  | { ok: false; response: JsonErrorResponse };

/**
 * Restringe um corpo JSON já parseado a um objeto simples (ou `null`):
 * JSON pode ser `null`, array ou primitivo, e nada deve ser dereferenciado
 * antes dessa validação.
 */
function asPayloadObject(body: unknown): Record<string, unknown> | null {
  return typeof body === "object" && body !== null && !Array.isArray(body)
    ? (body as Record<string, unknown>)
    : null;
}

/**
 * Monta o payload JSON determinístico da tarefa de comparação de fontes,
 * identificando os trechos como F01-A (v1.0) e F01-B (v1.1) e incluindo a
 * origem opcional somente quando informada.
 */
function buildSourceComparisonInput(
  sourceA: string,
  sourceB: string,
  origin?: string,
): string {
  return JSON.stringify({
    task: "compare-source-texts",
    sources: [
      { id: "F01-A", title: "Seção 3.2 da v1.0", text: sourceA },
      { id: "F01-B", title: "Seção 3.2 da v1.1", text: sourceB },
    ],
    ...(origin ? { origin } : {}),
  });
}

/** True when the declared `Content-Length` already exceeds the body limit. */
function declaresOversizedBody(request: Request): boolean {
  const declaredLength = Number(request.headers.get("content-length"));
  return (
    Number.isInteger(declaredLength) && declaredLength > MAX_REQUEST_BODY_BYTES
  );
}

/** O stream do corpo parou de avançar antes do prazo de leitura. */
class BodyReadTimeoutError extends Error {}

/**
 * Acumula os chunks do corpo até o limite de bytes, devolvendo `null` quando
 * ele é excedido — sem materializar o corpo inteiro.
 */
async function readCappedChunks(
  reader: ReadableStreamDefaultReader<Uint8Array>,
): Promise<string | null> {
  const decoder = new TextDecoder();
  let receivedBytes = 0;
  let text = "";

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;

    receivedBytes += value.byteLength;
    if (receivedBytes > MAX_REQUEST_BODY_BYTES) {
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }

  return text + decoder.decode();
}

/**
 * Rejeita com `BodyReadTimeoutError` quando a leitura não termina no prazo,
 * para que um upload lento ou parado não mantenha a requisição aberta até a
 * infraestrutura encerrá-la.
 */
async function withBodyReadDeadline(
  read: Promise<string | null>,
): Promise<string | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    return await Promise.race([
      read,
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(
          () => reject(new BodyReadTimeoutError()),
          BODY_READ_TIMEOUT_MS,
        );
      }),
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

/**
 * Lê o corpo como texto dentro do limite de bytes e do prazo de leitura, e
 * devolve `null` quando o limite é excedido. A contagem de bytes pega os
 * casos em que `Content-Length` está ausente ou mente (corpo em stream); o
 * `finally` devolve o reader e aborta leituras pendentes — inclusive quando
 * o próprio cancelamento falha.
 */
async function readBodyWithinLimit(request: Request): Promise<string | null> {
  if (declaresOversizedBody(request)) {
    return null;
  }

  if (!request.body) {
    return "";
  }

  const reader = request.body.getReader();
  try {
    return await withBodyReadDeadline(readCappedChunks(reader));
  } finally {
    // Sem await de propósito: o cancelamento de um stream travado pode nunca
    // terminar no runtime Node, e a resposta (408/400/413) não pode depender
    // dele. O `.catch` evita rejeição não tratada quando o cancelamento falha.
    reader.cancel().catch(() => undefined);
  }
}

/** Resposta 413 para corpos acima do limite de bytes. */
function oversizedBodyResponse(): JsonErrorResponse {
  return NextResponse.json(
    { error: "O corpo da requisição excede o limite permitido." },
    { status: 413 },
  );
}

/** Resposta 400 para corpo que não é JSON válido. */
function invalidJsonResponse(): JsonErrorResponse {
  return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
}

/**
 * Converte falhas da leitura do corpo em respostas 4xx controladas: 408 para
 * o prazo expirado e 400 para erros do stream (ex.: conexão interrompida no
 * meio do envio). Nenhuma delas pode virar 500.
 */
function bodyReadFailureResponse(error: unknown): JsonErrorResponse {
  if (error instanceof BodyReadTimeoutError) {
    return NextResponse.json(
      { error: "A leitura do corpo da requisição expirou." },
      { status: 408 },
    );
  }

  return NextResponse.json(
    { error: "O corpo da requisição não pôde ser lido." },
    { status: 400 },
  );
}

/**
 * Faz o parse do texto já limitado ao objeto de payload, devolvendo
 * `undefined` quando o texto não é JSON válido.
 */
function parseBodyText(
  rawBody: string,
): Record<string, unknown> | null | undefined {
  try {
    return asPayloadObject(JSON.parse(rawBody));
  } catch {
    return undefined;
  }
}

/**
 * Valida o campo `mode`: ausente (mensagem livre) ou `"source-comparison"`
 * são aceitos; qualquer outro valor devolve a resposta 400.
 */
function invalidModeResponse(
  payload: Record<string, unknown> | null,
): JsonErrorResponse | null {
  const mode = payload ? payload.mode : undefined;

  if (mode !== undefined && mode !== "source-comparison") {
    return NextResponse.json(
      { error: "Modo de consulta inválido." },
      { status: 400 },
    );
  }

  return null;
}

/** Indica se o payload é uma requisição do modo de comparação de fontes. */
function isSourceComparisonMode(
  payload: Record<string, unknown> | null,
): boolean {
  return payload !== null && payload.mode === "source-comparison";
}

/**
 * Lê o corpo da requisição como JSON e valida o campo `mode`, devolvendo o
 * payload (possivelmente `null`) e se a requisição é uma comparação de
 * fontes. Corpo acima do limite de bytes vira 413; leitura interrompida ou
 * lenta demais vira 400/408; corpo malformado ou modo desconhecido viram
 * resposta 400.
 */
async function parseValidatedPayload(
  request: Request,
): Promise<
  StepResult<{
    payload: Record<string, unknown> | null;
    isSourceComparison: boolean;
  }>
> {
  let rawBody: string | null;
  try {
    rawBody = await readBodyWithinLimit(request);
  } catch (error) {
    return { ok: false, response: bodyReadFailureResponse(error) };
  }

  if (rawBody === null) {
    return { ok: false, response: oversizedBodyResponse() };
  }

  const payload = parseBodyText(rawBody);
  if (payload === undefined) {
    return { ok: false, response: invalidJsonResponse() };
  }

  const modeFailure = invalidModeResponse(payload);
  if (modeFailure) {
    return { ok: false, response: modeFailure };
  }

  return {
    ok: true,
    value: { payload, isSourceComparison: isSourceComparisonMode(payload) },
  };
}

/**
 * Indica se o valor recebido é um texto não vazio (após trim), usado para
 * validar campos obrigatórios sem repetir checagens de tipo.
 */
function hasNonEmptyText(value: unknown): value is string {
  return typeof value === "string" && Boolean(value.trim());
}

/**
 * Valida os textos das duas fontes da comparação: obrigatórios, não vazios e
 * com no máximo 3.000 caracteres cada. Devolve os textos normalizados (trim)
 * e a origem ainda não validada, preservando a ordem original das respostas
 * (400 para tipo/conteúdo, 413 para tamanho).
 */
function validateComparisonSourceTexts(
  payload: Record<string, unknown> | null,
): StepResult<{ sourceA: string; sourceB: string; origin: unknown }> {
  const sourceA = payload?.sourceA;
  const sourceB = payload?.sourceB;

  if (!hasNonEmptyText(sourceA) || !hasNonEmptyText(sourceB)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Informe os dois textos para comparar." },
        { status: 400 },
      ),
    };
  }

  // O limite vale para o texto bruto: validar só depois do trim permitiria
  // contornar o teto anunciado inflando o corpo com espaços em branco.
  if (
    sourceA.length > MAX_SOURCE_TEXT_LENGTH ||
    sourceB.length > MAX_SOURCE_TEXT_LENGTH
  ) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Cada texto deve ter no máximo 3.000 caracteres." },
        { status: 413 },
      ),
    };
  }

  const normalizedSourceA = sourceA.trim();
  const normalizedSourceB = sourceB.trim();

  return {
    ok: true,
    value: {
      sourceA: normalizedSourceA,
      sourceB: normalizedSourceB,
      origin: payload?.origin,
    },
  };
}

/**
 * Valida a origem opcional da comparação: quando informada deve ser texto
 * (400 caso contrário) com no máximo 500 caracteres (413 quando excedido).
 * Devolve a origem normalizada, ou string vazia quando ausente.
 */
function validateComparisonOrigin(origin: unknown): StepResult<string> {
  if (origin !== undefined && typeof origin !== "string") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "A origem deve ser um texto, quando informada." },
        { status: 400 },
      ),
    };
  }

  // Como nos textos das fontes, o teto de 500 caracteres vale para o valor
  // bruto, antes do trim.
  if (typeof origin === "string" && origin.length > MAX_SOURCE_ORIGIN_LENGTH) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "A origem deve ter no máximo 500 caracteres." },
        { status: 413 },
      ),
    };
  }

  const normalizedOrigin = typeof origin === "string" ? origin.trim() : "";

  return { ok: true, value: normalizedOrigin };
}

/**
 * Monta o input JSON da comparação e garante que o payload final não excede
 * o limite combinado de 16.000 caracteres (413 quando excedido).
 */
function buildValidatedComparisonInput(
  sourceA: string,
  sourceB: string,
  normalizedOrigin: string,
): StepResult<string> {
  const input = buildSourceComparisonInput(
    sourceA,
    sourceB,
    normalizedOrigin || undefined,
  );
  if (input.length > MAX_COMPARISON_INPUT_LENGTH) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "O conteúdo excede o limite permitido para comparação." },
        { status: 413 },
      ),
    };
  }

  return { ok: true, value: input };
}

/**
 * Valida a mensagem livre enviada ao Mestre Arcano: texto obrigatório, não
 * vazio e com no máximo 8.000 caracteres. O valor original (sem trim) é
 * preservado como input do agente.
 */
function validateMessageInput(
  payload: Record<string, unknown> | null,
): StepResult<string> {
  const message = payload?.input;
  if (typeof message !== "string" || !message.trim()) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Informe uma mensagem para o Mestre Arcano." },
        { status: 400 },
      ),
    };
  }

  if (message.length > MAX_MESSAGE_LENGTH) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "A mensagem excede o limite permitido." },
        { status: 413 },
      ),
    };
  }

  return { ok: true, value: message };
}

/**
 * Resolve o input da requisição conforme o modo: comparação de fontes
 * (textos, origem e payload JSON validados em sequência) ou mensagem livre.
 * Devolve a resposta de erro correspondente quando alguma etapa falha.
 */
function resolveAgentInput(parsed: {
  payload: Record<string, unknown> | null;
  isSourceComparison: boolean;
}): StepResult<string> {
  if (!parsed.isSourceComparison) {
    return validateMessageInput(parsed.payload);
  }

  const sources = validateComparisonSourceTexts(parsed.payload);
  if (!sources.ok) {
    return sources;
  }

  const origin = validateComparisonOrigin(sources.value.origin);
  if (!origin.ok) {
    return origin;
  }

  return buildValidatedComparisonInput(
    sources.value.sourceA,
    sources.value.sourceB,
    origin.value,
  );
}

/**
 * Valida o nível de ajuda informado no payload, convertendo valor ausente ou
 * inválido em resposta 400 e devolvendo o nível resolvido quando válido.
 */
function validateHelpLevel(
  payload: Record<string, unknown> | null,
): StepResult<MestreArcanoHelpLevelValue> {
  const helpLevel = resolveMestreArcanoHelpLevel(payload?.helpLevel);
  if (helpLevel === null) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Nível de ajuda inválido." },
        { status: 400 },
      ),
    };
  }

  return { ok: true, value: helpLevel };
}

/**
 * Orquestra o parsing e toda a validação da requisição (payload, modo,
 * input e nível de ajuda), devolvendo os valores prontos para execução ou a
 * resposta de erro da primeira etapa que falhar.
 */
async function validateRequest(
  request: Request,
): Promise<
  StepResult<{
    input: string;
    helpLevel: MestreArcanoHelpLevelValue;
    isSourceComparison: boolean;
  }>
> {
  const parsed = await parseValidatedPayload(request);
  if (!parsed.ok) {
    return parsed;
  }

  const resolvedInput = resolveAgentInput(parsed.value);
  if (!resolvedInput.ok) {
    return resolvedInput;
  }

  const helpLevel = validateHelpLevel(parsed.value.payload);
  if (!helpLevel.ok) {
    return helpLevel;
  }

  return {
    ok: true,
    value: {
      input: resolvedInput.value,
      helpLevel: helpLevel.value,
      isSourceComparison: parsed.value.isSourceComparison,
    },
  };
}

/**
 * Consome uma unidade da cota de rate limit do Mestre Arcano e devolve a
 * resposta de bloqueio quando o limite foi atingido (ou quando o limitador
 * não consegue responder), ou `null` quando a requisição pode prosseguir.
 */
async function consumeMestreArcanoQuota(
  supabase: SupabaseServerClient,
): Promise<JsonErrorResponse | null> {
  return apiRateLimitResponse(
    await consumeApiRateLimit(
      new SupabaseApiRateLimitRepository(supabase),
      "mestre-arcano",
    ),
  );
}

/**
 * Obtém as credenciais SharePoint válidas do usuário a partir do cookie
 * criptografado, renovando o token quando necessário e persistindo o novo
 * valor no cookie. Qualquer falha devolve `null`, mantendo a requisição sem
 * integração SharePoint.
 */
async function refreshSharePointCredentials(
  subjectId: string,
): Promise<Awaited<
  ReturnType<typeof getValidMicrosoftSharePointCredentials>
> | null> {
  const cookieStore = await cookies();
  const rawSharePointCredentials = cookieStore.get(
    MICROSOFT_SHAREPOINT_CREDENTIALS_COOKIE,
  )?.value;
  const sharePointCredentials = await decryptMicrosoftSharePointCredentials(
    rawSharePointCredentials,
  );

  if (sharePointCredentials?.subjectId !== subjectId) {
    return null;
  }

  try {
    const validCredentials = await getValidMicrosoftSharePointCredentials(
      sharePointCredentials,
    );

    if (validCredentials.accessToken !== sharePointCredentials.accessToken) {
      cookieStore.set(
        MICROSOFT_SHAREPOINT_CREDENTIALS_COOKIE,
        await encryptMicrosoftSharePointCredentials(validCredentials),
        {
          httpOnly: true,
          maxAge: 30 * 24 * 60 * 60,
          path: "/",
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
        },
      );
    }

    return validCredentials;
  } catch {
    return null;
  }
}

/**
 * Executa o modo de comparação de fontes: consome a cota de rate limit e,
 * se liberado, chama o modelo com o payload JSON montado, devolvendo o
 * resultado sem cache.
 */
async function executeSourceComparison(
  supabase: SupabaseServerClient,
  input: string,
): Promise<JsonErrorResponse> {
  const limitResponse = await consumeMestreArcanoQuota(supabase);
  if (limitResponse) {
    return limitResponse;
  }

  const result = await runMestreArcanoSourceComparison(input);
  return NextResponse.json(result, {
    status: 200,
    headers: { "Cache-Control": "no-store" },
  });
}

type CompletedComparisonReservation = Extract<
  ComparisonReservation,
  { state: "completed" }
>;
type NonExecutableComparisonState = "pending" | "conflict" | "capacity";

const comparisonReservationResponseBuilders: Record<
  NonExecutableComparisonState,
  () => JsonErrorResponse
> = {
  conflict: () =>
    NextResponse.json(
      { error: "Esta chave já foi usada para outra comparação." },
      { status: 409, headers: { "Cache-Control": "no-store" } },
    ),
  pending: () =>
    NextResponse.json(
      { error: "Comparação em andamento ou resultado ainda indisponível. Tente novamente com a mesma chave." },
      {
        status: 409,
        headers: {
          "Cache-Control": "no-store",
          "Idempotency-Status": "pending",
          "Retry-After": "2",
        },
      },
    ),
  capacity: () =>
    NextResponse.json(
      { error: "Não foi possível iniciar outra comparação agora. Tente novamente mais tarde." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    ),
};

/** Replay a completed comparison response preserving idempotency headers. */
function completedComparisonResponse(
  completed: CompletedComparisonReservation,
): JsonErrorResponse {
  return NextResponse.json(completed.body, {
    status: completed.status,
    headers: {
      "Cache-Control": "no-store",
      "Idempotency-Status": "completed",
      ...(completed.retryAfter ? { "Retry-After": completed.retryAfter } : {}),
    },
  });
}

/** Return the HTTP response for a reservation that does not need execution. */
function comparisonReservationResponse(
  reservation: ComparisonReservation,
): JsonErrorResponse | null {
  if (reservation.state === "started") return null;
  if (reservation.state === "completed") {
    return completedComparisonResponse(reservation);
  }
  return comparisonReservationResponseBuilders[reservation.state]();
}

/** A failed reservation or persistence is fail-closed: never repeat a possibly billed call. */
async function executeIdempotentComparison(
  supabase: SupabaseServerClient,
  subjectId: string,
  input: string,
  key: string,
): Promise<JsonErrorResponse> {
  const hash = comparisonInputHash(subjectId, input);
  try {
    const reservation = await beginComparison(supabase, key, hash);
    const cachedResponse = comparisonReservationResponse(reservation);
    if (cachedResponse) return cachedResponse;

    let response: JsonErrorResponse;
    try {
      response = await executeSourceComparison(supabase, input);
    } catch (error) {
      response = agentErrorResponse(error);
    }
    const persisted = await finishComparison(supabase, key, hash, response);
    if (persisted.oversized) {
      return NextResponse.json(persisted.body, {
        status: persisted.status,
        headers: {
          "Cache-Control": "no-store",
          "Idempotency-Status": "completed",
        },
      });
    }
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("Idempotency-Status", "completed");
    return response;
  } catch (error) {
    console.error("Mestre Arcano comparison idempotency failed:", error);
    return NextResponse.json(
      { error: "Não foi possível confirmar o resultado da comparação. Tente novamente com a mesma chave." },
      {
        status: 503,
        headers: { "Cache-Control": "no-store", "Idempotency-Status": "pending" },
      },
    );
  }
}

/**
 * Executa a conversa com o agente (mensagem livre): resolve as credenciais
 * SharePoint do usuário, consome a cota de rate limit e só então chama o
 * modelo com o contexto de ferramentas autorizado.
 */
async function executeAgentConversation(options: {
  supabase: SupabaseServerClient;
  subjectId: string;
  input: string;
  helpLevel: MestreArcanoHelpLevelValue;
}): Promise<JsonErrorResponse> {
  const { supabase, subjectId, input, helpLevel } = options;
  const microsoftSharePointCredentials =
    await refreshSharePointCredentials(subjectId);

  // Metered surface: only validated requests that would actually reach the
  // model consume the quota, and an unbounded request is refused when the
  // limiter cannot answer.
  const limitResponse = await consumeMestreArcanoQuota(supabase);
  if (limitResponse) {
    return limitResponse;
  }

  const toolContext = createMestreArcanoToolContext({
    supabase,
    ownerId: subjectId,
    microsoftSharePointCredentials,
  });

  const result = await executeMestreArcano(
    {
      execute: (agentInput) =>
        runMestreArcano(agentInput, {
          toolContext,
          helpLevel,
        }),
    },
    input,
  );
  return NextResponse.json(result, {
    status: 200,
    headers: { "Cache-Control": "no-store" },
  });
}

/**
 * Converte exceções da execução do agente em respostas HTTP: 503 quando a
 * integração OpenAI não está configurada e 502 para as demais falhas, sem
 * vazar detalhes internos do erro.
 */
function agentErrorResponse(error: unknown): JsonErrorResponse {
  const message =
    error instanceof Error ? error.message : "Falha na execução do agente.";

  // Server-side breadcrumb for triage (same pattern as the other API routes);
  // the client only receives the generic messages below, without internal
  // error details.
  console.error("Mestre Arcano agent execution failed:", message);

  if (message === "OpenAI integration is not configured.") {
    return NextResponse.json(
      { error: "O Mestre Arcano ainda não está configurado no ambiente." },
      { status: 503 },
    );
  }

  return NextResponse.json(
    { error: "Não foi possível executar o Mestre Arcano." },
    { status: 502 },
  );
}

/**
 * Handler POST do Mestre Arcano: autentica o usuário, delega a validação
 * completa do payload e executa o fluxo correspondente (mensagem livre ou
 * comparação de fontes), sempre com rate limiting.
 */
export async function POST(request: Request) {
  const claims = await getAuthenticatedUserClaims();
  if (!claims?.sub) {
    return NextResponse.json({ error: "Autenticação necessária." }, {
      status: 401, headers: { "Cache-Control": "no-store" },
    });
  }

  const validated = await validateRequest(request);
  if (!validated.ok) {
    return validated.response;
  }

  const { input, helpLevel, isSourceComparison } = validated.value;
  const idempotencyKey = request.headers.get("Idempotency-Key");
  if (isSourceComparison && idempotencyKey !== null && !/^[A-Za-z0-9._~-]{1,128}$/.test(idempotencyKey)) {
    return NextResponse.json({ error: "Chave de idempotência inválida." }, { status: 400 });
  }

  try {
    const supabase = await createClient();

    return isSourceComparison
      ? idempotencyKey !== null
        ? await executeIdempotentComparison(supabase, claims.sub, input, idempotencyKey)
        : await executeSourceComparison(supabase, input)
      : await executeAgentConversation({
          supabase,
          subjectId: claims.sub,
          input,
          helpLevel,
        });
  } catch (error) {
    return agentErrorResponse(error);
  }
}
