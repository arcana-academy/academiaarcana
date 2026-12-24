"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { LIMITE_ORDEM } from "../../../lib/ordem-paginas";
import { createClient } from "../../../lib/supabase/server";
import { carregarSequencia } from "./sequencia-paginas";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function salvarOrdemPaginas(formData: FormData) {
  const [grimoireId, notebookId, chapterId] = [
    "grimoire_id",
    "notebook_id",
    "chapter_id",
  ].map((nome) => {
    const valor = formData.get(nome);

    return typeof valor === "string" && uuidPattern.test(valor) ? valor : null;
  });

  if (!grimoireId || !notebookId || !chapterId) redirect("/grimorios");

  const base =
    `/grimorios/${grimoireId}/cadernos/${notebookId}/capitulos/${chapterId}`;
  const ordem = formData.getAll("pagina");

  if (
    !ordem.length ||
    ordem.length > LIMITE_ORDEM ||
    new Set(ordem).size !== ordem.length ||
    !ordem.every((id) => typeof id === "string" && uuidPattern.test(id))
  ) {
    redirect(`${base}/ordenar?estado=erro`);
  }

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) redirect("/login");

  const sequencia = await carregarSequencia(supabase, user.id, chapterId);

  if (!sequencia) redirect(`${base}/ordenar?estado=erro`);

  // Guarda só páginas que ainda estão neste capítulo.
  const atuais = new Set(sequencia.map((pagina) => pagina.id));
  const { data: salvo, error } = await supabase
    .from("chapters")
    .update({
      page_order: (ordem as string[]).filter((id) => atuais.has(id)),
    })
    .eq("id", chapterId)
    .eq("notebook_id", notebookId)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error || !salvo) redirect(`${base}/ordenar?estado=erro`);

  revalidatePath(base, "layout");
  redirect(`${base}?ordem=capitulo&estado=ordem-salva#lista-paginas`);
}
