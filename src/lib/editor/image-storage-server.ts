import type { SupabaseClient } from "@supabase/supabase-js";
import { BUCKET_IMAGENS } from "./image-storage";

/**
 * Identificadores das imagens já guardadas em uma página.
 * Retorna null quando a consulta não pôde ser concluída.
 */
export async function listarImagensArmazenadas(
  supabase: SupabaseClient,
  usuarioId: string,
  paginaId: string
): Promise<ReadonlySet<string> | null> {
  const { data, error } = await supabase.storage
    .from(BUCKET_IMAGENS)
    .list(`${usuarioId}/${paginaId}`, { limit: 1000 });

  if (error || !data) return null;

  return new Set(data.map((arquivo) => arquivo.name));
}
