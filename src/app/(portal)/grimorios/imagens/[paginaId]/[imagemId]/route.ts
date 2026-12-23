import { createClient } from "../../../../../../lib/supabase/server";
import {
  identificadorImagemPermitido,
  LIMITES_IMAGEM,
} from "../../../../../../lib/editor/image-security";
import {
  BUCKET_IMAGENS,
  caminhoImagem,
} from "../../../../../../lib/editor/image-storage";
import { verificarIntegridadeImagem } from "../../../../../../lib/editor/image-integrity";

type Contexto = {
  params: Promise<{ paginaId: string; imagemId: string }>;
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function responder(status: number): Response {
  return new Response(null, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

async function lerCorpo(request: Request): Promise<Uint8Array | null> {
  if (!request.body) return null;

  const partes: Uint8Array[] = [];
  let total = 0;
  const leitor = request.body.getReader();

  while (true) {
    const { done, value } = await leitor.read();
    if (done) break;

    total += value.byteLength;

    if (total > LIMITES_IMAGEM.bytes) {
      await leitor.cancel();
      return null;
    }

    partes.push(value);
  }

  const dados = new Uint8Array(total);
  let posicao = 0;

  for (const parte of partes) {
    dados.set(parte, posicao);
    posicao += parte.byteLength;
  }

  return dados;
}

function iguais(a: Uint8Array, b: Uint8Array): boolean {
  return a.length === b.length && a.every((byte, i) => byte === b[i]);
}

export async function PUT(request: Request, { params }: Contexto) {
  const { paginaId, imagemId } = await params;

  if (
    !uuidPattern.test(paginaId) ||
    !identificadorImagemPermitido(imagemId)
  ) {
    return responder(404);
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return responder(401);

  const { data: pagina, error: erroPagina } = await supabase
    .from("pages")
    .select("id")
    .eq("id", paginaId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (erroPagina) return responder(502);
  if (!pagina) return responder(404);

  const dados = await lerCorpo(request);

  if (!dados) return responder(413);

  let formato: string;

  try {
    formato = verificarIntegridadeImagem(
      dados,
      request.headers.get("content-type") ?? ""
    ).formato;
  } catch {
    return responder(422);
  }

  const caminho = caminhoImagem(user.id, paginaId, imagemId);
  const armazenamento = supabase.storage.from(BUCKET_IMAGENS);

  const { error } = await armazenamento.upload(caminho, dados, {
    contentType: formato,
    upsert: false,
  });

  if (!error) return responder(204);

  // Um envio anterior pode ter sido concluído sem que a resposta
  // chegasse ao navegador. Só confirmar se o arquivo for idêntico.
  const { data: existente } = await armazenamento.download(caminho);

  if (existente) {
    const guardados = new Uint8Array(await existente.arrayBuffer());
    return responder(iguais(guardados, dados) ? 204 : 409);
  }

  const status = Number(
    (error as { statusCode?: string | number }).statusCode
  );

  return responder(status === 403 ? 403 : 502);
}

export async function GET(request: Request, { params }: Contexto) {
  const { paginaId, imagemId } = await params;

  if (
    !uuidPattern.test(paginaId) ||
    !identificadorImagemPermitido(imagemId)
  ) {
    return responder(404);
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return responder(401);

  const { data: arquivo, error } = await supabase.storage
    .from(BUCKET_IMAGENS)
    .download(caminhoImagem(user.id, paginaId, imagemId));

  if (error || !arquivo) return responder(404);

  const dados = new Uint8Array(await arquivo.arrayBuffer());
  let formato: string;

  try {
    formato = verificarIntegridadeImagem(dados, arquivo.type).formato;
  } catch {
    return responder(404);
  }

  return new Response(dados, {
    headers: {
      "Content-Type": formato,
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "X-Content-Type-Options": "nosniff",
      // Conteúdo particular: não deixar cópia no navegador
      // de um computador compartilhado.
      "Cache-Control": "private, no-store",
    },
  });
}
