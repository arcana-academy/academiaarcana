import { cookies } from "next/headers";

import {
  encryptMicrosoftSharePointCredentials,
  exchangeMicrosoftSharePointAuthorizationCode,
  MICROSOFT_SHAREPOINT_CREDENTIALS_COOKIE,
  MICROSOFT_SHAREPOINT_OAUTH_PKCE_COOKIE,
  MICROSOFT_SHAREPOINT_OAUTH_STATE_COOKIE,
  verifyMicrosoftSharePointConnection,
  getMicrosoftSharePointClientSecret,
} from "@/infrastructure/integrations/microsoft-sharepoint";
import { resolvePkceOAuthCallbackTransaction } from "@/infrastructure/integrations/oauth-callback-transaction";
import { requireAuthenticatedUser } from "@/lib/auth/require-authenticated-user";
import { redirectToSameOriginPath } from "@/lib/http/same-origin-redirect";

export const dynamic = "force-dynamic";

/**
 * Completes the Microsoft SharePoint OAuth authorization for the signed-in
 * user. The state must match the transaction cookie and be bound to the
 * subject, and the PKCE verifier must be present, before the code is
 * exchanged, the connection is verified and the encrypted credentials are
 * stored. Every outcome returns to the integrations page. A provider error
 * and an unusable transaction report the same authorization failure.
 */
export async function GET(request: Request) {
  const user = await requireAuthenticatedUser();
  const cookieStore = await cookies();
  const transaction = resolvePkceOAuthCallbackTransaction(
    request,
    cookieStore,
    {
      subjectId: user.sub,
      stateCookieName: MICROSOFT_SHAREPOINT_OAUTH_STATE_COOKIE,
      pkceCookieName: MICROSOFT_SHAREPOINT_OAUTH_PKCE_COOKIE,
      getClientSecret: getMicrosoftSharePointClientSecret,
    },
  );

  if (transaction.status !== "authorized") {
    return redirectToSameOriginPath(
      "/integracoes?error=microsoft_sharepoint_authorization_failed",
    );
  }

  try {
    const credentials = await exchangeMicrosoftSharePointAuthorizationCode({
      code: transaction.code,
      codeVerifier: transaction.codeVerifier,
      requestUrl: request.url,
      subjectId: user.sub,
    });

    await verifyMicrosoftSharePointConnection(credentials.accessToken);

    cookieStore.set(
      MICROSOFT_SHAREPOINT_CREDENTIALS_COOKIE,
      await encryptMicrosoftSharePointCredentials(credentials),
      {
        httpOnly: true,
        maxAge: 30 * 24 * 60 * 60,
        path: "/",
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
      },
    );

    return redirectToSameOriginPath(
      "/integracoes?microsoft_sharepoint=connected",
    );
  } catch {
    return redirectToSameOriginPath(
      "/integracoes?error=microsoft_sharepoint_exchange_failed",
    );
  }
}
