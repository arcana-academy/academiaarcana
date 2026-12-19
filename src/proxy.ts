import { randomUUID } from "node:crypto";
import { type NextRequest, NextResponse } from "next/server";

import {
  isSafeRequestId,
  REQUEST_ID_HEADER,
} from "@/lib/observability/request-id";
import {
  createContentSecurityPolicy,
  getContentSecurityPolicyHeaderName,
} from "@/lib/security/csp";
import { isPrivateRoutePath } from "@/lib/security/private-routes";
import { updateSession } from "@/lib/supabase/proxy";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Returns the id that ties this request to its log lines (GAP-F6-12): the
 * caller's `x-request-id` when it is safe to reuse, otherwise a new UUID.
 */
function resolveRequestId(request: NextRequest): string {
  const incoming = request.headers.get(REQUEST_ID_HEADER);
  return isSafeRequestId(incoming) ? incoming : randomUUID();
}

function isCrossOriginMutation(request: NextRequest): boolean {
  if (SAFE_METHODS.has((request.method ?? "GET").toUpperCase())) return false;

  const origin = request.headers.get("origin");
  // Non-browser clients may omit Origin; browsers include it on unsafe methods.
  if (!origin) return false;

  try {
    const originUrl = new URL(origin);
    if (originUrl.origin === request.nextUrl.origin) return false;

    // Behind a reverse proxy, Next.js can normalize nextUrl to an internal host
    // while the browser's Origin still names the public Host sent to the app.
    // The request Host is part of the actual connection target, unlike Origin.
    const host = request.headers.get("host");
    if (!host) return true;
    const hostOrigin = new URL(`${request.nextUrl.protocol}//${host}`).origin;
    return originUrl.origin !== hostOrigin;
  } catch {
    return true;
  }
}

/**
 * Resolves the request pathname without ever throwing.
 *
 * Next.js always provides `nextUrl` on a middleware request; the fallbacks keep
 * the proxy from crashing on a malformed request. An unresolvable path is
 * treated as public, and the page-level guard still protects its data.
 */
function resolvePathname(request: NextRequest): string {
  const fromNextUrl = request.nextUrl?.pathname;

  if (typeof fromNextUrl === "string" && fromNextUrl.length > 0) {
    return fromNextUrl;
  }

  try {
    return new URL(request.url).pathname;
  } catch {
    return "/";
  }
}

export async function proxy(request: NextRequest) {
  const requestId = resolveRequestId(request);

  if (isCrossOriginMutation(request)) {
    return NextResponse.json(
      { error: "cross_origin_request_blocked" },
      {
        status: 403,
        headers: { "Cache-Control": "no-store", [REQUEST_ID_HEADER]: requestId },
      },
    );
  }

  const nonce = Buffer.from(randomUUID()).toString("base64");
  const requestHeaders = new Headers(request.headers);
  const pathname = resolvePathname(request);
  const isDevelopment = process.env.NODE_ENV === "development";
  const contentSecurityPolicy = createContentSecurityPolicy(nonce, {
    isDevelopment,
  });
  // Development sends the policy as report-only so HMR/Fast Refresh keep
  // working; production always enforces it.
  const cspHeaderName = getContentSecurityPolicyHeaderName({ isDevelopment });

  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set(REQUEST_ID_HEADER, requestId);
  requestHeaders.set(cspHeaderName, contentSecurityPolicy);

  // Liveness must not depend on an external Auth session refresh.
  // Keep the CSP/nonce flow unchanged; readiness and protected routes still validate sessions.
  // Gated routes resolve their session here, before the streamed shell can be
  // flushed, so anonymous visitors receive a real 307 instead of a 200 document.
  const response =
    pathname === "/api/health"
      ? NextResponse.next({ request: { headers: requestHeaders } })
      : await updateSession(request, requestHeaders, {
          requireSession: isPrivateRoutePath(pathname),
        });
  response.headers.set(cspHeaderName, contentSecurityPolicy);
  response.headers.set(REQUEST_ID_HEADER, requestId);

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
