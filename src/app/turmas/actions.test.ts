import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
  revalidatePath: vi.fn(),
  requireAuthenticatedUser: vi.fn(),
  createClient: vi.fn(),
  createClassroom: vi.fn(),
  joinClassroom: vi.fn(),
  leaveClassroom: vi.fn(),
  archiveClassroom: vi.fn(),
  setStudentStatus: vi.fn(),
  postToBoard: vi.fn(),
  hideBoardPost: vi.fn(),
  reportBoardPost: vi.fn(),
}));

vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/lib/auth/require-authenticated-user", () => ({
  requireAuthenticatedUser: mocks.requireAuthenticatedUser,
}));
vi.mock("@/lib/supabase/server", () => ({ createClient: mocks.createClient }));
vi.mock("@/infrastructure/supabase/classrooms/classroom-repository", () => ({
  BOARD_MESSAGE_MAX_LENGTH: 1000,
  BoardRateLimitError: class BoardRateLimitError extends Error {},
  ClassroomArchivedError: class ClassroomArchivedError extends Error {},
  SupabaseClassroomRepository: vi.fn(function () {
    return {
      createClassroom: mocks.createClassroom,
      joinClassroom: mocks.joinClassroom,
      leaveClassroom: mocks.leaveClassroom,
      archiveClassroom: mocks.archiveClassroom,
      setStudentStatus: mocks.setStudentStatus,
      postToBoard: mocks.postToBoard,
      hideBoardPost: mocks.hideBoardPost,
      reportBoardPost: mocks.reportBoardPost,
    };
  }),
}));

import {
  archiveClassroomAction,
  createClassroomAction,
  hideBoardPostAction,
  joinClassroomAction,
  leaveClassroomAction,
  postToBoardAction,
  reportBoardPostAction,
  setStudentStatusAction,
} from "./actions";
import { normalizeJoinCode } from "./join-code";
import {
  BoardRateLimitError,
  ClassroomArchivedError,
} from "@/infrastructure/supabase/classrooms/classroom-repository";

const ROOM = "6f1c2b3a-1111-4222-8333-944455556666";
const STUDENT = "7a2b3c4d-1111-4222-8333-944455556666";

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

async function redirectOf(action: Promise<unknown>) {
  await expect(action).rejects.toThrow(/^REDIRECT:/);
  return mocks.redirect.mock.calls.at(-1)?.[0];
}

describe("normalizeJoinCode", () => {
  it("aceita minúsculas, espaços e hífens", () => {
    expect(normalizeJoinCode(" abcd-2345 ")).toBe("ABCD2345");
  });

  it("recusa caracteres que o código nunca usa (I, O, 0, 1) e tamanho errado", () => {
    expect(normalizeJoinCode("ABCDI234")).toBeNull();
    expect(normalizeJoinCode("ABC0EFGH")).toBeNull();
    expect(normalizeJoinCode("ABCD234")).toBeNull();
  });
});

describe("ações de Turmas", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireAuthenticatedUser.mockResolvedValue({ sub: "user-1" });
    mocks.createClient.mockResolvedValue({});
  });

  it("cria a turma e leva para a página dela", async () => {
    mocks.createClassroom.mockResolvedValue(ROOM);
    expect(await redirectOf(createClassroomAction(form({ title: "  Matemática  " })))).toBe(
      `/turmas/${ROOM}?aviso=criada`,
    );
    expect(mocks.createClassroom).toHaveBeenCalledWith("Matemática");
  });

  it("não chama o banco com nome vazio ou longo demais", async () => {
    expect(await redirectOf(createClassroomAction(form({ title: "   " })))).toBe(
      "/turmas?aviso=titulo-invalido",
    );
    expect(await redirectOf(createClassroomAction(form({ title: "x".repeat(121) })))).toBe(
      "/turmas?aviso=titulo-invalido",
    );
    expect(mocks.createClassroom).not.toHaveBeenCalled();
  });

  it("não gasta tentativa com código fora do formato", async () => {
    expect(await redirectOf(joinClassroomAction(form({ code: "oi" })))).toBe(
      "/turmas?aviso=codigo-invalido",
    );
    expect(mocks.joinClassroom).not.toHaveBeenCalled();
  });

  it.each([
    [{ status: "joined", classroomId: ROOM }, `/turmas/${ROOM}?aviso=entrou`],
    [{ status: "not_found" }, "/turmas?aviso=codigo-invalido"],
    [{ status: "rate_limited" }, "/turmas?aviso=muitas-tentativas"],
    [{ status: "removed" }, "/turmas?aviso=entrada-negada"],
    [{ status: "already_teacher" }, "/turmas?aviso=ja-professor"],
  ])("entrar com código: %o → %s", async (result, url) => {
    mocks.joinClassroom.mockResolvedValue(result);
    expect(await redirectOf(joinClassroomAction(form({ code: "abcd 2345" })))).toBe(url);
    expect(mocks.joinClassroom).toHaveBeenCalledWith("ABCD2345");
  });

  it("mostra erro genérico sem expor detalhes do banco", async () => {
    mocks.joinClassroom.mockRejectedValue(new Error("detalhe interno"));
    expect(await redirectOf(joinClassroomAction(form({ code: "ABCD2345" })))).toBe(
      "/turmas?aviso=erro",
    );
  });

  it("sair, arquivar e mudar aluno só aceitam identificadores válidos", async () => {
    expect(await redirectOf(leaveClassroomAction(form({ classroomId: "x" })))).toBe(
      "/turmas?aviso=erro",
    );
    expect(
      await redirectOf(
        setStudentStatusAction(form({ classroomId: ROOM, studentId: STUDENT, status: "owner" })),
      ),
    ).toBe(`/turmas/${ROOM}?aviso=erro`);
    expect(mocks.leaveClassroom).not.toHaveBeenCalled();
    expect(mocks.setStudentStatus).not.toHaveBeenCalled();
  });

  it("sai da turma, arquiva e remove/readmite aluno", async () => {
    expect(await redirectOf(leaveClassroomAction(form({ classroomId: ROOM })))).toBe(
      "/turmas?aviso=saiu",
    );
    expect(await redirectOf(archiveClassroomAction(form({ classroomId: ROOM })))).toBe(
      `/turmas/${ROOM}?aviso=arquivada`,
    );
    expect(
      await redirectOf(
        setStudentStatusAction(form({ classroomId: ROOM, studentId: STUDENT, status: "removed" })),
      ),
    ).toBe(`/turmas/${ROOM}?aviso=aluno-removido`);
    expect(
      await redirectOf(
        setStudentStatusAction(form({ classroomId: ROOM, studentId: STUDENT, status: "active" })),
      ),
    ).toBe(`/turmas/${ROOM}?aviso=aluno-readmitido`);
    expect(mocks.leaveClassroom).toHaveBeenCalledWith(ROOM);
    expect(mocks.archiveClassroom).toHaveBeenCalledWith(ROOM);
    expect(mocks.setStudentStatus).toHaveBeenNthCalledWith(1, ROOM, STUDENT, "removed");
    expect(mocks.setStudentStatus).toHaveBeenNthCalledWith(2, ROOM, STUDENT, "active");
  });

  it("turma arquivada: remover ou readmitir mostra aviso próprio", async () => {
    mocks.setStudentStatus.mockRejectedValue(new ClassroomArchivedError());
    expect(
      await redirectOf(
        setStudentStatusAction(form({ classroomId: ROOM, studentId: STUDENT, status: "removed" })),
      ),
    ).toBe(`/turmas/${ROOM}?aviso=turma-arquivada`);
  });

  it("mural: publica texto sem espaços nas pontas e volta à turma", async () => {
    expect(
      await redirectOf(postToBoardAction(form({ classroomId: ROOM, body: "  Prova amanhã?  " }))),
    ).toBe(`/turmas/${ROOM}?aviso=mural-enviada`);
    expect(mocks.postToBoard).toHaveBeenCalledWith(ROOM, "Prova amanhã?");
    expect(mocks.revalidatePath).toHaveBeenCalledWith(`/turmas/${ROOM}`);
  });

  it("mural: não chama o banco com mensagem vazia, longa demais ou turma inválida", async () => {
    expect(await redirectOf(postToBoardAction(form({ classroomId: ROOM, body: "   " })))).toBe(
      `/turmas/${ROOM}?aviso=mural-invalido`,
    );
    expect(
      await redirectOf(postToBoardAction(form({ classroomId: ROOM, body: "a".repeat(1001) }))),
    ).toBe(`/turmas/${ROOM}?aviso=mural-invalido`);
    expect(await redirectOf(postToBoardAction(form({ classroomId: "x", body: "oi" })))).toBe(
      "/turmas?aviso=erro",
    );
    expect(mocks.postToBoard).not.toHaveBeenCalled();
  });

  it("mural: limite, turma arquivada e erro desconhecido têm avisos próprios", async () => {
    mocks.postToBoard.mockRejectedValueOnce(new BoardRateLimitError());
    expect(await redirectOf(postToBoardAction(form({ classroomId: ROOM, body: "oi" })))).toBe(
      `/turmas/${ROOM}?aviso=mural-limite`,
    );
    mocks.postToBoard.mockRejectedValueOnce(new ClassroomArchivedError());
    expect(await redirectOf(postToBoardAction(form({ classroomId: ROOM, body: "oi" })))).toBe(
      `/turmas/${ROOM}?aviso=mural-arquivado`,
    );
    mocks.postToBoard.mockRejectedValueOnce(new Error("detalhe interno"));
    expect(await redirectOf(postToBoardAction(form({ classroomId: ROOM, body: "oi" })))).toBe(
      `/turmas/${ROOM}?aviso=erro`,
    );
  });

  it("mural: apagar e denunciar só aceitam identificadores válidos", async () => {
    const POST = "8b3c4d5e-1111-4222-8333-944455556666";
    expect(await redirectOf(hideBoardPostAction(form({ classroomId: ROOM, postId: POST })))).toBe(
      `/turmas/${ROOM}?aviso=mural-apagada`,
    );
    expect(mocks.hideBoardPost).toHaveBeenCalledWith(POST);
    expect(await redirectOf(reportBoardPostAction(form({ classroomId: ROOM, postId: POST })))).toBe(
      `/turmas/${ROOM}?aviso=mural-denunciada`,
    );
    expect(mocks.reportBoardPost).toHaveBeenCalledWith(POST);

    expect(await redirectOf(reportBoardPostAction(form({ classroomId: ROOM, postId: "1;drop" })))).toBe(
      `/turmas/${ROOM}?aviso=erro`,
    );
    expect(mocks.reportBoardPost).toHaveBeenCalledTimes(1);
  });
});
