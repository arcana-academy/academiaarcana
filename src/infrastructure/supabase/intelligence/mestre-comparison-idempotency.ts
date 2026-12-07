import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

export const MAX_COMPARISON_RESPONSE_BYTES = 262_144;
export const OVERSIZED_COMPARISON_ERROR =
  "A resposta da comparação excedeu o limite armazenável. Tente novamente com textos menores.";

export type ComparisonReservation =
  | { state: "started" | "pending" | "conflict" | "capacity" }
  | { state: "completed"; status: number; body: unknown; retryAfter: string | null };

export type FinishComparisonResult =
  | { oversized: false }
  | { oversized: true; status: 502; body: { error: string } };

/**
 * The normalized input is hashed with a per-user domain separator rather than
 * stored, avoiding source-text retention and cross-user hash correlation.
 */
export function comparisonInputHash(subjectId: string, input: string): string {
  return createHash("sha256")
    .update(subjectId)
    .update("\0")
    .update(input)
    .digest("hex");
}

/** Reserve or retrieve a 24-hour comparison entry scoped to auth.uid(). */
export async function beginComparison(
  client: SupabaseClient,
  key: string,
  hash: string,
): Promise<ComparisonReservation> {
  const { data, error } = await client.rpc("begin_mestre_comparison", {
    p_key: key,
    p_input_hash: hash,
  });
  const row = Array.isArray(data) ? data[0] : null;
  if (error || !row) throw new Error("Falha ao reservar comparação.");
  if (["started", "pending", "conflict", "capacity"].includes(row.state)) {
    return { state: row.state } as ComparisonReservation;
  }
  if (
    row.state === "completed" &&
    [200, 429, 502, 503].includes(row.response_status) &&
    row.response_body != null &&
    (row.retry_after === null ||
      (typeof row.retry_after === "string" && /^\d{1,6}$/.test(row.retry_after)))
  ) {
    return {
      state: "completed",
      status: row.response_status,
      body: row.response_body,
      retryAfter: row.retry_after,
    };
  }
  throw new Error("Resposta inválida da reserva de comparação.");
}

/** Store a compact terminal 502 error when a response exceeds the 256 KiB cap. */
async function persistOversizedFallback(
  client: SupabaseClient,
  key: string,
  hash: string,
): Promise<FinishComparisonResult> {
  const fallbackBody = { error: OVERSIZED_COMPARISON_ERROR };
  const { data, error } = await client.rpc("finish_mestre_comparison", {
    p_key: key,
    p_input_hash: hash,
    p_status: 502,
    p_body: fallbackBody,
    p_retry_after: null,
  });
  if (error || data !== true) throw new Error("Falha ao salvar comparação.");
  return { oversized: true, status: 502, body: fallbackBody };
}

/** Finalize a pending comparison reservation with its HTTP status and JSON body. */
export async function finishComparison(
  client: SupabaseClient,
  key: string,
  hash: string,
  response: Response,
): Promise<FinishComparisonResult> {
  const body: unknown = await response.clone().json();
  const serialized = JSON.stringify(body);
  if (
    typeof serialized !== "string" ||
    Buffer.byteLength(serialized, "utf8") > MAX_COMPARISON_RESPONSE_BYTES
  ) {
    return persistOversizedFallback(client, key, hash);
  }
  const { data, error } = await client.rpc("finish_mestre_comparison", {
    p_key: key,
    p_input_hash: hash,
    p_status: response.status,
    p_body: body,
    p_retry_after: response.headers.get("Retry-After"),
  });
  // PostgreSQL jsonb::text adds spacing after punctuation, so a payload near
  // the ceiling can still trigger SQLSTATE 22023 on the database side.
  if (error && (error as { code?: unknown }).code === "22023") {
    return persistOversizedFallback(client, key, hash);
  }
  if (error || data !== true) throw new Error("Falha ao salvar comparação.");
  return { oversized: false };
}
