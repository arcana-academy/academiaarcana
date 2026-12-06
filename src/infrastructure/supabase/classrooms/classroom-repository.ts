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
};

export type JoinClassroomResult =
  | { status: "joined"; classroomId: string }
  | { status: "not_found" }
  | { status: "rate_limited" }
  | { status: "removed" }
  | { status: "already_teacher" };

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

type RpcError = { code?: string; message: string } | null;

function firstClassroom(value: MembershipRow["classrooms"]): ClassroomRow | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value;
}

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

function failIfError(error: RpcError): void {
  if (error) {
    throw new Error(error.message);
  }
}

export class SupabaseClassroomRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async listMyClassrooms(memberId: string): Promise<ClassroomSummary[]> {
    const { data, error } = await this.supabase
      .from("classroom_members")
      .select(
        "membership_role, status, joined_at, classrooms (id, title, join_code, archived_at, owner_id)",
      )
      .eq("member_id", memberId)
      .eq("status", "active")
      .order("joined_at", { ascending: false });

    failIfError(error);

    return ((data ?? []) as MembershipRow[])
      .map(toSummary)
      .filter((room): room is ClassroomSummary => room !== null);
  }

  async getClassroom(
    classroomId: string,
    memberId: string,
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

    let students: ClassroomStudent[] = [];
    if (summary.role === "teacher") {
      const members = await this.supabase
        .from("classroom_members")
        .select("member_id, membership_role, status, joined_at")
        .eq("classroom_id", classroomId)
        .eq("membership_role", "student")
        .order("joined_at", { ascending: true });

      failIfError(members.error);
      students = ((members.data ?? []) as MemberRow[]).map((member) => ({
        memberId: member.member_id,
        status: member.status,
        joinedAt: member.joined_at,
      }));
    }

    return { ...summary, isOwner: room.owner_id === memberId, students };
  }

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

  async joinClassroom(joinCode: string): Promise<JoinClassroomResult> {
    const { data, error } = await this.supabase.rpc("join_classroom", {
      p_join_code: joinCode,
    });

    if (error) {
      // Códigos definidos nas migrações de salas (lotes 1 e 2).
      if (error.code === "AA429") return { status: "rate_limited" };
      // Lote 1 (antes da migração do lote 2) respondia código inexistente com erro.
      if (error.code === "P0002") return { status: "not_found" };
      if (error.code === "42501") return { status: "removed" };
      if (error.code === "22023") return { status: "already_teacher" };
      throw new Error(error.message);
    }

    if (typeof data !== "string" || !data) {
      return { status: "not_found" };
    }
    return { status: "joined", classroomId: data };
  }

  async leaveClassroom(classroomId: string): Promise<void> {
    const { error } = await this.supabase.rpc("leave_classroom", {
      p_classroom_id: classroomId,
    });
    failIfError(error);
  }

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
    failIfError(error);
  }

  async archiveClassroom(classroomId: string): Promise<void> {
    const { error } = await this.supabase.rpc("archive_classroom", {
      p_classroom_id: classroomId,
    });
    failIfError(error);
  }
}
