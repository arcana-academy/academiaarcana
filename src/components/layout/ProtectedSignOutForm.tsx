"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { endLocalBrowserSession, signOut } from "@/lib/auth/actions";
import {
  beginLogout, clearConfirmedSessionDrafts, getDraftGeneration, hasProtectedDrafts,
  hasUncertainLogout, isCurrentDraftContext, quarantineVisibleDrafts,
  setCurrentDraftContext, setLogoutOutcome, subscribeDrafts,
} from "@/components/workspace/workspace-draft-store";

type LogoutScope = "local" | "global";
type LogoutUI = "idle" | "blocked" | "reviewing-local" | "reviewing-global" |
  "submitting" | "rejected" | "uncertain";
type PeerAnswer = "none" | "checked" | "pending" | "unsure";
type Review = { scope: LogoutScope; subjectId: string; sessionId: string; generation: number };
export type ProtectedSignOutFormProps = {
  subjectId: string | null;
  sessionId: string | null;
};

export function ProtectedSignOutForm({ subjectId, sessionId }: ProtectedSignOutFormProps) {
  const router = useRouter();
  const id = useId();
  const [phase, setPhase] = useState<LogoutUI>("idle");
  const [review, setReview] = useState<Review | null>(null);
  const [peerAnswer, setPeerAnswer] = useState<PeerAnswer>("none");
  const [riskAccepted, setRiskAccepted] = useState(false);
  const [leavingUnverified, setLeavingUnverified] = useState(false);
  const submitting = useRef(false);
  const reviewFocus = useRef<HTMLFieldSetElement>(null);
  const localButton = useRef<HTMLButtonElement>(null);
  const globalButton = useRef<HTMLButtonElement>(null);
  const hasPending = useSyncExternalStore(
    subscribeDrafts,
    () => subjectId && sessionId ? hasProtectedDrafts(subjectId, sessionId) : false,
    () => false,
  );
  useEffect(() => { setCurrentDraftContext(subjectId, sessionId); }, [subjectId, sessionId]);
  useEffect(() => { if (review) reviewFocus.current?.focus(); }, [review]);

  function closeReview() {
    const lastScope = review?.scope;
    setReview(null);
    setPeerAnswer("none");
    setRiskAccepted(false);
    setPhase("idle");
    if (lastScope === "global") globalButton.current?.focus();
    else localButton.current?.focus();
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const sender = (event.nativeEvent as SubmitEvent).submitter;
    const intent = sender instanceof HTMLButtonElement ? sender.value : "";
    if (!["local-review", "global-review", "local-confirm", "global-confirm"].includes(intent)) return;
    const scope: LogoutScope = intent.startsWith("global") ? "global" : "local";
    if (!subjectId || !sessionId || !isCurrentDraftContext(subjectId, sessionId) ||
        hasUncertainLogout(subjectId, sessionId) || phase === "uncertain" ||
        phase === "submitting") {
      setPhase("blocked");
      return;
    }
    if (intent.endsWith("-review")) {
      if (scope === "local" && (hasPending || hasProtectedDrafts(subjectId, sessionId))) {
        setPhase("blocked");
        return;
      }
      setReview({ scope, subjectId, sessionId,
        generation: getDraftGeneration(subjectId, sessionId) });
      setPeerAnswer("none");
      setRiskAccepted(false);
      setPhase(scope === "local" ? "reviewing-local" : "reviewing-global");
      return;
    }
    // Never accept an old acknowledgement for a new edit, session or scope.
    if (!review || review.scope !== scope || review.subjectId !== subjectId ||
        review.sessionId !== sessionId ||
        review.generation !== getDraftGeneration(subjectId, sessionId) ||
        (scope === "global" && !riskAccepted) ||
        (scope === "local" && (peerAnswer !== "checked" || hasPending ||
          hasProtectedDrafts(subjectId, sessionId)))) {
      setReview(null);
      setPeerAnswer("none");
      setRiskAccepted(false);
      setPhase("blocked");
      return;
    }
    // Only the everyday LOCAL logout is vetoed by protected drafts.
    // GLOBAL is a separately acknowledged emergency request, never a fallback.
    // A fresh correlation id per confirmed submission; never created when the review opens.
    const attemptId = crypto.randomUUID();
    if (!beginLogout(subjectId, sessionId, scope, attemptId)) { setPhase("blocked"); return; }
    submitting.current = true;
    setReview(null);
    setRiskAccepted(false);
    setPhase("submitting");
    try {
      const result = await signOut(subjectId, sessionId, attemptId, scope);
      // A response that does not echo this attempt (stale, late or malformed) is never
      // accepted as confirmation or rejection: isolate drafts and do not retry.
      if (result?.attemptId !== attemptId) {
        setLogoutOutcome(subjectId, sessionId, "uncertain", attemptId);
        quarantineVisibleDrafts();
        setPhase("uncertain");
        return;
      }
      if (result.status === "confirmed") {
        if (result.subjectId !== subjectId || result.sessionId !== sessionId ||
            result.scope !== scope || !isCurrentDraftContext(subjectId, sessionId) ||
            (scope === "local" && !clearConfirmedSessionDrafts(subjectId, sessionId))) {
          setLogoutOutcome(subjectId, sessionId, "uncertain", attemptId);
          quarantineVisibleDrafts();
          setPhase("uncertain");
          return;
        }
        // A confirmed GLOBAL emergency must not erase protected drafts. Their
        // in-memory quarantine is not durable backup across navigation/reload.
        if (!setLogoutOutcome(subjectId, sessionId, "confirmed", attemptId)) {
          quarantineVisibleDrafts();
          setPhase("uncertain");
          return;
        }
        quarantineVisibleDrafts();
        router.replace("/login");
        router.refresh();
        return;
      }
      if (result.status === "not_authenticated") {
        // The server found no session: nothing was revoked by this attempt and there
        // is nothing left to end. Isolate drafts and take the person to login.
        setLogoutOutcome(subjectId, sessionId, "uncertain", attemptId);
        quarantineVisibleDrafts();
        router.replace("/login");
        router.refresh();
        return;
      }
      if (result.status === "rejected" && result.sameSessionConfirmed &&
          isCurrentDraftContext(subjectId, sessionId)) {
        if (setLogoutOutcome(subjectId, sessionId, "rejected", attemptId)) {
          setPhase("rejected");
          return;
        }
        quarantineVisibleDrafts();
        setPhase("uncertain");
        return;
      }
      setLogoutOutcome(subjectId, sessionId, "uncertain", attemptId);
      quarantineVisibleDrafts();
      setPhase("uncertain");
    } catch {
      // A lost response is not evidence of success; never retry automatically.
      setLogoutOutcome(subjectId, sessionId, "uncertain", attemptId);
      quarantineVisibleDrafts();
      setPhase("uncertain");
    } finally {
      submitting.current = false;
    }
  }

  /**
   * "Entrar novamente": ends only this browser's session (never other devices) and
   * always takes the person to login, even if ending the session fails.
   */
  async function leaveUnverifiedSession() {
    if (leavingUnverified) return;
    setLeavingUnverified(true);
    try {
      // Ends only this browser's session, so a shared computer is not left signed in.
      await endLocalBrowserSession();
    } catch {
      // A failure here must never trap the person: login is still the way out.
    }
    router.replace("/login");
    router.refresh();
  }

  if (!subjectId || !sessionId) {
    // Without a verified session the identity-checked logout cannot run; this tab only
    // ends the session stored in this browser (never other devices) and goes to login.
    return (
      <div data-aa-protected-sign-out="true">
        <p role="status" aria-live="polite">
          Não foi possível verificar a sua sessão. Copie o texto que ainda não foi salvo
          antes de continuar, porque ele pode se perder ao entrar novamente.
        </p>
        <button className="aa-button aa-button-ghost aa-button-sm" type="button"
          onClick={() => { leaveUnverifiedSession().catch(() => undefined); }}
          disabled={leavingUnverified} aria-busy={leavingUnverified}>
          {leavingUnverified ? "Saindo deste navegador…" : "Entrar novamente"}
        </button>
      </div>
    );
  }

  const message = phase === "submitting" ? "Verificando a saída da sua conta…"
    : phase === "uncertain" ? "Não foi possível confirmar a saída. O conteúdo residente foi isolado nesta aba, sem garantia de recuperação após fechá-la. Não repetiremos a saída automaticamente."
    : phase === "rejected" ? "Não foi possível encerrar a sessão. Os rascunhos residentes não foram descartados."
    : phase === "blocked" || (hasPending && phase !== "reviewing-global")
      ? "Não é possível continuar essa saída sem nova verificação. Confira os rascunhos e a sessão antes de tentar novamente."
    : "";

  return (
    <form onSubmit={onSubmit} data-aa-protected-sign-out="true">
      <button ref={localButton} className="aa-button aa-button-ghost aa-button-sm"
        type="submit" name="logoutIntent" value="local-review"
        disabled={phase === "submitting"}>
        Sair
      </button>
      <button ref={globalButton} className="aa-button aa-button-ghost aa-button-sm"
        type="submit" name="logoutIntent" value="global-review"
        aria-describedby={`${id}-global-warning`}
        disabled={phase === "submitting"}>
        Sair de todos os dispositivos
      </button>
      <p id={`${id}-global-warning`} className="aa-helper-text">
        A saída de todos os dispositivos pode interromper estudos não salvos aqui
        e em outros aparelhos. Esta opção de emergência exige confirmação especial.
      </p>
      {review && review.subjectId === subjectId && review.sessionId === sessionId ? (
        <fieldset ref={reviewFocus} tabIndex={-1} aria-describedby={`${id}-risk-details`}
          className="aa-signout-review">
          <legend>{review.scope === "local" ? "Antes de sair" : "Saída de emergência"}</legend>
          <p id={`${id}-risk-details`}>
            {review.scope === "local"
              ? "Não conseguimos verificar outras abas da Academia Arcana neste navegador. " +
                "Sair pode encerrar uma sessão compartilhada e causar perda de estudos não salvos em outras abas."
              : "Sair de todos os dispositivos pode interromper estudos não salvos nesta aba, " +
                "em outras abas e em outros aparelhos. Não é possível verificar esses rascunhos. " +
                "Se precisa proteger sua conta agora, pode prosseguir após confirmar o risco."}
          </p>
          {review.scope === "local" ? (
            <div role="group" aria-labelledby={`${id}-peer-question`}>
              <p id={`${id}-peer-question`}>Você já conferiu as outras abas e salvou o que deseja manter?</p>
              <label><input type="radio" name={`${id}-peer`} value="checked"
                checked={peerAnswer === "checked"}
                onChange={() => setPeerAnswer("checked")} /> Já conferi minhas outras abas e salvei o que quero manter.</label>
              <label><input type="radio" name={`${id}-peer`} value="pending"
                checked={peerAnswer === "pending"}
                onChange={() => setPeerAnswer("pending")} /> Há um estudo pendente em outra aba.</label>
              <label><input type="radio" name={`${id}-peer`} value="unsure"
                checked={peerAnswer === "unsure"}
                onChange={() => setPeerAnswer("unsure")} /> Não tenho certeza.</label>
              {peerAnswer === "pending" || peerAnswer === "unsure" ?
                <p role="status">A saída cotidiana ficará bloqueada. Volte para conferir seus estudos.</p>
                : null}
            </div>
          ) : null}
          {review.scope === "global" ? (
            <label><input type="checkbox" checked={riskAccepted}
              onChange={event => setRiskAccepted(event.currentTarget.checked)} />
              Confirmo que desejo encerrar todas as sessões, mesmo com risco de perder rascunhos não salvos.
            </label>
          ) : null}
          <div>
            <button type="button" onClick={closeReview}>Cancelar e continuar estudando</button>
            <button type="submit" name="logoutIntent"
              value={review.scope === "local" ? "local-confirm" : "global-confirm"}
              disabled={review.scope === "local" ? peerAnswer !== "checked" : !riskAccepted}>
              {review.scope === "local" ? "Já conferi — sair desta sessão"
                : "Confirmar saída de todos os dispositivos"}
            </button>
          </div>
        </fieldset>
      ) : null}
      {message ? <p role={phase === "uncertain" || phase === "blocked" ? "alert" : "status"}
        aria-live="polite">{message}</p> : null}
      {phase === "uncertain" ? (
        <button
          className="aa-button aa-button-ghost aa-button-sm"
          type="button"
          onClick={() => { router.replace("/login"); router.refresh(); }}
        >
          Ir para login
        </button>
      ) : null}
    </form>
  );
}
