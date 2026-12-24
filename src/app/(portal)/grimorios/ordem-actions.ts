"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { LIMITE_ORDEM, montarOrdem } from "../../../lib/ordem-paginas";
import { createClient } from "../../../lib/supabase/server";
import {
  carregarSequencia,
  carregarSequenciaCadernos,
  carregarSequenciaCapitulos,
} from "./sequencia-paginas";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function lerId(formData: FormData, nome: string) {
  const valor = formData.get(nome);

  return typeof valor === "string" && uuidPattern.test(valor) ? valor : null;
}

/** Ordem enviada pela tela, ou null quando vazia, repetida ou inválida. */
function lerOrdem(formData: FormData) {
  const ordem = formData.getAll("item");

  return ordem.length > 0 &&
    ordem.length <= LIMITE_ORDEM &&
    new Set(ordem).size === ordem.length &&
    ordem.every((id) => typeof id === "string" && uuidPattern.test(id))
    ? (ordem as string[])
    : null;
}

async function exigirConta() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) redirect("/login");

  return { supabase, userId: user.id };
}

export async function salvarOrdemPaginas(formData: FormData) {
  const grimoireId = lerId(formData, "grimoire_id");
  const notebookId = lerId(formData, "notebook_id");
  const chapterId = lerId(formData, "chapter_id");

  if (!grimoireId || !notebookId || !chapterId) redirect("/grimorios");

  const base =
    `/grimorios/${grimoireId}/cadernos/${notebookId}/capitulos/${chapterId}`;
  const ordem = lerOrdem(formData);

  if (!ordem) redirect(`${base}/ordenar?estado=erro`);

  const { supabase, userId } = await exigirConta();
  const sequencia = await carregarSequencia(supabase, userId, chapterId, true);

  if (!sequencia) redirect(`${base}/ordenar?estado=erro`);

  const { data: salvo, error } = await supabase
    .from("chapters")
    .update({ page_order: montarOrdem(ordem, sequencia) })
    .eq("id", chapterId)
    .eq("notebook_id", notebookId)
    .eq("user_id", userId)
    .select("id")
    .maybeSingle();

  if (error || !salvo) redirect(`${base}/ordenar?estado=erro`);

  revalidatePath(base, "layout");
  redirect(`${base}?ordem=capitulo&estado=ordem-salva#lista-paginas`);
}

export async function salvarOrdemCapitulos(formData: FormData) {
  const grimoireId = lerId(formData, "grimoire_id");
  const notebookId = lerId(formData, "notebook_id");

  if (!grimoireId || !notebookId) redirect("/grimorios");

  const base = `/grimorios/${grimoireId}/cadernos/${notebookId}`;
  const ordem = lerOrdem(formData);

  if (!ordem) redirect(`${base}/ordenar?estado=erro`);

  const { supabase, userId } = await exigirConta();
  const sequencia =
    await carregarSequenciaCapitulos(supabase, userId, notebookId, true);

  if (!sequencia) redirect(`${base}/ordenar?estado=erro`);

  const { data: salvo, error } = await supabase
    .from("notebooks")
    .update({ chapter_order: montarOrdem(ordem, sequencia) })
    .eq("id", notebookId)
    .eq("grimoire_id", grimoireId)
    .eq("user_id", userId)
    .select("id")
    .maybeSingle();

  if (error || !salvo) redirect(`${base}/ordenar?estado=erro`);

  revalidatePath(base, "layout");
  redirect(`${base}?estado=ordem-salva#lista-capitulos`);
}

export async function salvarOrdemCadernos(formData: FormData) {
  const grimoireId = lerId(formData, "grimoire_id");

  if (!grimoireId) redirect("/grimorios");

  const base = `/grimorios/${grimoireId}`;
  const ordem = lerOrdem(formData);

  if (!ordem) redirect(`${base}/ordenar?estado=erro`);

  const { supabase, userId } = await exigirConta();
  const sequencia =
    await carregarSequenciaCadernos(supabase, userId, grimoireId, true);

  if (!sequencia) redirect(`${base}/ordenar?estado=erro`);

  const { data: salvo, error } = await supabase
    .from("grimoires")
    .update({ notebook_order: montarOrdem(ordem, sequencia) })
    .eq("id", grimoireId)
    .eq("user_id", userId)
    .select("id")
    .maybeSingle();

  if (error || !salvo) redirect(`${base}/ordenar?estado=erro`);

  revalidatePath(base, "layout");
  redirect(`${base}?estado=ordem-salva#lista-cadernos`);
}
