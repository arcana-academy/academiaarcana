import type { Instrumentation } from "next";

import {
  isSafeRequestId,
  REQUEST_ID_HEADER,
} from "@/lib/observability/request-id";

/**
 * Writes one structured line to the server log for every request that fails,
 * with the request id the proxy returned to the browser (GAP-F6-12). Next.js
 * still logs the error itself; this line lets an error reported by a student
 * (who can share the `x-request-id` or the error digest) be found in the
 * Render logs.
 *
 * Only identifiers are written: no error message, query string, headers or
 * body, because those can carry personal data.
 */
export const onRequestError: Instrumentation.onRequestError = (
  error,
  request,
  context,
) => {
  const header = request.headers[REQUEST_ID_HEADER];
  const candidate = Array.isArray(header) ? header[0] : header;
  const digest =
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    typeof error.digest === "string"
      ? error.digest
      : null;

  console.error(
    JSON.stringify({
      event: "request_error",
      requestId: isSafeRequestId(candidate) ? candidate : null,
      digest,
      method: request.method,
      path: request.path.split("?")[0],
      routePath: context.routePath,
      routeType: context.routeType,
    }),
  );
};
