// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ProtectedSignOutForm } from "./ProtectedSignOutForm";
import {
  publishTransientDraft, resetVolatileWorkspaceDraftsForTests, setCurrentDraftContext,
} from "@/components/workspace/workspace-draft-store";
import type { WorkspaceDraftState } from "@/components/workspace/PageEditor";

const mocks = vi.hoisted(() => ({
  signOut: vi.fn(), endLocalBrowserSession: vi.fn(), replace: vi.fn(), refresh: vi.fn(),
}));
vi.mock("@/lib/auth/actions", () => ({
  signOut: mocks.signOut, endLocalBrowserSession: mocks.endLocalBrowserSession,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace, refresh: mocks.refresh }),
}));

const draft = (pageId: string): WorkspaceDraftState => ({
  pageId, title: "Rascunho sintético", content: { type: "document", blocks: [] },
  revision: 1, dirty: true, saving: true, saveStatus: "unconfirmed",
  recoveryCopyRevision: null,
});

const startRoutineReview = () => {
  fireEvent.click(screen.getByRole("button", { name: /^Sair$/ }));
};
const confirmRoutineRisk = () => {
  fireEvent.click(screen.getByRole("radio", { name: /Já conferi minhas outras abas/ }));
  fireEvent.click(screen.getByRole("button", { name: /Já conferi — sair desta sessão/ }));
};

describe("ProtectedSignOutForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetVolatileWorkspaceDraftsForTests();
    // The server echoes the attemptId it received; synthetic values only.
    mocks.signOut.mockImplementation(async (subjectId: string, sessionId: string,
      attemptId: string, scope: "local" | "global" = "local") => ({
      status: "confirmed", subjectId, sessionId, scope, attemptId,
    }));
    mocks.endLocalBrowserSession.mockResolvedValue({ status: "ended" });
  });

  it("asks a single question for the everyday logout, without a repeated checkbox", () => {
    render(<ProtectedSignOutForm subjectId="a" sessionId="session-a" />);
    startRoutineReview();
    expect(screen.queryByRole("checkbox")).toBeNull();
    const confirm = screen.getByRole("button", { name: /Já conferi — sair desta sessão/u });
    expect(confirm).toBeDisabled();
    fireEvent.click(screen.getByRole("radio", { name: /Já conferi minhas outras abas/u }));
    expect(confirm).toBeEnabled();
  });

  it("offers exactly one way to cancel the review", () => {
    render(<ProtectedSignOutForm subjectId="a" sessionId="session-a" />);
    startRoutineReview();
    expect(screen.getAllByRole("button", { name: /Cancelar|Voltar para verificar/u })).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Sair de todos os dispositivos" }));
    expect(screen.getAllByRole("button", { name: /Cancelar|Voltar para verificar/u })).toHaveLength(1);
  });

  it("blocks everyday logout when another page has a pending draft", () => {
    setCurrentDraftContext("a", "session-a");
    publishTransientDraft("a", "session-a", draft("other-page"));
    render(<ProtectedSignOutForm subjectId="a" sessionId="session-a" />);
    startRoutineReview();
    expect(mocks.signOut).not.toHaveBeenCalled();
    expect(screen.getByText(/Não é possível continuar essa saída/)).toBeInTheDocument();
  });

  it("never sends local logout before a separate conscious acknowledgement", async () => {
    render(<ProtectedSignOutForm subjectId="a" sessionId="session-a" />);
    startRoutineReview();
    expect(mocks.signOut).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: /Já conferi — sair desta sessão/ })).toBeDisabled();
    confirmRoutineRisk();
    await waitFor(() => expect(mocks.signOut).toHaveBeenCalledWith("a", "session-a", expect.any(String), "local"));
    expect(mocks.signOut).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith("/login"));
  });

  it("blocks routine logout when another tab is pending or the person is unsure", () => {
    render(<ProtectedSignOutForm subjectId="a" sessionId="session-a" />);
    startRoutineReview();
    fireEvent.click(screen.getByRole("radio", { name: /Há um estudo pendente/ }));
    expect(screen.getByRole("button", { name: /Já conferi — sair desta sessão/ })).toBeDisabled();
    fireEvent.click(screen.getByRole("radio", { name: /Não tenho certeza/ }));
    expect(screen.getByRole("button", { name: /Já conferi — sair desta sessão/ })).toBeDisabled();
    expect(mocks.signOut).not.toHaveBeenCalled();
  });

  it("invalidates local acknowledgement if editing resumes during the review", () => {
    render(<ProtectedSignOutForm subjectId="a" sessionId="session-a" />);
    startRoutineReview();
    publishTransientDraft("a", "session-a", draft("new-page"));
    confirmRoutineRisk();
    expect(mocks.signOut).not.toHaveBeenCalled();
    expect(screen.getByText(/Não é possível continuar essa saída/)).toBeInTheDocument();
  });

  it("does not send logout after cancellation", () => {
    render(<ProtectedSignOutForm subjectId="a" sessionId="session-a" />);
    startRoutineReview();
    fireEvent.click(screen.getByRole("button", { name: "Cancelar e continuar estudando" }));
    expect(mocks.signOut).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: /Já conferi — sair desta sessão/ })).toBeNull();
  });

  it("retains uncertain result without automatic repeat", async () => {
    mocks.signOut.mockRejectedValueOnce(new Error("lost response"));
    render(<ProtectedSignOutForm subjectId="a" sessionId="session-a" />);
    startRoutineReview();
    confirmRoutineRisk();
    await waitFor(() => expect(screen.getByText(/Não foi possível confirmar a saída/)).toBeInTheDocument());
    expect(mocks.replace).not.toHaveBeenCalled();
    expect(mocks.signOut).toHaveBeenCalledTimes(1);
  });

  it("requires separate global confirmation even if drafts are protected", () => {
    setCurrentDraftContext("a", "session-a");
    publishTransientDraft("a", "session-a", draft("p1"));
    render(<ProtectedSignOutForm subjectId="a" sessionId="session-a" />);
    fireEvent.click(screen.getByRole("button", { name: "Sair de todos os dispositivos" }));
    expect(screen.getByRole("button", { name: /Confirmar saída de todos/ })).toBeDisabled();
    expect(mocks.signOut).not.toHaveBeenCalled();
  });

  it("can request global emergency with a protected draft after special consent", async () => {
    setCurrentDraftContext("a", "session-a");
    publishTransientDraft("a", "session-a", draft("p1"));
    render(<ProtectedSignOutForm subjectId="a" sessionId="session-a" />);
    fireEvent.click(screen.getByRole("button", { name: "Sair de todos os dispositivos" }));
    fireEvent.click(screen.getByRole("checkbox", { name: /Confirmo que desejo encerrar todas/ }));
    fireEvent.click(screen.getByRole("button", { name: "Confirmar saída de todos os dispositivos" }));
    await waitFor(() => expect(mocks.signOut).toHaveBeenCalledWith("a", "session-a", expect.any(String), "global"));
    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith("/login"));
    expect(mocks.signOut).toHaveBeenCalledTimes(1);
  });

  it("global cancellation leaves the current drafts unsubmitted", () => {
    render(<ProtectedSignOutForm subjectId="a" sessionId="session-a" />);
    fireEvent.click(screen.getByRole("button", { name: "Sair de todos os dispositivos" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancelar e continuar estudando" }));
    expect(mocks.signOut).not.toHaveBeenCalled();
  });
  it("treats a response for another attempt as uncertain, without retry", async () => {
    mocks.signOut.mockImplementationOnce(async (subjectId: string, sessionId: string) => ({
      status: "confirmed", subjectId, sessionId, scope: "local", attemptId: "previous-attempt",
    }));
    render(<ProtectedSignOutForm subjectId="a" sessionId="session-a" />);
    startRoutineReview();
    confirmRoutineRisk();
    await waitFor(() => expect(screen.getByText(/Não foi possível confirmar a saída/)).toBeInTheDocument());
    expect(mocks.replace).not.toHaveBeenCalled();
    expect(mocks.signOut).toHaveBeenCalledTimes(1);
  });

  it("treats a response without attemptId as uncertain", async () => {
    mocks.signOut.mockResolvedValueOnce({
      status: "confirmed", subjectId: "a", sessionId: "session-a", scope: "local",
    });
    render(<ProtectedSignOutForm subjectId="a" sessionId="session-a" />);
    startRoutineReview();
    confirmRoutineRisk();
    await waitFor(() => expect(screen.getByText(/Não foi possível confirmar a saída/)).toBeInTheDocument());
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it("uses a new attemptId for each confirmed submission", async () => {
    mocks.signOut.mockImplementation(async (_s: string, _x: string, attemptId: string) => ({
      status: "rejected", sameSessionConfirmed: true, attemptId,
    }));
    render(<ProtectedSignOutForm subjectId="a" sessionId="session-a" />);
    startRoutineReview();
    confirmRoutineRisk();
    await waitFor(() => expect(screen.getByText(/Não foi possível encerrar a sessão/)).toBeInTheDocument());
    startRoutineReview();
    confirmRoutineRisk();
    await waitFor(() => expect(mocks.signOut).toHaveBeenCalledTimes(2));
    const [first, second] = mocks.signOut.mock.calls.map(call => call[2]);
    expect(typeof first).toBe("string");
    expect(first).not.toBe(second);
  });

  it("does not create an attempt when the review opens", () => {
    const spy = vi.spyOn(crypto, "randomUUID");
    render(<ProtectedSignOutForm subjectId="a" sessionId="session-a" />);
    startRoutineReview();
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it("sends a single attempt on a double confirmation click", async () => {
    let resolve: (value: unknown) => void = () => {};
    mocks.signOut.mockImplementationOnce(() => new Promise(r => { resolve = r; }));
    render(<ProtectedSignOutForm subjectId="a" sessionId="session-a" />);
    startRoutineReview();
    confirmRoutineRisk();
    const confirm = screen.queryByRole("button", { name: /Já conferi — sair desta sessão/ });
    if (confirm) fireEvent.click(confirm);
    expect(mocks.signOut).toHaveBeenCalledTimes(1);
    const attemptId = mocks.signOut.mock.calls[0][2];
    resolve({ status: "confirmed", subjectId: "a", sessionId: "session-a", scope: "local", attemptId });
    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith("/login"));
    expect(mocks.signOut).toHaveBeenCalledTimes(1);
  });
  it("ends this browser's session before going back to login when it cannot be identified", async () => {
    render(<ProtectedSignOutForm subjectId={null} sessionId={null} />);
    expect(screen.queryByRole("button", { name: /^Sair$/u })).not.toBeInTheDocument();
    expect(screen.getByText(/Copie o texto que ainda não foi salvo/u)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Entrar novamente/u }));
    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith("/login"));
    expect(mocks.endLocalBrowserSession).toHaveBeenCalledTimes(1);
    expect(mocks.signOut).not.toHaveBeenCalled();
    expect(mocks.refresh).toHaveBeenCalled();
  });

  it("still reaches login when ending this browser's session fails", async () => {
    mocks.endLocalBrowserSession.mockRejectedValueOnce(new Error("lost response"));
    render(<ProtectedSignOutForm subjectId={null} sessionId={null} />);
    fireEvent.click(screen.getByRole("button", { name: /Entrar novamente/u }));
    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith("/login"));
    expect(mocks.signOut).not.toHaveBeenCalled();
  });

  it("does not end this browser's session twice on a double click", async () => {
    let resolve: ((value: unknown) => void) | undefined;
    mocks.endLocalBrowserSession.mockImplementationOnce(() => new Promise(r => { resolve = r; }));
    render(<ProtectedSignOutForm subjectId={null} sessionId={null} />);
    fireEvent.click(screen.getByRole("button", { name: /Entrar novamente/u }));
    const busy = screen.getByRole("button", { name: /Saindo deste navegador/u });
    expect(busy).toBeDisabled();
    fireEvent.click(busy);
    expect(mocks.endLocalBrowserSession).toHaveBeenCalledTimes(1);
    resolve?.({ status: "ended" });
    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith("/login"));
  });

  it("sends an already ended session to login instead of an uncertain dead end", async () => {
    mocks.signOut.mockImplementation((_s: string, _x: string, attemptId: string) =>
      Promise.resolve({ status: "not_authenticated", attemptId }));
    render(<ProtectedSignOutForm subjectId="a" sessionId="session-a" />);
    startRoutineReview();
    confirmRoutineRisk();
    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith("/login"));
    expect(mocks.refresh).toHaveBeenCalled();
    expect(mocks.signOut).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/Não foi possível confirmar a saída/u)).not.toBeInTheDocument();
  });

  it("offers a manual link to login after an uncertain outcome without retrying logout", async () => {
    mocks.signOut.mockRejectedValueOnce(new Error("lost response"));
    render(<ProtectedSignOutForm subjectId="a" sessionId="session-a" />);
    startRoutineReview();
    confirmRoutineRisk();
    await waitFor(() => expect(screen.getByText(/Não foi possível confirmar a saída/u)).toBeInTheDocument());
    expect(mocks.replace).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Ir para login" }));
    expect(mocks.replace).toHaveBeenCalledWith("/login");
    expect(mocks.refresh).toHaveBeenCalled();
    expect(mocks.signOut).toHaveBeenCalledTimes(1);
  });
});
