"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "../../../lib/supabase/server";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function criarCapitulo(formData: FormData) {
  const grimoireId = formData.get("grimoire_id");
  const notebookId = formData.get("notebook_id");
  const titleValue = formData.get("title");

  if (
    typeof grimoireId !== "string" ||
    typeof notebookId !== "string" ||
    !uuidPattern.test(grimoireId) ||
    !uuidPattern.test(notebookId)
  ) {
    redirect("/grimorios");
  }

  const base = `/grimorios/${grimoireId}/cadernos/${notebookId}`;

  if (typeof titleValue !== "string") {
    redirect(`${base}?estado=invalido`);
  }

  const title = titleValue.trim();

  if (title.length < 2 || title.length > 120) {
    redirect(`${base}?estado=invalido`);
  }

  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const { data: notebook, error: notebookError } =
    await supabase
      .from("notebooks")
      .select("id")
      .eq("id", notebookId)
      .eq("grimoire_id", grimoireId)
      .eq("user_id", user.id)
      .maybeSingle();

  if (notebookError || !notebook) {
    redirect("/grimorios");
  }

  const { error } = await supabase
    .from("chapters")
    .insert({
      user_id: user.id,
      notebook_id: notebookId,
      title,
    });

  if (error) {
    redirect(`${base}?estado=erro`);
  }

  revalidatePath(base);
  redirect(`${base}?estado=capitulo-criado`);
}

export async function criarPagina(formData: FormData) {
  const grimoireId = formData.get("grimoire_id");
  const notebookId = formData.get("notebook_id");
  const chapterId = formData.get("chapter_id");
  const titleValue = formData.get("title");

  if (
    typeof grimoireId !== "string" ||
    typeof notebookId !== "string" ||
    typeof chapterId !== "string" ||
    ![grimoireId, notebookId, chapterId].every(
      (id) => uuidPattern.test(id)
    )
  ) {
    redirect("/grimorios");
  }

  const base =
    `/grimorios/${grimoireId}/cadernos/${notebookId}/capitulos/${chapterId}`;

  if (
    typeof titleValue !== "string" ||
    titleValue.trim().length < 1 ||
    titleValue.trim().length > 160
  ) {
    redirect(`${base}?estado=invalido`);
  }

  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: notebook } = await supabase
    .from("notebooks")
    .select("id")
    .eq("id", notebookId)
    .eq("grimoire_id", grimoireId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!notebook) redirect("/grimorios");

  const { data: chapter } = await supabase
    .from("chapters")
    .select("id")
    .eq("id", chapterId)
    .eq("notebook_id", notebookId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!chapter) redirect("/grimorios");

  const { data: page, error } = await supabase
    .from("pages")
    .insert({
      user_id: user.id,
      chapter_id: chapterId,
      title: titleValue.trim(),
      content: "",
    })
    .select("id")
    .single();

  if (error || !page) {
    redirect(`${base}?estado=erro`);
  }

  revalidatePath(base);
  redirect(`${base}/paginas/${page.id}`);
}

export async function salvarPagina(formData: FormData) {
  const grimoireId = formData.get("grimoire_id");
  const notebookId = formData.get("notebook_id");
  const chapterId = formData.get("chapter_id");
  const pageId = formData.get("page_id");
  const titleValue = formData.get("title");
  const contentValue = formData.get("content");

  if (
    typeof grimoireId !== "string" ||
    typeof notebookId !== "string" ||
    typeof chapterId !== "string" ||
    typeof pageId !== "string" ||
    ![grimoireId, notebookId, chapterId, pageId].every(
      (id) => uuidPattern.test(id)
    )
  ) {
    redirect("/grimorios");
  }

  const base =
    `/grimorios/${grimoireId}/cadernos/${notebookId}/capitulos/${chapterId}`;

  const pageUrl = `${base}/paginas/${pageId}`;

  if (
    typeof titleValue !== "string" ||
    typeof contentValue !== "string" ||
    titleValue.trim().length < 1 ||
    titleValue.trim().length > 160 ||
    contentValue.length > 1000000
  ) {
    redirect(`${pageUrl}?estado=invalido`);
  }

  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: notebook } = await supabase
    .from("notebooks")
    .select("id")
    .eq("id", notebookId)
    .eq("grimoire_id", grimoireId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!notebook) redirect("/grimorios");

  const { data: chapter } = await supabase
    .from("chapters")
    .select("id")
    .eq("id", chapterId)
    .eq("notebook_id", notebookId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!chapter) redirect("/grimorios");

  const { data: updated, error } = await supabase
    .from("pages")
    .update({
      title: titleValue.trim(),
      content: contentValue,
      updated_at: new Date().toISOString(),
    })
    .eq("id", pageId)
    .eq("chapter_id", chapterId)
    .eq("user_id", user.id)
    .select("id")
    .single();

  if (error || !updated) {
    redirect(`${pageUrl}?estado=erro`);
  }

  revalidatePath(base);
  revalidatePath(pageUrl);

  redirect(`${pageUrl}?estado=salvo`);
}

export async function renomearCaderno(formData: FormData) {
  const grimoireId = formData.get("grimoire_id");
  const notebookId = formData.get("notebook_id");
  const titleValue = formData.get("title");

  if (
    typeof grimoireId !== "string" ||
    typeof notebookId !== "string" ||
    !uuidPattern.test(grimoireId) ||
    !uuidPattern.test(notebookId)
  ) {
    redirect("/grimorios");
  }

  const base = `/grimorios/${grimoireId}/cadernos/${notebookId}`;

  if (
    typeof titleValue !== "string" ||
    titleValue.trim().length < 2 ||
    titleValue.trim().length > 120
  ) {
    redirect(`${base}?estado=caderno-invalido`);
  }

  const supabase = await createClient();
  const { data: { user }, error: authError } =
    await supabase.auth.getUser();

  if (authError || !user) redirect("/login");

  const { data: updated, error } = await supabase
    .from("notebooks")
    .update({ title: titleValue.trim() })
    .eq("id", notebookId)
    .eq("grimoire_id", grimoireId)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error || !updated) {
    redirect(`${base}?estado=caderno-erro`);
  }

  revalidatePath(`/grimorios/${grimoireId}`);
  revalidatePath(base);

  redirect(`${base}?estado=caderno-renomeado`);
}

export async function renomearCapitulo(formData: FormData) {
  const grimoireId = formData.get("grimoire_id");
  const notebookId = formData.get("notebook_id");
  const chapterId = formData.get("chapter_id");
  const titleValue = formData.get("title");

  if (
    typeof grimoireId !== "string" ||
    typeof notebookId !== "string" ||
    typeof chapterId !== "string" ||
    ![grimoireId, notebookId, chapterId].every(
      (id) => uuidPattern.test(id)
    )
  ) {
    redirect("/grimorios");
  }

  const base =
    `/grimorios/${grimoireId}/cadernos/${notebookId}/capitulos/${chapterId}`;

  if (
    typeof titleValue !== "string" ||
    titleValue.trim().length < 2 ||
    titleValue.trim().length > 120
  ) {
    redirect(`${base}?estado=capitulo-invalido`);
  }

  const supabase = await createClient();
  const { data: { user }, error: authError } =
    await supabase.auth.getUser();

  if (authError || !user) redirect("/login");

  const { data: notebook, error: notebookError } =
    await supabase
      .from("notebooks")
      .select("id")
      .eq("id", notebookId)
      .eq("grimoire_id", grimoireId)
      .eq("user_id", user.id)
      .maybeSingle();

  if (notebookError || !notebook) {
    redirect("/grimorios");
  }

  const { data: updated, error } = await supabase
    .from("chapters")
    .update({ title: titleValue.trim() })
    .eq("id", chapterId)
    .eq("notebook_id", notebookId)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error || !updated) {
    redirect(`${base}?estado=capitulo-erro`);
  }

  revalidatePath(`/grimorios/${grimoireId}/cadernos/${notebookId}`);
  revalidatePath(base);

  redirect(`${base}?estado=capitulo-renomeado`);
}
