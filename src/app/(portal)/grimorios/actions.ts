"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "../../../lib/supabase/server";
import { limparDescricao } from "../../../lib/descricao";

export async function criarGrimorio(formData: FormData) {
  const titleValue = formData.get("title");
  const descriptionValue = formData.get("description");

  if (
    typeof titleValue !== "string" ||
    typeof descriptionValue !== "string"
  ) {
    redirect("/grimorios/novo?estado=invalido");
  }

  const title = titleValue.trim();
  const description = limparDescricao(descriptionValue);

  if (
    title.length < 2 ||
    title.length > 120 ||
    description.length > 2000
  ) {
    redirect("/grimorios/novo?estado=invalido");
  }

  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const { error } = await supabase
    .from("grimoires")
    .insert({
      user_id: user.id,
      title,
      description,
    });

  if (error) {
    redirect("/grimorios/novo?estado=erro");
  }

  revalidatePath("/grimorios");

  redirect("/grimorios?estado=criado");
}

export async function criarCaderno(formData: FormData) {
  const grimoireId = formData.get("grimoire_id");
  const titleValue = formData.get("title");
  const descriptionValue = formData.get("description");

  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (
    typeof grimoireId !== "string" ||
    !uuidPattern.test(grimoireId)
  ) {
    redirect("/grimorios");
  }

  const novoUrl = `/grimorios/${grimoireId}/cadernos/novo`;

  if (
    typeof titleValue !== "string" ||
    typeof descriptionValue !== "string"
  ) {
    redirect(`${novoUrl}?estado=invalido`);
  }

  const title = titleValue.trim();
  const description = limparDescricao(descriptionValue);

  if (
    title.length < 2 ||
    title.length > 120 ||
    description.length > 2000
  ) {
    redirect(`${novoUrl}?estado=invalido`);
  }

  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const { data: grimorio, error: grimorioError } =
    await supabase
      .from("grimoires")
      .select("id")
      .eq("id", grimoireId)
      .eq("user_id", user.id)
      .maybeSingle();

  if (grimorioError || !grimorio) {
    redirect("/grimorios");
  }

  const { error } = await supabase
    .from("notebooks")
    .insert({
      user_id: user.id,
      grimoire_id: grimoireId,
      title,
      description,
    });

  if (error) {
    redirect(`${novoUrl}?estado=erro`);
  }

  revalidatePath(`/grimorios/${grimoireId}`);

  redirect(`/grimorios/${grimoireId}?estado=caderno-criado`);
}

export async function editarGrimorio(formData: FormData) {
  const grimoireId = formData.get("grimoire_id");
  const titleValue = formData.get("title");
  const descriptionValue = formData.get("description");

  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (
    typeof grimoireId !== "string" ||
    !uuidPattern.test(grimoireId)
  ) {
    redirect("/grimorios");
  }

  const base = `/grimorios/${grimoireId}`;

  if (
    typeof titleValue !== "string" ||
    typeof descriptionValue !== "string"
  ) {
    redirect(`${base}?estado=grimorio-invalido#editar-grimorio`);
  }

  const title = titleValue.trim();
  const description = limparDescricao(descriptionValue);

  if (
    title.length < 2 ||
    title.length > 120 ||
    description.length > 2000
  ) {
    redirect(`${base}?estado=grimorio-invalido#editar-grimorio`);
  }

  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const { data: updated, error } = await supabase
    .from("grimoires")
    .update({ title, description })
    .eq("id", grimoireId)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error || !updated) {
    redirect(`${base}?estado=grimorio-erro#editar-grimorio`);
  }

  revalidatePath("/grimorios");
  revalidatePath(base);

  redirect(`${base}?estado=grimorio-editado#editar-grimorio`);
}
