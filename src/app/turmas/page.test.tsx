import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { requireAuthenticatedUser } from "@/lib/auth/require-authenticated-user";

const { listMyClassrooms, getClassroom, listBoard, notFound } = vi.hoisted(() => ({
  listMyClassrooms: vi.fn(),
  getClassroom: vi.fn(),
  listBoard: vi.fn(),
  notFound: vi.fn(() => {
    throw new Error("NOT_FOUND");
  }),
}));

vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  notFound,
}));
vi.mock("@/lib/auth/require-authenticated-user", () => ({
  requireAuthenticatedUser: vi.fn(),
}));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn(() => Promise.resolve({})) }));
vi.mock("@/infrastructure/supabase/classrooms/classroom-repository", () => ({
  MAX_CLASSROOMS: 2,
  MAX_STUDENTS: 2,
  BOARD_MESSAGE_MAX_LENGTH: 1000,
  SupabaseClassroomRepository: vi.fn(function () {
    return { listMyClassrooms, getClassroom, listBoard };
  }),
}));
vi.mock("./actions", () => ({
  createClassroomAction: vi.fn(),
  joinClassroomAction: vi.fn(),
  leaveClassroomAction: vi.fn(),
  archiveClassroomAction: vi.fn(),
  setStudentStatusAction: vi.fn(),
  postToBoardAction: vi.fn(),
  hideBoardPostAction: vi.fn(),
  reportBoardPostAction: vi.fn(),
}));

import TurmaPage from "./[id]/page";
import TurmasPage from "./page";

const ROOM = "6f1c2b3a-1111-4222-8333-944455556666";

const teacherRoom = {
  id: ROOM,
  title: "Matemática 9º ano",
  role: "teacher" as const,
  archived: false,
  joinCode: "ABCD2345",
  joinedAt: "2026-12-06T10:00:00Z",
  isOwner: true,
  hasMoreStudents: true,
  students: [
    { memberId: "s-1", status: "active" as const, joinedAt: "2026-12-06T11:00:00Z" },
    { memberId: "s-2", status: "removed" as const, joinedAt: "2026-12-06T12:00:00Z" },
  ],
};

describe("Turmas", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(requireAuthenticatedUser).mockResolvedValue({
      sub: "user-1",
    } as Awaited<ReturnType<typeof requireAuthenticatedUser>>);
    listBoard.mockResolvedValue({ posts: [], hasMore: false });
  });

  it("lista as turmas e oferece criar e entrar com rótulos acessíveis", async () => {
    listMyClassrooms.mockResolvedValue([
      { id: ROOM, title: "Matemática 9º ano", role: "teacher", archived: false, joinCode: "ABCD2345", joinedAt: "x" },
    ]);
    render(await TurmasPage({}));

    expect(screen.getByRole("heading", { level: 1, name: "Turmas" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Matemática 9º ano/ })).toHaveAttribute("href", `/turmas/${ROOM}`);
    expect(screen.getByText("Você ensina")).toBeInTheDocument();
    expect(screen.getByLabelText("Código da turma")).toHaveAccessibleDescription(/8 letras e números/);
    expect(screen.getByLabelText("Nome da turma")).toHaveAttribute("maxlength", "120");
    expect(listMyClassrooms).toHaveBeenCalledWith("user-1");
  });

  it("mostra só avisos conhecidos, como alerta quando é erro", async () => {
    listMyClassrooms.mockResolvedValue([]);
    render(await TurmasPage({ searchParams: Promise.resolve({ aviso: "muitas-tentativas" }) }));
    expect(screen.getByRole("alert")).toHaveTextContent("Aguarde 15 minutos");

    const unknown = render(await TurmasPage({ searchParams: Promise.resolve({ aviso: "<script>" }) }));
    expect(unknown.container.textContent).not.toContain("<script>");
  });

  it("não finge lista vazia quando a leitura falha", async () => {
    listMyClassrooms.mockRejectedValue(new Error("detalhe interno"));
    render(await TurmasPage({}));
    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível carregar suas turmas");
    expect(screen.queryByText(/ainda não participa/)).not.toBeInTheDocument();
    expect(screen.queryByText(/detalhe interno/)).not.toBeInTheDocument();
  });

  it("professor vê o código e alunos sem nome nem e-mail, com remover e readmitir", async () => {
    getClassroom.mockResolvedValue(teacherRoom);
    render(await TurmaPage({ params: Promise.resolve({ id: ROOM }) }));

    expect(screen.getByRole("heading", { level: 1, name: "Matemática 9º ano" })).toBeInTheDocument();
    expect(screen.getByText("ABCD2345")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remover Aluno 1" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Readmitir Aluno 2" })).toBeInTheDocument();
    expect(screen.queryByText("s-1")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Arquivar esta turma" })).toBeInTheDocument();
  });

  it("aluno não vê código nem colegas e pode sair", async () => {
    // Mesmo que dados sensíveis cheguem por engano, a visão do aluno não os mostra.
    getClassroom.mockResolvedValue({
      ...teacherRoom,
      role: "student",
      isOwner: false,
    });
    render(await TurmaPage({ params: Promise.resolve({ id: ROOM }) }));

    expect(screen.queryByText("ABCD2345")).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Alunos" })).not.toBeInTheDocument();
    expect(screen.queryByText(/Aluno 1|Aluno 2/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Remover|Readmitir/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sair da turma" })).toBeInTheDocument();
  });

  it("oferece navegação para alunos além do primeiro lote", async () => {
    getClassroom.mockResolvedValue(teacherRoom);
    render(await TurmaPage({ params: Promise.resolve({ id: ROOM }), searchParams: Promise.resolve({ pagina: "2" }) }));
    expect(getClassroom).toHaveBeenCalledWith(ROOM, "user-1", 2);
    expect(screen.getByRole("link", { name: "Página anterior" })).toHaveAttribute("href", `/turmas/${ROOM}?pagina=1`);
    expect(screen.getByRole("link", { name: "Próxima página" })).toHaveAttribute("href", `/turmas/${ROOM}?pagina=3`);
    expect(screen.getByRole("button", { name: "Remover Aluno 3" })).toBeInTheDocument();
  });

  it("não renderiza landmark de paginação vazio quando há apenas uma página", async () => {
    getClassroom.mockResolvedValue({ ...teacherRoom, hasMoreStudents: false, students: teacherRoom.students.slice(0, 1) });
    render(await TurmaPage({ params: Promise.resolve({ id: ROOM }), searchParams: Promise.resolve({ pagina: "1" }) }));
    expect(screen.queryByRole("navigation", { name: "Paginação de alunos" })).not.toBeInTheDocument();
  });

  it("não oferece próxima página quando o lote está cheio mas é o último", async () => {
    getClassroom.mockResolvedValue({ ...teacherRoom, hasMoreStudents: false });
    render(await TurmaPage({ params: Promise.resolve({ id: ROOM }), searchParams: Promise.resolve({ pagina: "2" }) }));
    expect(screen.getByRole("link", { name: "Página anterior" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Próxima página" })).not.toBeInTheDocument();
  });

  it("falha ao ler a turma mostra aviso e oferece tentar de novo, sem detalhes internos", async () => {
    getClassroom.mockRejectedValue(new Error("detalhe interno"));
    render(await TurmaPage({ params: Promise.resolve({ id: ROOM }) }));
    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível carregar esta turma");
    expect(screen.getByRole("link", { name: "Tentar de novo" })).toHaveAttribute("href", `/turmas/${ROOM}`);
    expect(screen.queryByText(/detalhe interno/)).not.toBeInTheDocument();
  });

  it("identificador inválido ou turma inacessível dá 404", async () => {
    await expect(TurmaPage({ params: Promise.resolve({ id: "nao-e-uuid" }) })).rejects.toThrow("NOT_FOUND");
    expect(getClassroom).not.toHaveBeenCalled();

    getClassroom.mockResolvedValue(null);
    await expect(TurmaPage({ params: Promise.resolve({ id: ROOM }) })).rejects.toThrow("NOT_FOUND");
  });

  const posts = [
    {
      id: "p-1", body: "Prova às 8h.", createdAt: "2026-12-13T12:00:00Z",
      authorKind: "teacher" as const, isMine: false, isHidden: false, reportCount: 0,
    },
    {
      id: "p-2", body: "<b>Obrigado</b>", createdAt: "2026-12-13T11:00:00Z",
      authorKind: "student" as const, isMine: false, isHidden: false, reportCount: 2,
    },
    {
      id: "p-3", body: "Minha dúvida", createdAt: "2026-12-13T10:00:00Z",
      authorKind: "self" as const, isMine: true, isHidden: false, reportCount: 0,
    },
  ];

  it("mural: aluno escreve, apaga a própria mensagem e denuncia as dos outros, sem nomes", async () => {
    getClassroom.mockResolvedValue({ ...teacherRoom, role: "student", isOwner: false });
    listBoard.mockResolvedValue({ posts, hasMore: false });
    render(await TurmaPage({ params: Promise.resolve({ id: ROOM }) }));

    expect(screen.getByRole("heading", { name: "Mural da turma" })).toBeInTheDocument();
    const field = screen.getByLabelText("Nova mensagem");
    expect(field).toHaveAttribute("maxlength", "1000");
    expect(field).toHaveAccessibleDescription(/dados pessoais/);
    expect(screen.getByText("Quem ensina")).toBeInTheDocument();
    expect(screen.getByText("Aluno da turma")).toBeInTheDocument();
    // Texto de usuário aparece como texto, nunca como HTML.
    expect(screen.getByText("<b>Obrigado</b>")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Denunciar" })).toHaveLength(2);
    expect(screen.getAllByRole("button", { name: "Apagar minha mensagem" })).toHaveLength(1);
    expect(screen.queryByRole("button", { name: "Ocultar mensagem" })).not.toBeInTheDocument();
    expect(screen.queryByText(/denúncia/)).not.toBeInTheDocument();
    expect(listBoard).toHaveBeenCalledWith(ROOM, 1);
  });

  it("mural: quem ensina oculta qualquer mensagem e vê denúncias e ocultas", async () => {
    getClassroom.mockResolvedValue(teacherRoom);
    listBoard.mockResolvedValue({
      posts: [...posts.slice(0, 2), { ...posts[2], authorKind: "student", isMine: false, isHidden: true }],
      hasMore: true,
    });
    render(await TurmaPage({ params: Promise.resolve({ id: ROOM }), searchParams: Promise.resolve({ mural: "2" }) }));

    expect(screen.getAllByRole("button", { name: "Ocultar mensagem" })).toHaveLength(2);
    expect(screen.queryByRole("button", { name: "Denunciar" })).not.toBeInTheDocument();
    expect(screen.getByText("2 denúncias")).toBeInTheDocument();
    expect(screen.getByText("Oculta")).toBeInTheDocument();
    expect(listBoard).toHaveBeenCalledWith(ROOM, 2);
    expect(screen.getByRole("link", { name: "Mensagens anteriores" })).toHaveAttribute(
      "href", `/turmas/${ROOM}?mural=3#turma-mural`,
    );
    expect(screen.getByRole("link", { name: "Mensagens mais recentes" })).toHaveAttribute(
      "href", `/turmas/${ROOM}?mural=1#turma-mural`,
    );
  });

  it("mural: turma arquivada só deixa ler; falha do mural não derruba a página", async () => {
    getClassroom.mockResolvedValue({ ...teacherRoom, archived: true });
    listBoard.mockRejectedValue(new Error("detalhe interno"));
    render(await TurmaPage({ params: Promise.resolve({ id: ROOM }) }));

    expect(screen.queryByLabelText("Nova mensagem")).not.toBeInTheDocument();
    expect(screen.getByText("Turma arquivada: o mural só pode ser lido.")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível carregar o mural");
    expect(screen.getByRole("heading", { name: "Alunos" })).toBeInTheDocument();
    expect(screen.queryByText(/detalhe interno/)).not.toBeInTheDocument();
  });
});
