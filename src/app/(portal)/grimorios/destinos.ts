import type { createClient } from "../../../lib/supabase/server";
import { rotularItens } from "../../../lib/rotulos";
import type { GrupoDestino } from "./mover-form";

type Cliente = Awaited<ReturnType<typeof createClient>>;

async function carregarCadernos(supabase: Cliente, userId: string) {
  const [grimorios, cadernos] = await Promise.all([
    supabase
      .from("grimoires")
      .select("id, title, created_at")
      .eq("user_id", userId)
      .is("archived_at", null)
      .order("title")
      .order("id"),
    supabase
      .from("notebooks")
      .select("id, title, created_at, grimoire_id")
      .eq("user_id", userId)
      .is("archived_at", null)
      .order("title")
      .order("id"),
  ]);

  if (grimorios.error || cadernos.error) return null;

  return { grimorios: grimorios.data, cadernos: cadernos.data };
}

/** Cadernos não arquivados da conta, por grimório, sem o caderno atual. */
export async function listarCadernosDestino(
  supabase: Cliente,
  userId: string,
  cadernoAtual: string
): Promise<GrupoDestino[] | null> {
  const dados = await carregarCadernos(supabase, userId);
  if (!dados) return null;

  const nomesGrimorios = rotularItens(dados.grimorios);

  return dados.grimorios
    .map((grimorio) => {
      const doGrimorio = dados.cadernos.filter(
        (caderno) => caderno.grimoire_id === grimorio.id
      );
      const nomes = rotularItens(doGrimorio);

      return {
        id: grimorio.id as string,
        rotulo: nomesGrimorios.get(grimorio.id) ?? grimorio.title,
        opcoes: doGrimorio
          .filter((caderno) => caderno.id !== cadernoAtual)
          .map((caderno) => ({
            id: caderno.id as string,
            rotulo: nomes.get(caderno.id) ?? caderno.title,
          })),
      };
    })
    .filter((grupo) => grupo.opcoes.length > 0);
}

/** Capítulos não arquivados da conta, por caderno, sem o capítulo atual. */
export async function listarCapitulosDestino(
  supabase: Cliente,
  userId: string,
  capituloAtual: string
): Promise<GrupoDestino[] | null> {
  const [dados, capitulos] = await Promise.all([
    carregarCadernos(supabase, userId),
    supabase
      .from("chapters")
      .select("id, title, created_at, notebook_id")
      .eq("user_id", userId)
      .is("archived_at", null)
      .order("title")
      .order("id"),
  ]);

  if (!dados || capitulos.error) return null;

  const nomesGrimorios = rotularItens(dados.grimorios);

  return dados.grimorios.flatMap((grimorio) => {
    const doGrimorio = dados.cadernos.filter(
      (caderno) => caderno.grimoire_id === grimorio.id
    );
    const nomesCadernos = rotularItens(doGrimorio);

    return doGrimorio
      .map((caderno) => {
        const doCaderno = capitulos.data.filter(
          (capitulo) => capitulo.notebook_id === caderno.id
        );
        const nomes = rotularItens(doCaderno);

        return {
          id: caderno.id as string,
          rotulo:
            `${nomesGrimorios.get(grimorio.id)} › ${nomesCadernos.get(caderno.id)}`,
          opcoes: doCaderno
            .filter((capitulo) => capitulo.id !== capituloAtual)
            .map((capitulo) => ({
              id: capitulo.id as string,
              rotulo: nomes.get(capitulo.id) ?? capitulo.title,
            })),
        };
      })
      .filter((grupo) => grupo.opcoes.length > 0);
  });
}
