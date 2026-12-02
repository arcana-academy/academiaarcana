import { cookies } from "next/headers";

import {
  encryptNotionCredentials,
  exchangeNotionAuthorizationCode,
  NOTION_CREDENTIALS_COOKIE,
  NOTION_OAUTH_STATE_COOKIE,
  verifyNotionConnection,
  getNotionClientSecret,
} from "@/infrastructure/integrations/notion";
import { resolveOAuthCallbackTransaction } from "@/infrastructure/integrations/oauth-callback-transaction";
import { requireAuthenticatedUser } from "@/lib/auth/require-authenticated-user";
import { redirectToSameOriginPath } from "@/lib/http/same-origin-redirect";

export const dynamic = "force-dynamic";

/** Returns the browser to the Notion integration page, reporting `code`. */
function redirectError(code: string) {
  return redirectToSameOriginPath(
    `/integracoes/notion?error=${encodeURIComponent(code)}`,
  );
}

/**
 * Completes the Notion OAuth authorization for the signed-in user. The state
 * must match the transaction cookie and be bound to the subject before the
 * code is exchanged, the connection is verified and the encrypted credentials
 * are stored. Every outcome returns to the Notion integration page.
 */
export async function GET(request: Request) {
  const claims = await requireAuthenticatedUser();
  const cookieStore = await cookies();
  const transaction = resolveOAuthCallbackTransaction(request, cookieStore, {
    subjectId: claims.sub,
    stateCookieName: NOTION_OAUTH_STATE_COOKIE,
    getClientSecret: getNotionClientSecret,
  });

  if (transaction.status === "provider-error") {
    return redirectError(transaction.error);
  }
  if (transaction.status !== "authorized") {
    return redirectError("invalid_state");
  }

  try {
    const tokenSet = await exchangeNotionAuthorizationCode({
      code: transaction.code,
      requestUrl: request.url,
    });

    await verifyNotionConnection(tokenSet.accessToken, {
      id: tokenSet.workspaceId,
      name: tokenSet.workspaceName,
    });

    const credentials = {
      subjectId: claims.sub,
      ...tokenSet,
    };

    cookieStore.set(
      NOTION_CREDENTIALS_COOKIE,
      await encryptNotionCredentials(credentials),
      {
        httpOnly: true,
        maxAge: 365 * 24 * 60 * 60,
        path: "/",
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
      },
    );

    return redirectToSameOriginPath("/integracoes/notion?connected=1");
  } catch {
    return redirectError("authorization_failed");
  }
}
