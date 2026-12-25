import { redirect } from "next/navigation";
import { createClient } from "../../../lib/supabase/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type");
  const temToken = Boolean(tokenHash) && type === "recovery";

  // Sem nada na consulta, a sessão pode ter vindo depois do #, que não chega
  // ao servidor. O navegador a mantém neste redirecionamento.
  if (!url.search) {
    redirect("/recuperar-senha?estado=conferindo");
  }

  if (!code && !temToken) {
    redirect("/recuperar-senha?estado=link-invalido");
  }

  const supabase = await createClient();

  // O código só vale no navegador que pediu a recuperação. O token vale em
  // qualquer um, inclusive no que o aplicativo de e-mail abre.
  const { data, error } =
    tokenHash && temToken
      ? await supabase.auth.verifyOtp({
          token_hash: tokenHash,
          type: "recovery",
        })
      : await supabase.auth.exchangeCodeForSession(code ?? "");

  if (error || !data.session) {
    redirect("/recuperar-senha?estado=link-invalido");
  }

  redirect("/redefinir-senha");
}