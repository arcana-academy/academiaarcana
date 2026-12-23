import { salvarPagina } from "../workspace-actions";

const LIMITE_CORPO = 8 * 1024 * 1024;

// PUT exige autorizacao previa do navegador em chamadas de outros
// sites, e esta rota nao concede nenhuma.
export async function PUT(request: Request) {
  const semCache = { "Cache-Control": "no-store" };
  const tamanho = Number(request.headers.get("content-length"));

  if (!tamanho || tamanho > LIMITE_CORPO) {
    return Response.json(
      { ok: false, estado: "invalido" },
      { headers: semCache }
    );
  }

  let dados: FormData;

  try {
    dados = await request.formData();
  } catch {
    return new Response(null, { status: 400, headers: semCache });
  }

  return Response.json(await salvarPagina(dados), { headers: semCache });
}
