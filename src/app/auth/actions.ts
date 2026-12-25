"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "../../lib/supabase/server";

export async function login(formData: FormData) {
  const email = formData.get("email");
  const password = formData.get("password");

  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !email.trim() ||
    !password
  ) {
    redirect("/login?estado=invalido");
  }

  const supabase = await createClient();

  const { error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) {
    redirect("/login?estado=erro");
  }

  revalidatePath("/", "layout");
  redirect("/academia");
}

export async function cadastrar(formData: FormData) {
  const email = formData.get("email");
  const password = formData.get("password");

  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !email.trim() ||
    email.length > 254 ||
    password.length < 12 ||
    password.length > 128
  ) {
    redirect("/cadastro?estado=invalido");
  }

  const supabase = await createClient();

  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
  });

  // O limite de envios só aparece para e-mail sem conta confirmada. Um aviso
  // próprio revelaria quem já tem conta; por isso a tela é a mesma.
  if (error?.code === "over_email_send_rate_limit") {
    console.warn("SIGNUP_EMAIL_LIMIT", error.status);
    redirect("/cadastro?estado=verifique-email");
  }

  if (error) {
    redirect("/cadastro?estado=erro");
  }

  if (data.session) {
    await supabase.auth.signOut({ scope: "local" });
    redirect("/cadastro?estado=configuracao");
  }

  redirect("/cadastro?estado=verifique-email");
}

export async function sair() {
  const supabase = await createClient();

  const { error } = await supabase.auth.signOut({
    scope: "local",
  });

  if (error) {
    redirect("/academia?estado=erro");
  }

  revalidatePath("/", "layout");
  redirect("/login");
}