"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "../../../lib/supabase/server";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function lerIds(formData: FormData, nomes: string[]): string[] {
  const ids = nomes.map((nome) => formData.get(nome));

  if (!ids.every((id) => typeof id === "string" && uuidPattern.test(id))) {
    redirect("/grimorios");
  }

  return ids as string[];
}

function lerDestino(formData: FormData): string | null {
  const destino = formData.get("destino");

  return typeof destino === "string" && uuidPattern.test(destino)
    ? destino.toLowerCase()
    : null;
}

export async function moverPagina(formData: FormData) {
  const [grimoireId, notebookId, chapterId, pageId] = lerIds(formData, [
    "grimoire_id",
    "notebook_id",
    "chapter_id",
    "page_id",
  ]);

  const origem =
    `/grimorios/${grimoireId}/cadernos/${notebookId}/capitulos/${chapterId}`;
  const formulario = `${origem}/paginas/${pageId}/mover`;
  const destino = lerDestino(formData);

  if (!destino || destino === chapterId.toLowerCase()) {
    redirect(`${formulario}?estado=invalido`);
  }

  const supabase = await createClient();
  const { data: { user }, error: authError } =
    await supabase.auth.getUser();

  if (authError || !user) redirect("/login");

  const { data: capitulo } = await supabase
    .from("chapters")
    .select("id, notebook_id")
    .eq("id", destino)
    .eq("user_id", user.id)
    .is("archived_at", null)
    .maybeSingle();

  const { data: caderno } = capitulo
    ? await supabase
        .from("notebooks")
        .select("id, grimoire_id, grimoires!inner()")
        .eq("id", capitulo.notebook_id)
        .eq("user_id", user.id)
        .is("archived_at", null)
        .is("grimoires.archived_at", null)
        .maybeSingle()
    : { data: null };

  if (!capitulo || !caderno) {
    redirect(`${formulario}?estado=erro`);
  }

  // O capítulo de origem no filtro impede mover de novo
  // a partir de uma tela desatualizada.
  const { data: movida, error } = await supabase
    .from("pages")
    .update({ chapter_id: capitulo.id })
    .eq("id", pageId)
    .eq("chapter_id", chapterId)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    redirect(`${formulario}?estado=erro`);
  }

  if (!movida) {
    // Envio repetido: a página já pode estar no destino.
    const { data: jaMovida } = await supabase
      .from("pages")
      .select("id")
      .eq("id", pageId)
      .eq("chapter_id", capitulo.id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!jaMovida) redirect(`${formulario}?estado=erro`);
  }

  const novaBase =
    `/grimorios/${caderno.grimoire_id}/cadernos/${caderno.id}/capitulos/${capitulo.id}`;

  revalidatePath(origem);
  revalidatePath(novaBase);

  redirect(`${novaBase}?estado=pagina-movida#lista-paginas`);
}

export async function moverCapitulo(formData: FormData) {
  const [grimoireId, notebookId, chapterId] = lerIds(formData, [
    "grimoire_id",
    "notebook_id",
    "chapter_id",
  ]);

  const origem = `/grimorios/${grimoireId}/cadernos/${notebookId}`;
  const formulario = `${origem}/capitulos/${chapterId}/mover`;
  const destino = lerDestino(formData);

  if (!destino || destino === notebookId.toLowerCase()) {
    redirect(`${formulario}?estado=invalido`);
  }

  const supabase = await createClient();
  const { data: { user }, error: authError } =
    await supabase.auth.getUser();

  if (authError || !user) redirect("/login");

  const { data: caderno } = await supabase
    .from("notebooks")
    .select("id, grimoire_id, grimoires!inner()")
    .eq("id", destino)
    .eq("user_id", user.id)
    .is("archived_at", null)
    .is("grimoires.archived_at", null)
    .maybeSingle();

  if (!caderno) {
    redirect(`${formulario}?estado=erro`);
  }

  const { data: movido, error } = await supabase
    .from("chapters")
    .update({ notebook_id: caderno.id })
    .eq("id", chapterId)
    .eq("notebook_id", notebookId)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    redirect(`${formulario}?estado=erro`);
  }

  if (!movido) {
    // Envio repetido: o capítulo já pode estar no destino.
    const { data: jaMovido } = await supabase
      .from("chapters")
      .select("id")
      .eq("id", chapterId)
      .eq("notebook_id", caderno.id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!jaMovido) redirect(`${formulario}?estado=erro`);
  }

  const novaBase =
    `/grimorios/${caderno.grimoire_id}/cadernos/${caderno.id}`;

  revalidatePath(origem);
  revalidatePath(novaBase);

  redirect(`${novaBase}?estado=capitulo-movido#lista-capitulos`);
}
