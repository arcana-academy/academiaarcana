"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { SupabaseClassroomRepository } from "@/infrastructure/supabase/classrooms/classroom-repository";
import { requireAuthenticatedUser } from "@/lib/auth/require-authenticated-user";
import { createClient } from "@/lib/supabase/server";

import { normalizeJoinCode } from "./join-code";
import type { TurmasNoticeKey } from "./notices";

const TITLE_MAX_LENGTH = 120;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function uuidField(formData: FormData, name: string): string | null {
  const value = text(formData, name).trim();
  return UUID_PATTERN.test(value) ? value : null;
}

async function repositoryForAuthenticatedUser() {
  const claims = await requireAuthenticatedUser();
  const supabase = await createClient();
  return {
    userId: claims.sub,
    repository: new SupabaseClassroomRepository(supabase),
  };
}

function goTo(path: string, notice: TurmasNoticeKey): never {
  redirect(`${path}?aviso=${notice}`);
}

export async function createClassroomAction(formData: FormData) {
  const title = text(formData, "title").trim();
  if (!title || title.length > TITLE_MAX_LENGTH) {
    goTo("/turmas", "titulo-invalido");
  }

  const { repository } = await repositoryForAuthenticatedUser();
  let classroomId: string;
  try {
    classroomId = await repository.createClassroom(title);
  } catch {
    goTo("/turmas", "erro");
  }

  revalidatePath("/turmas");
  goTo(`/turmas/${classroomId}`, "criada");
}

export async function joinClassroomAction(formData: FormData) {
  const code = normalizeJoinCode(text(formData, "code"));
  if (!code) {
    goTo("/turmas", "codigo-invalido");
  }

  const { repository } = await repositoryForAuthenticatedUser();
  let result: Awaited<ReturnType<SupabaseClassroomRepository["joinClassroom"]>>;
  try {
    result = await repository.joinClassroom(code);
  } catch {
    goTo("/turmas", "erro");
  }

  switch (result.status) {
    case "joined":
      revalidatePath("/turmas");
      goTo(`/turmas/${result.classroomId}`, "entrou");
    case "rate_limited":
      goTo("/turmas", "muitas-tentativas");
    case "removed":
      goTo("/turmas", "entrada-negada");
    case "already_teacher":
      goTo("/turmas", "ja-professor");
    default:
      goTo("/turmas", "codigo-invalido");
  }
}

export async function leaveClassroomAction(formData: FormData) {
  const classroomId = uuidField(formData, "classroomId");
  if (!classroomId) goTo("/turmas", "erro");

  const { repository } = await repositoryForAuthenticatedUser();
  try {
    await repository.leaveClassroom(classroomId);
  } catch {
    goTo(`/turmas/${classroomId}`, "erro");
  }

  revalidatePath("/turmas");
  goTo("/turmas", "saiu");
}

export async function archiveClassroomAction(formData: FormData) {
  const classroomId = uuidField(formData, "classroomId");
  if (!classroomId) goTo("/turmas", "erro");

  const { repository } = await repositoryForAuthenticatedUser();
  try {
    await repository.archiveClassroom(classroomId);
  } catch {
    goTo(`/turmas/${classroomId}`, "erro");
  }

  revalidatePath("/turmas");
  goTo(`/turmas/${classroomId}`, "arquivada");
}

export async function setStudentStatusAction(formData: FormData) {
  const classroomId = uuidField(formData, "classroomId");
  const studentId = uuidField(formData, "studentId");
  const status = text(formData, "status");
  if (!classroomId) goTo("/turmas", "erro");
  if (!studentId || (status !== "active" && status !== "removed")) {
    goTo(`/turmas/${classroomId}`, "erro");
  }

  const { repository } = await repositoryForAuthenticatedUser();
  try {
    await repository.setStudentStatus(classroomId, studentId, status);
  } catch {
    goTo(`/turmas/${classroomId}`, "erro");
  }

  revalidatePath(`/turmas/${classroomId}`);
  goTo(
    `/turmas/${classroomId}`,
    status === "removed" ? "aluno-removido" : "aluno-readmitido",
  );
}
