import type { IndiceCaderno } from "../../../../../lib/editor/caderno-backup";
import { createClient } from "../../../../../lib/supabase/server";
import {
  carregarSequencia,
  carregarSequenciaCapitulos,
} from "../../sequencia-paginas";

type Contexto = { params: Promise<{ cadernoId: string }> };

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const CAPITULOS_POR_VEZ = 10;

// Conteúdo particular: nada fica guardado no navegador.
const semCache = { "Cache-Control": "private, no-store" };

function falhar(status: number): Response {
  return new Response(null, { status, headers: semCache });
}

/** Índice do caderno ou, com ?pagina=, o conteúdo de uma página dele. */
export async function GET(request: Request, { params }: Contexto) {
  const { cadernoId } = await params;
  const paginaId = new URL(request.url).searchParams.get("pagina");

  if (
    !uuidPattern.test(cadernoId) ||
    (paginaId !== null && !uuidPattern.test(paginaId))
  ) {
    return falhar(404);
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return falhar(401);

  if (paginaId) {
    const { data: pagina, error } = await supabase
      .from("pages")
      .select("title, content, updated_at, capitulo:chapters!inner(notebook_id)")
      .eq("id", paginaId)
      .eq("user_id", user.id)
      .eq("capitulo.notebook_id", cadernoId)
      .maybeSingle();

    if (error) return falhar(502);
    if (!pagina) return falhar(404);

    return Response.json(
      {
        titulo: pagina.title,
        conteudo: pagina.content,
        versao: pagina.updated_at,
      },
      { headers: semCache }
    );
  }

  const { data: caderno, error } = await supabase
    .from("notebooks")
    .select("id, title, description")
    .eq("id", cadernoId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) return falhar(502);
  if (!caderno) return falhar(404);

  const capitulos = await carregarSequenciaCapitulos(
    supabase,
    user.id,
    cadernoId,
    true
  );

  if (!capitulos) return falhar(502);

  const completos: IndiceCaderno["capitulos"][number][] = [];

  for (let i = 0; i < capitulos.length; i += CAPITULOS_POR_VEZ) {
    const grupo = capitulos.slice(i, i + CAPITULOS_POR_VEZ);
    const paginas = await Promise.all(
      grupo.map(({ id }) => carregarSequencia(supabase, user.id, id, true))
    );

    for (const [j, capitulo] of grupo.entries()) {
      const doCapitulo = paginas[j];

      if (!doCapitulo) return falhar(502);

      completos.push({
        id: capitulo.id,
        titulo: capitulo.title,
        arquivado: Boolean(capitulo.archived_at),
        paginas: doCapitulo.map((pagina) => ({
          id: pagina.id,
          titulo: pagina.title,
          arquivada: Boolean(pagina.archived_at),
        })),
      });
    }
  }

  const indice: IndiceCaderno = {
    id: caderno.id,
    titulo: caderno.title,
    descricao: caderno.description,
    capitulos: completos,
  };

  return Response.json(indice, { headers: semCache });
}
