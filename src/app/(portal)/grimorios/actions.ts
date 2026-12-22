"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "../../../lib/supabase/server";

export async function criarGrimorio(formData: FormData) {
  const titleValue = formData.get("title");
  const descriptionValue = formData.get("description");

  if (
    typeof titleValue !== "string" ||
    typeof descriptionValue !== "string"
  ) {
    redirect("/grimorios/novo?estado=invalido");
  }

  const title = titleValue.trim();
  const description = descriptionValue.trim();

  if (
    title.length < 2 ||
    title.length > 120 ||
    description.length > 2000
  ) {
    redirect("/grimorios/novo?estado=invalido");
  }

  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const { error } = await supabase
    .from("grimoires")
    .insert({
      user_id: user.id,
      title,
      description,
    });

  if (error) {
    redirect("/grimorios/novo?estado=erro");
  }

  revalidatePath("/grimorios");

  redirect("/grimorios?estado=criado");
}