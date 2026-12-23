import type { createClient } from "../../../lib/supabase/server";

type Cliente = Awaited<ReturnType<typeof createClient>>;

export type LocalPagina = {
  local: string;
  href: string;
};

/** Caderno, capítulo e endereço de cada página; null quando a consulta falha. */
export async function localizarPaginas(
  supabase: Cliente,
  userId: string,
  paginas: { id: string; chapter_id: string }[]
): Promise<Map<string, LocalPagina> | null> {
  const locais = new Map<string, LocalPagina>();
  if (!paginas.length) return locais;

  const capitulos = await supabase
    .from("chapters")
    .select("id, title, notebook_id")
    .eq("user_id", userId)
    .in("id", [...new Set(paginas.map((p) => p.chapter_id))]);

  if (capitulos.error) return null;

  const cadernos = await supabase
    .from("notebooks")
    .select("id, title, grimoire_id")
    .eq("user_id", userId)
    .in("id", [...new Set(capitulos.data.map((c) => c.notebook_id))]);

  if (cadernos.error) return null;

  const capitulosPorId = new Map(capitulos.data.map((c) => [c.id, c]));
  const cadernosPorId = new Map(cadernos.data.map((c) => [c.id, c]));

  for (const pagina of paginas) {
    const capitulo = capitulosPorId.get(pagina.chapter_id);
    const caderno = cadernosPorId.get(capitulo?.notebook_id);

    // Movida ou removida entre as consultas.
    if (!capitulo || !caderno) continue;

    locais.set(pagina.id, {
      local: `${caderno.title} › ${capitulo.title}`,
      href:
        `/grimorios/${caderno.grimoire_id}/cadernos/${caderno.id}` +
        `/capitulos/${capitulo.id}/paginas/${pagina.id}`,
    });
  }

  return locais;
}
