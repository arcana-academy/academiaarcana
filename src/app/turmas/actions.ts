"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  BOARD_MESSAGE_MAX_LENGTH,
  BoardRateLimitError,
  ClassroomArchivedError,
  SupabaseClassroomRepository,
  type JoinClassroomResult,
} from "@/infrastructure/supabase/classrooms/classroom-repository";
import { requireAuthenticatedUser } from "@/lib/auth/require-authenticated-user";
import { createClient } from "@/lib/supabase/server";

import { normalizeJoinCode } from "./join-code";
import type { TurmasNoticeKey } from "./notices";

const TITLE_MAX_LENGTH = 120;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Aviso mostrado em /turmas para cada resposta de "entrar com código" que não deu certo. */
const JOIN_FAILURE_NOTICE: Record<
  Exclude<JoinClassroomResult["status"], "joined">,
  TurmasNoticeKey
> = {
  not_found: "codigo-invalido",
  rate_limited: "muitas-tentativas",
  removed: "entrada-negada",
  already_teacher: "ja-professor",
};

/** Lê um campo de texto do formulário; ausente vira texto vazio. */
function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

/** Lê um identificador (UUID) do formulário; qualquer outra coisa vira null. */
function uuidField(formData: FormData, name: string): string | null {
  const value = text(formData, name).trim();
  return UUID_PATTERN.test(value) ? value : null;
}

/** Garante a sessão e devolve o repositório de turmas da pessoa logada. */
async function repositoryForAuthenticatedUser() {
  await requireAuthenticatedUser();
  const supabase = await createClient();
  return new SupabaseClassroomRepository(supabase);
}

/** Redireciona com um aviso da lista fixa de `notices.ts`. */
function goTo(path: string, notice: TurmasNoticeKey): never {
  redirect(`${path}${path.includes("?") ? "&" : "?"}aviso=${notice}`);
}

/**
 * Roda uma operação do banco sobre uma turma; se falhar, volta à página da
 * turma com aviso genérico (sem expor detalhes do erro).
 */
async function runOnClassroom(
  classroomId: string,
  operation: (repository: SupabaseClassroomRepository) => Promise<void>,
): Promise<void> {
  const repository = await repositoryForAuthenticatedUser();
  try {
    await operation(repository);
  } catch (error) {
    goTo(
      `/turmas/${classroomId}`,
      error instanceof ClassroomArchivedError ? "turma-arquivada" : "erro",
    );
  }
}

/** Cria uma turma com o nome informado e abre a página dela. */
export async function createClassroomAction(formData: FormData) {
  const title = text(formData, "title").trim();
  if (!title || title.length > TITLE_MAX_LENGTH) {
    goTo("/turmas", "titulo-invalido");
  }

  const repository = await repositoryForAuthenticatedUser();
  let classroomId: string;
  try {
    classroomId = await repository.createClassroom(title);
  } catch {
    goTo("/turmas", "erro");
  }

  revalidatePath("/turmas");
  goTo(`/turmas/${classroomId}`, "criada");
}

/** Entra numa turma pelo código. O banco limita as tentativas por conta. */
export async function joinClassroomAction(formData: FormData) {
  const code = normalizeJoinCode(text(formData, "code"));
  if (!code) {
    goTo("/turmas", "codigo-invalido");
  }

  const repository = await repositoryForAuthenticatedUser();
  let result: JoinClassroomResult;
  try {
    result = await repository.joinClassroom(code);
  } catch {
    goTo("/turmas", "erro");
  }

  if (result.status !== "joined") {
    goTo("/turmas", JOIN_FAILURE_NOTICE[result.status]);
  }
  revalidatePath("/turmas");
  goTo(`/turmas/${result.classroomId}`, "entrou");
}

/** Aluno sai da turma. */
export async function leaveClassroomAction(formData: FormData) {
  const classroomId = uuidField(formData, "classroomId");
  if (!classroomId) goTo("/turmas", "erro");

  await runOnClassroom(classroomId, (repository) =>
    repository.leaveClassroom(classroomId),
  );
  revalidatePath("/turmas");
  goTo("/turmas", "saiu");
}

/** Quem criou a turma fecha a entrada de novos alunos. */
export async function archiveClassroomAction(formData: FormData) {
  const classroomId = uuidField(formData, "classroomId");
  if (!classroomId) goTo("/turmas", "erro");

  await runOnClassroom(classroomId, (repository) =>
    repository.archiveClassroom(classroomId),
  );
  revalidatePath("/turmas");
  goTo(`/turmas/${classroomId}`, "arquivada");
}

/** Lê o estado pedido para o aluno: só "active" (readmitir) ou "removed". */
function studentStatusField(formData: FormData): "active" | "removed" | null {
  const status = text(formData, "status");
  return status === "active" || status === "removed" ? status : null;
}

/**
 * Quem criou a turma remove ou readmite um aluno. A permissão é conferida
 * no banco (`set_classroom_student_status` exige ser dono da turma).
 */
export async function setStudentStatusAction(formData: FormData) {
  const classroomId = uuidField(formData, "classroomId");
  if (!classroomId) goTo("/turmas", "erro");
  const studentId = uuidField(formData, "studentId");
  const status = studentStatusField(formData);
  if (!studentId || !status) goTo(`/turmas/${classroomId}`, "erro");

  await runOnClassroom(classroomId, (repository) =>
    repository.setStudentStatus(classroomId, studentId, status),
  );
  revalidatePath(`/turmas/${classroomId}`);
  const page = text(formData, "pagina");
  const pageNumber = /^[1-9]\d{0,4}$/.test(page) ? Number(page) : 1;
  const suffix = pageNumber > 1 && pageNumber <= 10_000 ? `?pagina=${pageNumber}` : "";
  goTo(
    `/turmas/${classroomId}${suffix}`,
    status === "removed" ? "aluno-removido" : "aluno-readmitido",
  );
}

/** Aviso do mural para cada falha conhecida; o resto vira aviso genérico. */
function boardFailureNotice(error: unknown): TurmasNoticeKey {
  if (error instanceof BoardRateLimitError) return "mural-limite";
  if (error instanceof ClassroomArchivedError) return "mural-arquivado";
  return "erro";
}

/** Roda uma operação do mural e volta à turma com o aviso do resultado. */
async function runOnBoard(
  classroomId: string,
  operation: (repository: SupabaseClassroomRepository) => Promise<void>,
  success: TurmasNoticeKey,
): Promise<never> {
  const repository = await repositoryForAuthenticatedUser();
  try {
    await operation(repository);
  } catch (error) {
    goTo(`/turmas/${classroomId}`, boardFailureNotice(error));
  }
  revalidatePath(`/turmas/${classroomId}`);
  goTo(`/turmas/${classroomId}`, success);
}

/** Publica uma mensagem no mural. O banco confere participação, turma aberta e limite. */
export async function postToBoardAction(formData: FormData) {
  const classroomId = uuidField(formData, "classroomId");
  if (!classroomId) goTo("/turmas", "erro");
  const body = text(formData, "body").trim();
  if (!body || body.length > BOARD_MESSAGE_MAX_LENGTH) {
    goTo(`/turmas/${classroomId}`, "mural-invalido");
  }

  await runOnBoard(
    classroomId,
    (repository) => repository.postToBoard(classroomId, body),
    "mural-enviada",
  );
}

/** Apaga a própria mensagem ou, para quem ensina, oculta qualquer mensagem. */
export async function hideBoardPostAction(formData: FormData) {
  const classroomId = uuidField(formData, "classroomId");
  if (!classroomId) goTo("/turmas", "erro");
  const postId = uuidField(formData, "postId");
  if (!postId) goTo(`/turmas/${classroomId}`, "erro");

  await runOnBoard(
    classroomId,
    (repository) => repository.hideBoardPost(postId),
    "mural-apagada",
  );
}

/** Denuncia a mensagem de outra pessoa para quem ensina. */
export async function reportBoardPostAction(formData: FormData) {
  const classroomId = uuidField(formData, "classroomId");
  if (!classroomId) goTo("/turmas", "erro");
  const postId = uuidField(formData, "postId");
  if (!postId) goTo(`/turmas/${classroomId}`, "erro");

  await runOnBoard(
    classroomId,
    (repository) => repository.reportBoardPost(postId),
    "mural-denunciada",
  );
}
