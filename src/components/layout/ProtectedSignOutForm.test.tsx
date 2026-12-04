// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ProtectedSignOutForm } from "./ProtectedSignOutForm";
import {
  publishTransientDraft, resetVolatileWorkspaceDraftsForTests, setCurrentDraftContext,
} from "@/components/workspace/workspace-draft-store";
import type { WorkspaceDraftState } from "@/components/workspace/PageEditor";

const mocks = vi.hoisted(() => ({ signOut: vi.fn(), replace: vi.fn(), refresh: vi.fn() }));
vi.mock("@/lib/auth/actions", () => ({ signOut: mocks.signOut }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace, refresh: mocks.refresh }),
}));

const draft = (pageId: string): WorkspaceDraftState => ({
  pageId, title: "Rascunho sintético", content: { type: "document", blocks: [] },
  revision: 1, dirty: true, saving: true, saveStatus: "unconfirmed",
  recoveryCopyRevision: null,
});

const startRoutineReview = () => {
  fireEvent.click(screen.getByRole("button", { name: "Sair", exact: true }));
};
const confirmRoutineRisk = () => {
  fireEvent.click(screen.getByRole("radio", { name: /Já conferi minhas outras abas/ }));
  fireEvent.click(screen.getByRole("checkbox", { name: /Compreendo que outras abas/ }));
  fireEvent.click(screen.getByRole("button", { name: /Já conferi — sair desta sessão/ }));
};

describe("ProtectedSignOutForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetVolatileWorkspaceDraftsForTests();
    mocks.signOut.mockResolvedValue({
      status: "confirmed", subjectId: "a", sessionId: "session-a", scope: "local",
    });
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
    await waitFor(() => expect(mocks.signOut).toHaveBeenCalledWith("a", "session-a", "local"));
    expect(mocks.signOut).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith("/login"));
  });

  it("blocks routine logout when another tab is pending or the person is unsure", () => {
    render(<ProtectedSignOutForm subjectId="a" sessionId="session-a" />);
    startRoutineReview();
    fireEvent.click(screen.getByRole("radio", { name: /Há um estudo pendente/ }));
    fireEvent.click(screen.getByRole("checkbox", { name: /Compreendo que outras abas/ }));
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
    mocks.signOut.mockResolvedValueOnce({
      status: "confirmed", subjectId: "a", sessionId: "session-a", scope: "global",
    });
    render(<ProtectedSignOutForm subjectId="a" sessionId="session-a" />);
    fireEvent.click(screen.getByRole("button", { name: "Sair de todos os dispositivos" }));
    fireEvent.click(screen.getByRole("checkbox", { name: /Confirmo que desejo encerrar todas/ }));
    fireEvent.click(screen.getByRole("button", { name: "Confirmar saída de todos os dispositivos" }));
    await waitFor(() => expect(mocks.signOut).toHaveBeenCalledWith("a", "session-a", "global"));
    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith("/login"));
    expect(mocks.signOut).toHaveBeenCalledTimes(1);
  });

  it("global cancellation leaves the current drafts unsubmitted", () => {
    render(<ProtectedSignOutForm subjectId="a" sessionId="session-a" />);
    fireEvent.click(screen.getByRole("button", { name: "Sair de todos os dispositivos" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancelar e continuar estudando" }));
    expect(mocks.signOut).not.toHaveBeenCalled();
  });
});
