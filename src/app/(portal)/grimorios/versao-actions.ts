"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "../../../lib/supabase/server";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Volta a página para uma versão guardada. O texto atual vai para o histórico. */
export async function recuperarVersao(formData: FormData) {
  const ids = [
    "grimoire_id",
    "notebook_id",
    "chapter_id",
    "page_id",
    "version_id",
  ].map((nome) => formData.get(nome));
  const esperada = formData.get("expected_updated_at");

  if (!ids.every((id) => typeof id === "string" && uuidPattern.test(id))) {
    redirect("/grimorios");
  }

  const [grimoireId, notebookId, chapterId, pageId, versionId] =
    ids as string[];
  const pagina =
    `/grimorios/${grimoireId}/cadernos/${notebookId}` +
    `/capitulos/${chapterId}/paginas/${pageId}`;
  const versao = `${pagina}/versoes?versao=${versionId}`;

  if (
    typeof esperada !== "string" ||
    esperada.length > 64 ||
    !Number.isFinite(Date.parse(esperada))
  ) {
    redirect(`${versao}&estado=erro`);
  }

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) redirect("/login");

  const { data: guardada } = await supabase
    .from("page_versions")
    .select("title, content")
    .eq("id", versionId)
    .eq("page_id", pageId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!guardada) redirect(`${pagina}/versoes?estado=erro`);

  const { data: salva, error } = await supabase
    .from("pages")
    .update({ title: guardada.title, content: guardada.content })
    .eq("id", pageId)
    .eq("chapter_id", chapterId)
    .eq("user_id", user.id)
    .eq("updated_at", esperada)
    .select("id")
    .maybeSingle();

  if (error) redirect(`${versao}&estado=erro`);

  // A página mudou depois que esta tela foi aberta.
  if (!salva) redirect(`${versao}&estado=conflito`);

  revalidatePath(pagina, "layout");
  redirect(`${pagina}?estado=versao-recuperada`);
}
