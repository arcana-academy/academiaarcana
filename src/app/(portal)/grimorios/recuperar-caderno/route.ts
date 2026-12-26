import type { SupabaseClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { limparDescricao } from "../../../../lib/descricao";
import { BUCKET_IMAGENS } from "../../../../lib/editor/image-storage";
import { LIMITE_ORDEM } from "../../../../lib/ordem-paginas";
import { createClient } from "../../../../lib/supabase/server";
import { carregarSequenciaCapitulos } from "../sequencia-paginas";

const LIMITE_CORPO = 64 * 1024;

/** O mesmo limite da política page_images_insert_own, no banco. */
const LIMITE_IMAGENS_CONTA = 200;

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function responder(status: number, dados?: object): Response {
  return new Response(dados ? JSON.stringify(dados) : null, {
    status,
    headers: {
      "Cache-Control": "no-store",
      ...(dados && { "Content-Type": "application/json" }),
    },
  });
}

const ehId = (valor: unknown): valor is string =>
  typeof valor === "string" && uuidPattern.test(valor);

function lerTexto(valor: unknown, minimo: number, maximo: number) {
  if (typeof valor !== "string") return null;
  const texto = limparDescricao(valor);
  return texto.length >= minimo && texto.length <= maximo ? texto : null;
}

/** Título com um aviso no fim, sem passar do limite do banco. */
function comAviso(titulo: string, aviso: string) {
  const inicio = titulo
    .slice(0, 120 - aviso.length)
    // Não deixa um emoji cortado ao meio.
    .replace(/[\uD800-\uDBFF]$/, "")
    .trim();
  return inicio + aviso;
}

/** Quantas imagens a conta já guardou, ou null quando não foi possível contar. */
async function contarImagens(supabase: SupabaseClient, userId: string) {
  const armazenamento = supabase.storage.from(BUCKET_IMAGENS);
  const { data: pastas, error } = await armazenamento.list(userId, {
    limit: 1000,
  });

  if (error || !pastas) return null;

  let total = 0;

  // Cada pasta tem ao menos uma imagem: são no máximo 200.
  for (let i = 0; i < pastas.length; i += 20) {
    const consultas = await Promise.all(
      pastas
        .slice(i, i + 20)
        .map(({ name }) =>
          armazenamento.list(`${userId}/${name}`, { limit: 1000 })
        )
    );

    for (const { data, error: erro } of consultas) {
      if (erro || !data) return null;
      total += data.length;
    }
  }

  return total;
}

type Item = {
  id: string;
  title: string;
  archived_at: string | null;
  updated_at?: string;
};

/**
 * Cria um capítulo ou uma página na posição pedida. Se o envio anterior foi
 * gravado mas a resposta se perdeu, devolve o que já existe ali.
 */
async function criarItem(
  supabase: SupabaseClient,
  userId: string,
  tabela: "chapters" | "pages",
  paiId: string,
  titulo: string,
  posicao: number,
  arquivado: boolean
): Promise<Item | null> {
  const pai = tabela === "pages" ? "chapter_id" : "notebook_id";
  const colunas =
    "id, title, archived_at" + (tabela === "pages" ? ", updated_at" : "");

  const { data: existente, error: erroLeitura } = await supabase
    .from(tabela)
    .select(colunas)
    .eq(pai, paiId)
    .eq("user_id", userId)
    .order("created_at", { ascending: true })
    .order("id", { ascending: true })
    .range(posicao, posicao)
    .maybeSingle<Item>();

  if (erroLeitura || (existente && existente.title !== titulo)) return null;

  let item = existente;

  if (!item) {
    const { data } = await supabase
      .from(tabela)
      .insert({ user_id: userId, [pai]: paiId, title: titulo })
      .select(colunas)
      .maybeSingle<Item>();
    item = data;
  }

  if (item && arquivado && !item.archived_at) {
    const { data } = await supabase
      .from(tabela)
      .update({ archived_at: new Date().toISOString() })
      .eq("id", item.id)
      .eq("user_id", userId)
      .select(colunas)
      .maybeSingle<Item>();
    item = data;
  }

  return item;
}

// PUT exige autorização prévia do navegador em chamadas de outros
// sites, e esta rota não concede nenhuma.
/** Uma etapa da recuperação de um caderno. Só cria: nada existente muda. */
export async function PUT(request: Request) {
  const tamanho = Number(request.headers.get("content-length"));

  if (!tamanho || tamanho > LIMITE_CORPO) return responder(413);

  let dados: Record<string, unknown>;

  try {
    const corpo: unknown = await request.json();
    if (corpo === null || typeof corpo !== "object") return responder(400);
    dados = corpo as Record<string, unknown>;
  } catch {
    return responder(400);
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return responder(401);

  const { etapa, posicao, arquivado } = dados;

  if (etapa === "caderno") {
    const titulo = lerTexto(dados.titulo, 2, 120);
    const descricao = lerTexto(dados.descricao, 0, 2000);
    const { grimorioId, imagens } = dados;

    if (
      !ehId(grimorioId) ||
      titulo === null ||
      descricao === null ||
      typeof imagens !== "number" ||
      !Number.isSafeInteger(imagens) ||
      imagens < 0
    ) {
      return responder(400);
    }

    const { data: grimorio, error } = await supabase
      .from("grimoires")
      .select("id")
      .eq("id", grimorioId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) return responder(502);
    if (!grimorio) return responder(404);

    // Imagem guardada não pode ser apagada: melhor recusar antes de começar.
    if (imagens > 0) {
      const guardadas = await contarImagens(supabase, user.id);

      if (guardadas === null) return responder(502);

      if (guardadas + imagens > LIMITE_IMAGENS_CONTA) {
        return responder(409, {
          livres: Math.max(0, LIMITE_IMAGENS_CONTA - guardadas),
        });
      }
    }

    const { data: caderno } = await supabase
      .from("notebooks")
      .insert({
        user_id: user.id,
        grimoire_id: grimorioId,
        title: comAviso(titulo, " (recuperação incompleta)"),
        description: descricao,
      })
      .select("id")
      .maybeSingle();

    return caderno ? responder(200, { id: caderno.id }) : responder(502);
  }

  if (etapa === "capitulo" || etapa === "pagina") {
    const pagina = etapa === "pagina";
    const paiId = pagina ? dados.capituloId : dados.cadernoId;
    const titulo = pagina
      ? lerTexto(dados.titulo, 1, 160)
      : lerTexto(dados.titulo, 2, 120);

    if (
      !ehId(paiId) ||
      titulo === null ||
      typeof posicao !== "number" ||
      !Number.isSafeInteger(posicao) ||
      posicao < 0 ||
      typeof arquivado !== "boolean"
    ) {
      return responder(400);
    }

    const item = await criarItem(
      supabase,
      user.id,
      pagina ? "pages" : "chapters",
      paiId,
      titulo,
      posicao,
      arquivado
    );

    return item
      ? responder(200, { id: item.id, versao: item.updated_at })
      : responder(502);
  }

  if (etapa === "concluir") {
    const { cadernoId, ordem } = dados;
    const titulo = lerTexto(dados.titulo, 2, 120);

    if (
      !ehId(cadernoId) ||
      titulo === null ||
      !Array.isArray(ordem) ||
      ordem.length > LIMITE_ORDEM ||
      !ordem.every(ehId)
    ) {
      return responder(400);
    }

    const capitulos = await carregarSequenciaCapitulos(
      supabase,
      user.id,
      cadernoId,
      true
    );

    if (
      !capitulos ||
      capitulos.length !== ordem.length ||
      !capitulos.every(({ id }) => ordem.includes(id))
    ) {
      return responder(502);
    }

    const { data: caderno, error } = await supabase
      .from("notebooks")
      .update({
        title: comAviso(titulo, " (recuperado)"),
        chapter_order: ordem,
      })
      .eq("id", cadernoId)
      .eq("user_id", user.id)
      .select("id")
      .maybeSingle();

    if (error || !caderno) return responder(502);

    revalidatePath("/", "layout");
    return responder(200, { id: caderno.id });
  }

  return responder(400);
}
