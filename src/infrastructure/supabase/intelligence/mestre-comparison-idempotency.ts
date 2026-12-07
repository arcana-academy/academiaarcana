import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

export type ComparisonReservation =
  | { state: "started" | "pending" | "conflict" | "capacity" }
  | { state: "completed"; status: number; body: unknown; retryAfter: string | null };

/** The normalized input is hashed rather than stored, to avoid retaining source texts. */
export function comparisonInputHash(input: string): string {
  return createHash("sha256").update(input).digest("hex");
}

export async function beginComparison(
  client: SupabaseClient, key: string, hash: string,
): Promise<ComparisonReservation> {
  const { data, error } = await client.rpc("begin_mestre_comparison", {
    p_key: key, p_input_hash: hash,
  });
  const row = Array.isArray(data) ? data[0] : null;
  if (error || !row) throw new Error("Falha ao reservar comparação.");
  if (["started", "pending", "conflict", "capacity"].includes(row.state)) {
    return { state: row.state } as ComparisonReservation;
  }
  if (row.state === "completed" && [200, 429, 502, 503].includes(row.response_status) &&
      row.response_body != null &&
      (row.retry_after === null || (typeof row.retry_after === "string" && /^\d{1,6}$/.test(row.retry_after)))) {
    return { state: "completed", status: row.response_status, body: row.response_body, retryAfter: row.retry_after };
  }
  throw new Error("Resposta inválida da reserva de comparação.");
}

export async function finishComparison(
  client: SupabaseClient, key: string, hash: string, response: Response,
): Promise<void> {
  const body: unknown = await response.clone().json();
  const { data, error } = await client.rpc("finish_mestre_comparison", {
    p_key: key, p_input_hash: hash, p_status: response.status,
    p_body: body, p_retry_after: response.headers.get("Retry-After"),
  });
  if (error || data !== true) throw new Error("Falha ao salvar comparação.");
}
