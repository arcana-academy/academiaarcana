export function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key?.startsWith("sb_publishable_")) {
    throw new Error(
      "Configuração pública do Supabase ausente ou inválida."
    );
  }

  if (new URL(url).protocol !== "https:") {
    throw new Error("A URL do Supabase deve utilizar HTTPS.");
  }

  return { url, key };
}