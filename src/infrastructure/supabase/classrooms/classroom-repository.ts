import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Salas (Turmas) do lote 2 sobre as tabelas do lote 1
 * (supabase/migrations/20261206090000_classrooms_mentorships_v1.sql).
 * Toda escrita passa pelas funções do banco; aqui só se lê o que o RLS deixa.
 */

export type ClassroomRole = "teacher" | "student";
export type ClassroomMemberStatus = "active" | "left" | "removed";

export type ClassroomSummary = {
  id: string;
  title: string;
  role: ClassroomRole;
  archived: boolean;
  /** Só aparece para quem ensina na sala. */
  joinCode: string | null;
  joinedAt: string;
};

export type ClassroomStudent = {
  memberId: string;
  status: ClassroomMemberStatus;
  joinedAt: string;
};

export type ClassroomDetail = ClassroomSummary & {
  isOwner: boolean;
  /** Lista de alunos; vazia para quem não ensina na sala. */
  students: ClassroomStudent[];
  /** Indica se existe pelo menos mais um aluno após esta página. */
  hasMoreStudents: boolean;
};

export type JoinClassroomResult =
  | { status: "joined"; classroomId: string }
  | { status: "not_found" }
  | { status: "rate_limited" }
  | { status: "removed" }
  | { status: "already_teacher" };

/** Limites exibidos; alunos incluem uma linha extra na consulta para detectar a próxima página. */
export const MAX_CLASSROOMS = 200;
export const MAX_STUDENTS = 500;

/** Mensagens do mural lidas por página (a consulta pede uma a mais para saber se há outra página). */
export const BOARD_PAGE_SIZE = 50;
export const BOARD_MESSAGE_MAX_LENGTH = 1000;

export type BoardAuthorKind = "self" | "teacher" | "student";

export type BoardPost = {
  id: string;
  /** Texto da mensagem; null quando oculta para quem não ensina. */
  body: string | null;
  createdAt: string;
  authorKind: BoardAuthorKind;
  isMine: boolean;
  isHidden: boolean;
  /** Total de denúncias; só preenchido para quem ensina. */
  reportCount: number;
};

export type BoardPage = { posts: BoardPost[]; hasMore: boolean };

/** Muitas mensagens seguidas no mural (limite do banco). */
export class BoardRateLimitError extends Error {
  constructor() {
    super("Muitas mensagens seguidas.");
    this.name = "BoardRateLimitError";
  }
}

/** A turma está arquivada: alunos não podem mais ser removidos ou readmitidos. */
export class ClassroomArchivedError extends Error {
  constructor() {
    super("Turma arquivada.");
    this.name = "ClassroomArchivedError";
  }
}

type BoardRow = {
  id: string;
  body: string | null;
  created_at: string;
  author_kind: BoardAuthorKind;
  is_mine: boolean;
  is_hidden: boolean;
  report_count: number | null;
};

type ClassroomRow = {
  id: string;
  title: string;
  join_code: string;
  archived_at: string | null;
  owner_id: string;
};

type MembershipRow = {
  membership_role: ClassroomRole;
  status: ClassroomMemberStatus;
  joined_at: string;
  classrooms: ClassroomRow | ClassroomRow[] | null;
};

type MemberRow = {
  member_id: string;
  membership_role: ClassroomRole;
  status: ClassroomMemberStatus;
  joined_at: string;
};

/**
 * Códigos de erro das funções de turma (migrações dos lotes 1 e 2).
 * P0002: o lote 1, antes da migração do lote 2, respondia código inexistente com erro.
 */
const JOIN_ERROR_STATUS: Record<string, Exclude<JoinClassroomResult["status"], "joined">> = {
  AA429: "rate_limited",
  P0002: "not_found",
  "42501": "removed",
  "22023": "already_teacher",
};

type RpcError = { code?: string; message: string } | null;

/** O Supabase pode devolver a turma ligada como objeto ou lista; pega a primeira. */
function firstClassroom(value: MembershipRow["classrooms"]): ClassroomRow | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value;
}

/** Converte a linha de participação no resumo usado pelas telas. */
function toSummary(row: MembershipRow): ClassroomSummary | null {
  const room = firstClassroom(row.classrooms);
  if (!room) return null;
  return {
    id: room.id,
    title: room.title,
    role: row.membership_role,
    archived: room.archived_at !== null,
    joinCode: row.membership_role === "teacher" ? room.join_code : null,
    joinedAt: row.joined_at,
  };
}

/** Transforma o erro do Supabase em exceção. */
function failIfError(error: RpcError): void {
  if (error) {
    throw new Error(error.message);
  }
}

/** Traduz um erro conhecido de `join_classroom`; erros inesperados sobem. */
function joinFailure(error: { code?: string; message: string }): JoinClassroomResult {
  const status = JOIN_ERROR_STATUS[error.code ?? ""];
  if (!status) throw new Error(error.message);
  return { status };
}

/** Sem erro: um id é entrada feita; NULL é código inexistente ou sala fechada. */
function joinSuccess(data: unknown): JoinClassroomResult {
  return typeof data === "string" && data
    ? { status: "joined", classroomId: data }
    : { status: "not_found" };
}

/** Acesso às turmas pelo Supabase, sempre como a pessoa logada (RLS). */
export class SupabaseClassroomRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  /** Turmas em que a pessoa participa agora (ensinando ou estudando). */
  async listMyClassrooms(memberId: string): Promise<ClassroomSummary[]> {
    const { data, error } = await this.supabase
      .from("classroom_members")
      .select(
        "membership_role, status, joined_at, classrooms (id, title, join_code, archived_at, owner_id)",
      )
      .eq("member_id", memberId)
      .eq("status", "active")
      .order("joined_at", { ascending: false })
      .limit(MAX_CLASSROOMS);

    failIfError(error);

    return ((data ?? []) as MembershipRow[])
      .map(toSummary)
      .filter((room): room is ClassroomSummary => room !== null);
  }

  /** Uma turma em que a pessoa participa agora; null se não participa. */
  async getClassroom(
    classroomId: string,
    memberId: string,
    studentPage = 1,
  ): Promise<ClassroomDetail | null> {
    const { data, error } = await this.supabase
      .from("classroom_members")
      .select(
        "membership_role, status, joined_at, classrooms (id, title, join_code, archived_at, owner_id)",
      )
      .eq("classroom_id", classroomId)
      .eq("member_id", memberId)
      .eq("status", "active")
      .maybeSingle();

    failIfError(error);
    if (!data) return null;

    const row = data as MembershipRow;
    const summary = toSummary(row);
    const room = firstClassroom(row.classrooms);
    if (!summary || !room) return null;

    const page = summary.role === "teacher"
      ? await this.listStudents(classroomId, studentPage)
      : { students: [], hasMoreStudents: false };
    return { ...summary, isOwner: room.owner_id === memberId, ...page };
  }

  /** Alunos da turma, na ordem de entrada. O RLS só libera para quem ensina. */
  private async listStudents(classroomId: string, page: number): Promise<{ students: ClassroomStudent[]; hasMoreStudents: boolean }> {
    const safePage = Number.isSafeInteger(page) && page >= 1 && page <= 10_000 ? page : 1;
    const offset = (safePage - 1) * MAX_STUDENTS;
    const { data, error } = await this.supabase
      .from("classroom_members")
      .select("member_id, membership_role, status, joined_at")
      .eq("classroom_id", classroomId)
      .eq("membership_role", "student")
      .order("joined_at", { ascending: true })
      .order("member_id", { ascending: true })
      .range(offset, offset + MAX_STUDENTS);

    failIfError(error);
    const rows = (data ?? []) as MemberRow[];
    return {
      hasMoreStudents: rows.length > MAX_STUDENTS,
      students: rows.slice(0, MAX_STUDENTS).map((member) => ({
        memberId: member.member_id,
        status: member.status,
        joinedAt: member.joined_at,
      })),
    };
  }

  /** Cria a turma (a pessoa vira professora dela) e devolve o identificador. */
  async createClassroom(title: string): Promise<string> {
    const { data, error } = await this.supabase.rpc("create_classroom", {
      p_title: title,
    });
    failIfError(error);

    const room = (Array.isArray(data) ? data[0] : data) as { id?: string } | null;
    if (!room?.id) {
      throw new Error("A turma não foi criada.");
    }
    return room.id;
  }

  /** Entra na turma pelo código e traduz a resposta do banco. */
  async joinClassroom(joinCode: string): Promise<JoinClassroomResult> {
    const { data, error } = await this.supabase.rpc("join_classroom", {
      p_join_code: joinCode,
    });

    if (error) return joinFailure(error);
    return joinSuccess(data);
  }

  /** Aluno sai da turma. */
  async leaveClassroom(classroomId: string): Promise<void> {
    const { error } = await this.supabase.rpc("leave_classroom", {
      p_classroom_id: classroomId,
    });
    failIfError(error);
  }

  /** Quem criou a turma remove ou readmite um aluno. */
  async setStudentStatus(
    classroomId: string,
    studentId: string,
    status: "active" | "removed",
  ): Promise<void> {
    const { error } = await this.supabase.rpc("set_classroom_student_status", {
      p_classroom_id: classroomId,
      p_student_id: studentId,
      p_status: status,
    });
    if (error?.code === "AA409") throw new ClassroomArchivedError();
    failIfError(error);
  }

  /** Quem criou a turma fecha a entrada de novos alunos. */
  async archiveClassroom(classroomId: string): Promise<void> {
    const { error } = await this.supabase.rpc("archive_classroom", {
      p_classroom_id: classroomId,
    });
    failIfError(error);
  }

  /** Página do mural (mais recentes primeiro). O banco confere se a pessoa participa. */
  async listBoard(classroomId: string, page = 1): Promise<BoardPage> {
    const safePage = Number.isSafeInteger(page) && page >= 1 && page <= 1_000 ? page : 1;
    const { data, error } = await this.supabase.rpc("list_classroom_posts", {
      p_classroom_id: classroomId,
      p_limit: BOARD_PAGE_SIZE + 1,
      p_offset: (safePage - 1) * BOARD_PAGE_SIZE,
    });
    failIfError(error);
    const rows = (data ?? []) as BoardRow[];
    return {
      hasMore: rows.length > BOARD_PAGE_SIZE,
      posts: rows.slice(0, BOARD_PAGE_SIZE).map((row) => ({
        id: row.id,
        body: row.body,
        createdAt: row.created_at,
        authorKind: row.author_kind,
        isMine: row.is_mine,
        isHidden: row.is_hidden,
        reportCount: row.report_count ?? 0,
      })),
    };
  }

  /** Publica uma mensagem no mural da turma. */
  async postToBoard(classroomId: string, body: string): Promise<void> {
    const { error } = await this.supabase.rpc("post_classroom_message", {
      p_classroom_id: classroomId,
      p_body: body,
    });
    if (error?.code === "AA429") throw new BoardRateLimitError();
    if (error?.code === "AA409") throw new ClassroomArchivedError();
    failIfError(error);
  }

  /** Quem escreveu apaga a própria mensagem; quem ensina oculta qualquer uma. */
  async hideBoardPost(postId: string): Promise<void> {
    const { error } = await this.supabase.rpc("hide_classroom_post", {
      p_post_id: postId,
    });
    failIfError(error);
  }

  /** Denuncia a mensagem de outra pessoa para quem ensina. */
  async reportBoardPost(postId: string): Promise<void> {
    const { error } = await this.supabase.rpc("report_classroom_post", {
      p_post_id: postId,
    });
    failIfError(error);
  }
}
