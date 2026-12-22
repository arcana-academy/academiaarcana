"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "../../../lib/supabase/server";

export async function salvarPerfil(formData: FormData) {
  const value = formData.get("display_name");

  if (typeof value !== "string") {
    redirect("/perfil?estado=invalido");
  }

  const displayName = value.trim();

  if (displayName.length < 2 || displayName.length > 80) {
    redirect("/perfil?estado=invalido");
  }

  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  const { data: updatedProfile, error: updateError } =
    await supabase
      .from("profiles")
      .update({
        display_name: displayName,
      })
      .eq("user_id", user.id)
      .select("user_id")
      .maybeSingle();

  if (updateError) {
    redirect("/perfil?estado=erro");
  }

  if (!updatedProfile) {
    const { error: insertError } = await supabase
      .from("profiles")
      .insert({
        user_id: user.id,
        display_name: displayName,
      });

    if (insertError) {
      redirect("/perfil?estado=erro");
    }
  }

  revalidatePath("/perfil");
  revalidatePath("/academia");

  redirect("/perfil?estado=salvo");
}
