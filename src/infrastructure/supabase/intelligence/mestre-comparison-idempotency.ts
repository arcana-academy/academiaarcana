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

type ComparisonReservationRow = {
  state?: unknown;
  response_status?: unknown;
  response_body?: unknown;
  retry_after?: unknown;
};

/** Accept only HTTP statuses supported by the persisted comparison response contract. */
function isReplayableComparisonStatus(value: unknown): value is number {
  return typeof value === "number" && [200, 429, 502, 503].includes(value);
}

/** Validate the optional Retry-After header saved with a completed result. */
function isValidStoredRetryAfter(value: unknown): value is string | null {
  return (
    value === null ||
    (typeof value === "string" && /^\d{1,6}$/.test(value))
  );
}

type StartedComparisonReservationState =
  | "started"
  | "pending"
  | "conflict"
  | "capacity";

/** Recognize the reservation states that do not contain a cached response. */
function isStartedComparisonReservationState(
  value: unknown,
): value is StartedComparisonReservationState {
  return (
    value === "started" ||
    value === "pending" ||
    value === "conflict" ||
    value === "capacity"
  );
}

/** Reject completed rows unless the persisted HTTP response is replayable. */
function parseCompletedComparisonReservation(
  row: ComparisonReservationRow,
): ComparisonReservation {
  const hasValidStatus = isReplayableComparisonStatus(row.response_status);
  const hasValidBody = row.response_body != null;
  const hasValidRetryAfter = isValidStoredRetryAfter(row.retry_after);
  if (!hasValidStatus || !hasValidBody || !hasValidRetryAfter) {
    throw new Error("Resposta inválida da reserva de comparação.");
  }
  return {
    state: "completed",
    status: row.response_status as number,
    body: row.response_body,
    retryAfter: row.retry_after,
  };
}

/** Convert a Supabase RPC row into the narrow reservation contract. */
function parseComparisonReservationRow(
  row: ComparisonReservationRow,
): ComparisonReservation {
  if (isStartedComparisonReservationState(row.state)) {
    return { state: row.state };
  }
  if (row.state === "completed") {
    return parseCompletedComparisonReservation(row);
  }
  throw new Error("Resposta inválida da reserva de comparação.");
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
  if (error || !row || typeof row !== "object") {
    throw new Error("Falha ao reservar comparação.");
  }
  return parseComparisonReservationRow(row as ComparisonReservationRow);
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

/** Return true when JSON serialization exceeds the durable response limit. */
function isOversizedComparisonBody(body: unknown): boolean {
  const serialized = JSON.stringify(body);
  return (
    typeof serialized !== "string" ||
    Buffer.byteLength(serialized, "utf8") > MAX_COMPARISON_RESPONSE_BYTES
  );
}

/** Persist a response body already checked against the durable storage limit. */
async function persistComparisonResponse(
  client: SupabaseClient,
  key: string,
  hash: string,
  response: Response,
  body: unknown,
): Promise<FinishComparisonResult> {
  const { data, error } = await client.rpc("finish_mestre_comparison", {
    p_key: key,
    p_input_hash: hash,
    p_status: response.status,
    p_body: body,
    p_retry_after: response.headers.get("Retry-After"),
  });
  // PostgreSQL jsonb::text adds spacing after punctuation, so a near-limit body can still exceed its SQL limit.
  if (error && (error as { code?: unknown }).code === "22023") {
    return persistOversizedFallback(client, key, hash);
  }
  if (error || data !== true) throw new Error("Falha ao salvar comparação.");
  return { oversized: false };
}

/** Finalize a pending comparison reservation with its HTTP status and JSON body. */
export async function finishComparison(
  client: SupabaseClient,
  key: string,
  hash: string,
  response: Response,
): Promise<FinishComparisonResult> {
  const body: unknown = await response.clone().json();
  if (isOversizedComparisonBody(body)) {
    return persistOversizedFallback(client, key, hash);
  }
  return persistComparisonResponse(client, key, hash, response, body);
}
