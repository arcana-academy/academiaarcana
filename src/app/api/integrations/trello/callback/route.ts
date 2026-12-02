import { cookies } from "next/headers";

import {
  exchangeTrelloAuthorizationCode,
  encryptTrelloCredentials,
  TRELLO_CREDENTIALS_COOKIE,
  TRELLO_OAUTH_PKCE_COOKIE,
  TRELLO_OAUTH_STATE_COOKIE,
  verifyTrelloConnection,
  getTrelloClientSecret,
} from "@/infrastructure/integrations/trello";
import { resolvePkceOAuthCallbackTransaction } from "@/infrastructure/integrations/oauth-callback-transaction";
import { requireAuthenticatedUser } from "@/lib/auth/require-authenticated-user";
import { redirectToSameOriginPath } from "@/lib/http/same-origin-redirect";

export const dynamic = "force-dynamic";

/** Returns the browser to the Trello integration page, reporting `code`. */
function redirectError(code: string) {
  return redirectToSameOriginPath(
    `/integracoes/trello?error=${encodeURIComponent(code)}`,
  );
}

/** The display name Trello reported for the connected account. */
function connectedAccountName(
  verification: Awaited<ReturnType<typeof verifyTrelloConnection>>,
): string {
  return (
    verification.user.fullName ?? verification.user.username ?? "Trello"
  );
}

/**
 * Completes the Trello OAuth authorization for the signed-in user. The state
 * must match the transaction cookie and be bound to the subject, and the PKCE
 * verifier must be present, before the code is exchanged, the connection is
 * verified and the encrypted credentials are stored. Every outcome returns to
 * the Trello integration page.
 */
export async function GET(request: Request) {
  const claims = await requireAuthenticatedUser();
  const cookieStore = await cookies();
  const transaction = resolvePkceOAuthCallbackTransaction(
    request,
    cookieStore,
    {
      subjectId: claims.sub,
      stateCookieName: TRELLO_OAUTH_STATE_COOKIE,
      pkceCookieName: TRELLO_OAUTH_PKCE_COOKIE,
      getClientSecret: getTrelloClientSecret,
    },
  );

  if (transaction.status === "provider-error") {
    return redirectError(transaction.error);
  }
  if (transaction.status !== "authorized") {
    return redirectError("invalid_state");
  }

  try {
    const tokenSet = await exchangeTrelloAuthorizationCode({
      code: transaction.code,
      codeVerifier: transaction.codeVerifier,
      requestUrl: request.url,
    });
    const verification = await verifyTrelloConnection(tokenSet.accessToken);

    cookieStore.set(
      TRELLO_CREDENTIALS_COOKIE,
      await encryptTrelloCredentials({ subjectId: claims.sub, ...tokenSet }),
      {
        httpOnly: true,
        maxAge: 365 * 24 * 60 * 60,
        path: "/",
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
      },
    );

    return redirectToSameOriginPath(
      `/integracoes/trello?connected=1&name=${encodeURIComponent(
        connectedAccountName(verification),
      )}`,
    );
  } catch {
    return redirectError("authorization_failed");
  }
}
