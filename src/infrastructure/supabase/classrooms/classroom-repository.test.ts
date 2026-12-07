import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";

import { ClassroomArchivedError, MAX_CLASSROOMS, MAX_STUDENTS, SupabaseClassroomRepository } from "./classroom-repository";

type Result = { data: unknown; error: { code?: string; message: string } | null };

/** Encadeamento mínimo do construtor de consultas do Supabase. */
function queryReturning(results: Result[]) {
  const calls: Array<[string, unknown[]]> = [];
  const make = () => {
    const result = results.shift() ?? { data: null, error: null };
    const builder: Record<string, unknown> = {};
    for (const method of ["select", "eq", "order", "limit", "range"]) {
      builder[method] = (...args: unknown[]) => {
        calls.push([method, args]);
        return builder;
      };
    }
    builder.maybeSingle = () => Promise.resolve(result);
    builder.then = (resolve: (value: Result) => unknown) => resolve(result);
    return builder;
  };
  return { from: vi.fn(() => make()), calls };
}

const room = {
  id: "room-1",
  title: "Matemática",
  join_code: "ABCD2345",
  archived_at: null,
  owner_id: "teacher-1",
};

describe("SupabaseClassroomRepository", () => {
  it("lista turmas ativas e esconde o código de quem estuda", async () => {
    const query = queryReturning([
      {
        data: [
          { membership_role: "teacher", status: "active", joined_at: "2026-12-06T10:00:00Z", classrooms: room },
          { membership_role: "student", status: "active", joined_at: "2026-12-06T11:00:00Z", classrooms: [{ ...room, id: "room-2" }] },
          { membership_role: "student", status: "active", joined_at: "2026-12-06T12:00:00Z", classrooms: null },
        ],
        error: null,
      },
    ]);
    const repository = new SupabaseClassroomRepository(query as unknown as SupabaseClient);

    const rooms = await repository.listMyClassrooms("teacher-1");

    expect(rooms).toEqual([
      expect.objectContaining({ id: "room-1", role: "teacher", joinCode: "ABCD2345" }),
      expect.objectContaining({ id: "room-2", role: "student", joinCode: null }),
    ]);
    // Escopo da consulta: só os vínculos ativos da própria pessoa.
    expect(query.calls).toContainEqual(["eq", ["member_id", "teacher-1"]]);
    expect(query.calls).toContainEqual(["eq", ["status", "active"]]);
  });

  it("detalhe: professor recebe a lista de alunos; aluno não", async () => {
    const teacherQuery = queryReturning([
      { data: { membership_role: "teacher", status: "active", joined_at: "2026-12-06T10:00:00Z", classrooms: room }, error: null },
      { data: [{ member_id: "s-1", membership_role: "student", status: "active", joined_at: "2026-12-06T11:00:00Z" }], error: null },
    ]);
    const asTeacher = await new SupabaseClassroomRepository(
      teacherQuery as unknown as SupabaseClient,
    ).getClassroom("room-1", "teacher-1");
    expect(asTeacher).toMatchObject({ isOwner: true, students: [{ memberId: "s-1", status: "active" }] });
    expect(teacherQuery.calls).toContainEqual(["range", [0, 500]]);
    expect(teacherQuery.calls).toContainEqual(["order", ["member_id", { ascending: true }]]);
    // Vínculo lido só desta turma, desta pessoa e ativo; alunos só desta turma.
    expect(teacherQuery.calls.filter(([method]) => method === "eq")).toEqual([
      ["eq", ["classroom_id", "room-1"]],
      ["eq", ["member_id", "teacher-1"]],
      ["eq", ["status", "active"]],
      ["eq", ["classroom_id", "room-1"]],
      ["eq", ["membership_role", "student"]],
    ]);

    const studentQuery = queryReturning([
      { data: { membership_role: "student", status: "active", joined_at: "2026-12-06T11:00:00Z", classrooms: room }, error: null },
    ]);
    const asStudent = await new SupabaseClassroomRepository(
      studentQuery as unknown as SupabaseClient,
    ).getClassroom("room-1", "s-1");
    expect(asStudent).toMatchObject({ isOwner: false, joinCode: null, students: [] });
    expect(studentQuery.from).toHaveBeenCalledTimes(1);
  });

  it("busca páginas posteriores de alunos com intervalo estável", async () => {
    const query = queryReturning([
      { data: { membership_role: "teacher", status: "active", joined_at: "2026-12-06T10:00:00Z", classrooms: room }, error: null },
      { data: [], error: null },
    ]);
    await new SupabaseClassroomRepository(query as unknown as SupabaseClient).getClassroom("room-1", "teacher-1", 2);
    expect(query.calls).toContainEqual(["range", [500, 1000]]);
  });

  it.each([0, 499, 500, 501])("detecta próxima página com %i alunos retornados", async (count) => {
    const rows = Array.from({ length: count }, (_, i) => ({
      member_id: `s-${i}`, membership_role: "student", status: "active", joined_at: "2026-12-06T11:00:00Z",
    }));
    const query = queryReturning([
      { data: { membership_role: "teacher", status: "active", joined_at: "2026-12-06T10:00:00Z", classrooms: room }, error: null },
      { data: rows, error: null },
    ]);
    const detail = await new SupabaseClassroomRepository(query as unknown as SupabaseClient).getClassroom("room-1", "teacher-1");
    expect(detail?.students).toHaveLength(Math.min(count, MAX_STUDENTS));
    expect(detail?.hasMoreStudents).toBe(count > MAX_STUDENTS);
  });

  it("detalhe devolve null quando a pessoa não está ativa na turma", async () => {
    const query = queryReturning([{ data: null, error: null }]);
    expect(
      await new SupabaseClassroomRepository(query as unknown as SupabaseClient).getClassroom("room-1", "x"),
    ).toBeNull();
  });

  it.each([
    [{ data: "room-1", error: null }, { status: "joined", classroomId: "room-1" }],
    [{ data: null, error: null }, { status: "not_found" }],
    [{ data: null, error: { code: "P0002", message: "Sala não encontrada." } }, { status: "not_found" }],
    [{ data: null, error: { code: "AA429", message: "Muitas tentativas" } }, { status: "rate_limited" }],
    [{ data: null, error: { code: "42501", message: "negado" } }, { status: "removed" }],
    [{ data: null, error: { code: "22023", message: "já professor" } }, { status: "already_teacher" }],
  ])("entrar com código traduz a resposta do banco %#", async (response, expected) => {
    const rpc = vi.fn(() => Promise.resolve(response));
    const repository = new SupabaseClassroomRepository({ rpc } as unknown as SupabaseClient);

    expect(await repository.joinClassroom("ABCD2345")).toEqual(expected);
    expect(rpc).toHaveBeenCalledWith("join_classroom", { p_join_code: "ABCD2345" });
  });

  it("propaga erros inesperados do banco", async () => {
    const rpc = vi.fn(() => Promise.resolve({ data: null, error: { code: "XX000", message: "falha" } }));
    const repository = new SupabaseClassroomRepository({ rpc } as unknown as SupabaseClient);
    await expect(repository.joinClassroom("ABCD2345")).rejects.toThrow("falha");
    await expect(repository.leaveClassroom("room-1")).rejects.toThrow("falha");
  });

  it("criar turma devolve o identificador da sala criada", async () => {
    const rpc = vi.fn(() => Promise.resolve({ data: { id: "room-9" }, error: null }));
    const repository = new SupabaseClassroomRepository({ rpc } as unknown as SupabaseClient);
    expect(await repository.createClassroom("Física")).toBe("room-9");
    expect(rpc).toHaveBeenCalledWith("create_classroom", { p_title: "Física" });
  });

  it("turma arquivada vira erro próprio ao mudar aluno; outros erros sobem", async () => {
    const archived = vi.fn(() => Promise.resolve({ data: null, error: { code: "AA409", message: "arquivada" } }));
    await expect(
      new SupabaseClassroomRepository({ rpc: archived } as unknown as SupabaseClient).setStudentStatus("r", "s", "removed"),
    ).rejects.toBeInstanceOf(ClassroomArchivedError);

    const other = vi.fn(() => Promise.resolve({ data: null, error: { code: "42501", message: "negado" } }));
    await expect(
      new SupabaseClassroomRepository({ rpc: other } as unknown as SupabaseClient).setStudentStatus("r", "s", "removed"),
    ).rejects.not.toBeInstanceOf(ClassroomArchivedError);
  });

  it("listas têm limite de tamanho", async () => {
    const query = queryReturning([{ data: [], error: null }]);
    await new SupabaseClassroomRepository(query as unknown as SupabaseClient).listMyClassrooms("p");
    expect(query.calls).toContainEqual(["limit", [MAX_CLASSROOMS]]);
  });
});
