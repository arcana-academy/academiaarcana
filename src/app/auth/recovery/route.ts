import { redirect } from "next/navigation";
import { createClient } from "../../../lib/supabase/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");

  if (!code) {
    redirect("/recuperar-senha?estado=link-invalido");
  }

  const supabase = await createClient();

  const { data, error } =
    await supabase.auth.exchangeCodeForSession(code);

  if (error || !data.session) {
    redirect("/recuperar-senha?estado=link-invalido");
  }

  redirect("/redefinir-senha");
}