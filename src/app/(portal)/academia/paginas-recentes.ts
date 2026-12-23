import type { createClient } from "../../../lib/supabase/server";

type Cliente = Awaited<ReturnType<typeof createClient>>;

export type PaginaRecente = {
  id: string;
  titulo: string;
  local: string;
  href: string;
};

const LIMITE = 6;

/** Últimas páginas alteradas da conta; null quando a consulta falha. */
export async function listarPaginasRecentes(
  supabase: Cliente,
  userId: string
): Promise<PaginaRecente[] | null> {
  const paginas = await supabase
    .from("pages")
    .select("id, title, chapter_id")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(LIMITE);

  if (paginas.error) return null;
  if (!paginas.data.length) return [];

  const capitulos = await supabase
    .from("chapters")
    .select("id, title, notebook_id")
    .eq("user_id", userId)
    .in("id", [...new Set(paginas.data.map((p) => p.chapter_id))]);

  if (capitulos.error) return null;

  const cadernos = await supabase
    .from("notebooks")
    .select("id, title, grimoire_id")
    .eq("user_id", userId)
    .in("id", [...new Set(capitulos.data.map((c) => c.notebook_id))]);

  if (cadernos.error) return null;

  return paginas.data.flatMap((pagina) => {
    const capitulo = capitulos.data.find((c) => c.id === pagina.chapter_id);
    const caderno = cadernos.data.find((c) => c.id === capitulo?.notebook_id);

    // Movida ou removida entre as consultas.
    if (!capitulo || !caderno) return [];

    return [
      {
        id: pagina.id as string,
        titulo: pagina.title as string,
        local: `${caderno.title} › ${capitulo.title}`,
        href:
          `/grimorios/${caderno.grimoire_id}/cadernos/${caderno.id}` +
          `/capitulos/${capitulo.id}/paginas/${pagina.id}`,
      },
    ];
  });
}
