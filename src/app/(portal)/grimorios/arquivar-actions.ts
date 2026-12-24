"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "../../../lib/supabase/server";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Marca ou desmarca a página como arquivada. Repetir o envio não muda nada. */
async function marcarPagina(formData: FormData, arquivar: boolean) {
  const ids = ["grimoire_id", "notebook_id", "chapter_id", "page_id"].map(
    (nome) => formData.get(nome)
  );

  if (!ids.every((id) => typeof id === "string" && uuidPattern.test(id))) {
    redirect("/grimorios");
  }

  const [grimoireId, notebookId, chapterId, pageId] = ids as string[];
  const base =
    `/grimorios/${grimoireId}/cadernos/${notebookId}/capitulos/${chapterId}`;
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) redirect("/login");

  const { data, error } = await supabase
    .from("pages")
    .update({ archived_at: arquivar ? new Date().toISOString() : null })
    .eq("id", pageId)
    .eq("chapter_id", chapterId)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  const ok = !error && data;

  if (ok) revalidatePath("/", "layout");

  return { base, ok };
}

/** O mesmo que marcarPagina, para um capítulo do caderno. */
async function marcarCapitulo(formData: FormData, arquivar: boolean) {
  const ids = ["grimoire_id", "notebook_id", "chapter_id"].map((nome) =>
    formData.get(nome)
  );

  if (!ids.every((id) => typeof id === "string" && uuidPattern.test(id))) {
    redirect("/grimorios");
  }

  const [grimoireId, notebookId, chapterId] = ids as string[];
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) redirect("/login");

  const { data, error } = await supabase
    .from("chapters")
    .update({ archived_at: arquivar ? new Date().toISOString() : null })
    .eq("id", chapterId)
    .eq("notebook_id", notebookId)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  const ok = !error && data;

  if (ok) revalidatePath("/", "layout");

  return { base: `/grimorios/${grimoireId}/cadernos/${notebookId}`, ok };
}

export async function arquivarPagina(formData: FormData) {
  const { base, ok } = await marcarPagina(formData, true);

  redirect(
    `${base}?estado=${ok ? "pagina-arquivada" : "arquivar-erro"}#lista-paginas`
  );
}

export async function restaurarPagina(formData: FormData) {
  const { base, ok } = await marcarPagina(formData, false);

  redirect(`${base}/arquivadas?estado=${ok ? "restaurada" : "erro"}`);
}

export async function arquivarCapitulo(formData: FormData) {
  const { base, ok } = await marcarCapitulo(formData, true);

  redirect(
    `${base}?estado=${ok ? "capitulo-arquivado" : "arquivar-erro"}#lista-capitulos`
  );
}

export async function restaurarCapitulo(formData: FormData) {
  const { base, ok } = await marcarCapitulo(formData, false);

  redirect(`${base}/arquivados?estado=${ok ? "restaurado" : "erro"}`);
}
