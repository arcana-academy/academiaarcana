/**
 * Request id shared by the proxy and the server error hook (GAP-F6-12).
 *
 * The id ties one request to its log lines, so an error a student reports can
 * be found in the Render logs. It never carries personal data.
 */
export const REQUEST_ID_HEADER = "x-request-id";

// Only short ids made of safe characters are trusted, so a caller cannot
// inject quotes, markup or other text into the logs.
const SAFE_REQUEST_ID = /^[A-Za-z0-9._-]{8,128}$/;

export function isSafeRequestId(value: unknown): value is string {
  return typeof value === "string" && SAFE_REQUEST_ID.test(value);
}
