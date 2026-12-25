"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient as criarClienteSemSessao } from "@supabase/supabase-js";
import { getSupabaseConfig } from "../../lib/supabase/config";
import { createClient } from "../../lib/supabase/server";

export async function recuperarSenha(formData: FormData) {
  const email = formData.get("email");

  if (
    typeof email !== "string" ||
    !email.trim() ||
    email.length > 254 ||
    !email.includes("@")
  ) {
    redirect("/recuperar-senha?estado=invalido");
  }

  // Sem PKCE: com ele, o link só valeria no navegador que fez o pedido, e o
  // aplicativo de e-mail costuma abrir outro.
  const { url, key } = getSupabaseConfig();
  const supabase = criarClienteSemSessao(url, key, {
    auth: {
      flowType: "implicit",
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  const recoveryUrl = new URL(
    "/auth/recovery",
    process.env.SITE_URL ?? "http://localhost:3000"
  ).toString();

  const { error } = await supabase.auth.resetPasswordForEmail(
    email.trim(),
    {
      redirectTo: recoveryUrl,
    }
  );

  if (error) {
    console.warn("PASSWORD_RECOVERY_REQUEST_ERROR", error.status);
  }

  redirect("/recuperar-senha?estado=enviado");
}

/** Abre a sessão do link de recuperação. O Supabase confere os dois valores. */
export async function abrirRecuperacao(
  acesso: string,
  renovacao: string
): Promise<boolean> {
  if (
    typeof acesso !== "string" ||
    typeof renovacao !== "string" ||
    acesso.length > 8192 ||
    renovacao.length > 1024
  ) {
    return false;
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.setSession({
    access_token: acesso,
    refresh_token: renovacao,
  });

  return !error && Boolean(data.session);
}

export async function redefinirSenha(formData: FormData) {
  const password = formData.get("password");
  const confirmation = formData.get("confirmation");

  if (
    typeof password !== "string" ||
    typeof confirmation !== "string" ||
    password.length < 12 ||
    password.length > 128
  ) {
    redirect("/redefinir-senha?estado=invalido");
  }

  if (password !== confirmation) {
    redirect("/redefinir-senha?estado=diferente");
  }

  const supabase = await createClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    redirect("/recuperar-senha?estado=sessao-invalida");
  }

  const { error } = await supabase.auth.updateUser({
    password,
  });

  if (error) {
    redirect("/redefinir-senha?estado=erro");
  }

  const { error: signOutError } = await supabase.auth.signOut({
    scope: "global",
  });

  revalidatePath("/", "layout");

  if (signOutError) {
    redirect("/login?estado=senha-alterada-sessao");
  }

  redirect("/login?estado=senha-alterada");
}