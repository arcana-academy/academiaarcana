"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "../../../lib/supabase/server";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Caminho até o item: o último campo é o próprio item e o anterior, o que o contém.
const CAMINHOS = {
  grimoires: ["grimoire_id"],
  notebooks: ["grimoire_id", "notebook_id"],
  chapters: ["grimoire_id", "notebook_id", "chapter_id"],
  pages: ["grimoire_id", "notebook_id", "chapter_id", "page_id"],
};

/** Marca ou desmarca o item como arquivado. Repetir o envio mantém a primeira data. */
async function marcar(
  formData: FormData,
  tabela: keyof typeof CAMINHOS,
  arquivar: boolean
) {
  const campos = CAMINHOS[tabela];
  const valores = campos.map((nome) => formData.get(nome));

  if (!valores.every((id) => typeof id === "string" && uuidPattern.test(id))) {
    redirect("/grimorios");
  }

  const ids = valores as string[];
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) redirect("/login");

  const item: Record<string, string> = {
    id: ids[ids.length - 1],
    user_id: user.id,
  };

  if (ids.length > 1) item[campos[ids.length - 2]] = ids[ids.length - 2];

  let alteracao = supabase
    .from(tabela)
    .update({ archived_at: arquivar ? new Date().toISOString() : null })
    .match(item);

  if (arquivar) alteracao = alteracao.is("archived_at", null);

  let { data, error } = await alteracao.select("id").maybeSingle();

  if (arquivar && !error && !data) {
    // Envio repetido: o item já pode estar arquivado.
    ({ data, error } = await supabase
      .from(tabela)
      .select("id")
      .match(item)
      .not("archived_at", "is", null)
      .maybeSingle());
  }

  const ok = !error && data;

  if (ok) revalidatePath("/", "layout");

  return { ids, ok };
}

export async function arquivarPagina(formData: FormData) {
  const { ids: [grimorio, caderno, capitulo], ok } =
    await marcar(formData, "pages", true);

  redirect(
    `/grimorios/${grimorio}/cadernos/${caderno}/capitulos/${capitulo}` +
      `?estado=${ok ? "pagina-arquivada" : "arquivar-erro"}#lista-paginas`
  );
}

export async function restaurarPagina(formData: FormData) {
  const { ids: [grimorio, caderno, capitulo], ok } =
    await marcar(formData, "pages", false);

  redirect(
    `/grimorios/${grimorio}/cadernos/${caderno}/capitulos/${capitulo}` +
      `/arquivadas?estado=${ok ? "restaurada" : "erro"}`
  );
}

export async function arquivarCapitulo(formData: FormData) {
  const { ids: [grimorio, caderno], ok } =
    await marcar(formData, "chapters", true);

  redirect(
    `/grimorios/${grimorio}/cadernos/${caderno}` +
      `?estado=${ok ? "capitulo-arquivado" : "arquivar-erro"}#lista-capitulos`
  );
}

export async function restaurarCapitulo(formData: FormData) {
  const { ids: [grimorio, caderno], ok } =
    await marcar(formData, "chapters", false);

  redirect(
    `/grimorios/${grimorio}/cadernos/${caderno}` +
      `/arquivados?estado=${ok ? "restaurado" : "erro"}`
  );
}

export async function arquivarCaderno(formData: FormData) {
  const { ids: [grimorio], ok } = await marcar(formData, "notebooks", true);

  redirect(
    `/grimorios/${grimorio}` +
      `?estado=${ok ? "caderno-arquivado" : "arquivar-erro"}#lista-cadernos`
  );
}

export async function restaurarCaderno(formData: FormData) {
  const { ids: [grimorio], ok } = await marcar(formData, "notebooks", false);

  redirect(
    `/grimorios/${grimorio}/arquivados?estado=${ok ? "restaurado" : "erro"}`
  );
}

export async function arquivarGrimorio(formData: FormData) {
  const { ok } = await marcar(formData, "grimoires", true);

  redirect(
    `/grimorios?estado=${ok ? "arquivado" : "arquivar-erro"}#lista-grimorios`
  );
}

export async function restaurarGrimorio(formData: FormData) {
  const { ok } = await marcar(formData, "grimoires", false);

  redirect(`/grimorios/arquivados?estado=${ok ? "restaurado" : "erro"}`);
}
