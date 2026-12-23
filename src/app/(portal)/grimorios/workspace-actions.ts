"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "../../../lib/supabase/server";
import { limparDescricao } from "../../../lib/descricao";
import { validarConteudoSalvamento } from "../../../lib/editor/save-validation";
import { verificarPersistenciaImagens } from "../../../lib/editor/image-persistence-guard";
import { listarImagensConteudo } from "../../../lib/editor/image-storage";
import { listarImagensArmazenadas } from "../../../lib/editor/image-storage-server";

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
  try {
    const grimoireId = formData.get("grimoire_id");
    const notebookId = formData.get("notebook_id");
    const chapterId = formData.get("chapter_id");
    const pageId = formData.get("page_id");
    const titleValue = formData.get("title");
    const contentValue = formData.get("content");
    const versaoEsperada = formData.get("expected_updated_at");

    if (
      typeof grimoireId !== "string" ||
      typeof notebookId !== "string" ||
      typeof chapterId !== "string" ||
      typeof pageId !== "string" ||
      ![grimoireId, notebookId, chapterId, pageId].every(
        (id) => uuidPattern.test(id)
      )
    ) {
      return { ok: false, estado: "invalido" } as const;
    }

    if (
      typeof titleValue !== "string" ||
      typeof contentValue !== "string" ||
      typeof versaoEsperada !== "string" ||
      versaoEsperada.length > 64 ||
      !Number.isFinite(Date.parse(versaoEsperada)) ||
      titleValue.trim().length < 1 ||
      titleValue.trim().length > 160 ||
      contentValue.length > 1000000
    ) {
      return { ok: false, estado: "invalido" } as const;
    }

    const supabase = await createClient();

    const { data: { user } } =
      await supabase.auth.getUser();

    if (!user) {
      return { ok: false, estado: "sessao" } as const;
    }

    const { data: notebook, error: erroCaderno } =
      await supabase
        .from("notebooks")
        .select("id")
        .eq("id", notebookId)
        .eq("grimoire_id", grimoireId)
        .eq("user_id", user.id)
        .maybeSingle();

    if (erroCaderno || !notebook) {
      return { ok: false, estado: "erro" } as const;
    }

    const { data: chapter, error: erroCapitulo } =
      await supabase
        .from("chapters")
        .select("id")
        .eq("id", chapterId)
        .eq("notebook_id", notebookId)
        .eq("user_id", user.id)
        .maybeSingle();

    if (erroCapitulo || !chapter) {
      return { ok: false, estado: "erro" } as const;
    }

    const validacaoConteudo =
      validarConteudoSalvamento(contentValue);

    if (validacaoConteudo.valido === false) {
      return { ok: false, estado: "invalido" } as const;
    }

    // AA-ET17.12D.3C.2 e AA-ET17.12D.7A.4.8
    // Impede referencias sem arquivo guardado nesta pagina.
    let armazenadas: ReadonlySet<string> = new Set();

    if (listarImagensConteudo(contentValue).length > 0) {
      const consulta = await listarImagensArmazenadas(
        supabase,
        user.id,
        pageId.toLowerCase()
      );

      if (!consulta) {
        return { ok: false, estado: "erro" } as const;
      }

      armazenadas = consulta;
    }

    const persistenciaImagens =
      verificarPersistenciaImagens(contentValue, armazenadas);

    if (persistenciaImagens.permitido === false) {
      return {
        ok: false,
        estado: persistenciaImagens.motivo === "imagens-pendentes"
          ? "imagens-pendentes"
          : "invalido",
      } as const;
    }

    const { data: paginaAtual, error: erroLeitura } =
      await supabase
        .from("pages")
        .select("id, title, content, updated_at")
        .eq("id", pageId)
        .eq("chapter_id", chapterId)
        .eq("user_id", user.id)
        .maybeSingle();

    if (erroLeitura || !paginaAtual) {
      return { ok: false, estado: "erro" } as const;
    }

    if (paginaAtual.updated_at !== versaoEsperada) {
      // Repeticao de um salvamento ja concluido cuja resposta
      // nao chegou ao navegador: nao ha conflito a informar.
      if (
        paginaAtual.title === titleValue.trim() &&
        paginaAtual.content === contentValue
      ) {
        return {
          ok: true,
          estado: "salvo",
          titulo: paginaAtual.title as string,
          versao: paginaAtual.updated_at as string,
        } as const;
      }

      return { ok: false, estado: "conflito" } as const;
    }

    const validacaoAnterior =
      validarConteudoSalvamento(paginaAtual.content);

    if (validacaoAnterior.valido === false) {
      return { ok: false, estado: "protegido" } as const;
    }

    if (
      validacaoAnterior.formato === "v2" &&
      validacaoConteudo.formato !== "v2"
    ) {
      return { ok: false, estado: "protegido" } as const;
    }

    const novaVersao = new Date(
      Math.max(
        Date.now(),
        Date.parse(paginaAtual.updated_at) + 1
      )
    ).toISOString();

    const { data: updated, error } = await supabase
      .from("pages")
      .update({
        title: titleValue.trim(),
        content: contentValue,
        updated_at: novaVersao,
      })
      .eq("id", pageId)
      .eq("chapter_id", chapterId)
      .eq("user_id", user.id)
      .eq("updated_at", versaoEsperada)
      .select("id, title, updated_at")
      .maybeSingle();

    if (error) {
      return { ok: false, estado: "erro" } as const;
    }

    if (!updated) {
      return { ok: false, estado: "conflito" } as const;
    }

    return {
      ok: true,
      estado: "salvo",
      titulo: updated.title as string,
      versao: updated.updated_at as string,
    } as const;
  } catch {
    return { ok: false, estado: "erro" } as const;
  }
}

export async function editarCaderno(formData: FormData) {
  const grimoireId = formData.get("grimoire_id");
  const notebookId = formData.get("notebook_id");
  const titleValue = formData.get("title");
  const descriptionValue = formData.get("description");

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
    typeof descriptionValue !== "string"
  ) {
    redirect(`${base}?estado=caderno-invalido#editar-caderno`);
  }

  const title = titleValue.trim();
  const description = limparDescricao(descriptionValue);

  if (
    title.length < 2 ||
    title.length > 120 ||
    description.length > 2000
  ) {
    redirect(`${base}?estado=caderno-invalido#editar-caderno`);
  }

  const supabase = await createClient();
  const { data: { user }, error: authError } =
    await supabase.auth.getUser();

  if (authError || !user) redirect("/login");

  const { data: updated, error } = await supabase
    .from("notebooks")
    .update({ title, description })
    .eq("id", notebookId)
    .eq("grimoire_id", grimoireId)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error || !updated) {
    redirect(`${base}?estado=caderno-erro#editar-caderno`);
  }

  revalidatePath(`/grimorios/${grimoireId}`);
  revalidatePath(base);

  redirect(`${base}?estado=caderno-editado#editar-caderno`);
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
