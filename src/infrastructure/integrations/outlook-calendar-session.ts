import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

import { cookies } from "next/headers";

import { getRuntimeSecret } from "@/infrastructure/runtime-secrets";

import { OutlookCalendarError, OUTLOOK_CALENDAR_PROVIDER_ID } from "./outlook-calendar";
import { createClient } from "@/lib/supabase/server";

const STATE_COOKIE_NAMES = {
  access: "arcana_outlook_access",
  refresh: "arcana_outlook_refresh",
  expiry: "arcana_outlook_expiry",
  oauthState: "arcana_outlook_oauth_state",
  verifier: "arcana_outlook_oauth_verifier",
} as const;

function getEncryptionKey(): Buffer {
  const secret = getRuntimeSecret("OUTLOOK_CALENDAR_SESSION_SECRET");
  if (!secret || secret.length < 32) {
    throw new OutlookCalendarError(
      "OUTLOOK_CALENDAR_SESSION_SECRET precisa ter pelo menos 32 caracteres.",
    );
  }
  return createHash("sha256").update(secret).digest();
}

function encrypt(value: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);

  return [
    iv.toString("base64url"),
    cipher.getAuthTag().toString("base64url"),
    encrypted.toString("base64url"),
  ].join(".");
}

function decrypt(value: string): string {
  const parts = value.split(".");
  const [ivText, tagText, payloadText] = parts;
  if (parts.length !== 3 || parts.some((part) => !/^[A-Za-z0-9_-]+$/.test(part))) {
    throw new OutlookCalendarError("Credencial Outlook inválida.");
  }
  const iv = Buffer.from(ivText, "base64url");
  const tag = Buffer.from(tagText, "base64url");
  const payload = Buffer.from(payloadText, "base64url");
  if (iv.length !== 12 || tag.length !== 16 ||
      [iv, tag, payload].some((part, index) => part.toString("base64url") !== parts[index])) {
    throw new OutlookCalendarError("Credencial Outlook inválida.");
  }

  const decipher = createDecipheriv(
    "aes-256-gcm",
    getEncryptionKey(),
    iv,
    { authTagLength: 16 },
  );
  decipher.setAuthTag(tag);

  return Buffer.concat([
    decipher.update(payload),
    decipher.final(),
  ]).toString("utf8");
}

async function getAuthenticatedSubjectId(): Promise<string | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims?.sub) return null;
  return data.claims.sub;
}

async function getStoredCredential(ownerId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("integration_credentials")
    .select(
      "access_token_ciphertext, refresh_token_ciphertext, access_expires_at",
    )
    .eq("owner_id", ownerId)
    .eq("provider_id", OUTLOOK_CALENDAR_PROVIDER_ID)
    .maybeSingle();

  if (error) {
    throw new OutlookCalendarError(
      "Não foi possível acessar a conexão do Outlook.",
    );
  }

  return data as {
    access_token_ciphertext: string;
    refresh_token_ciphertext: string;
    access_expires_at: string;
  } | null;
}

export async function storeOutlookTokens(
  ownerId: string,
  input: {
    accessToken: string;
    refreshToken: string;
    expiresAt: string;
  },
) {
  const supabase = await createClient();
  const { error } = await supabase.from("integration_credentials").upsert(
    {
      owner_id: ownerId,
      provider_id: OUTLOOK_CALENDAR_PROVIDER_ID,
      access_token_ciphertext: encrypt(input.accessToken),
      refresh_token_ciphertext: encrypt(input.refreshToken),
      access_expires_at: input.expiresAt,
    },
    { onConflict: "owner_id,provider_id" },
  );

  if (error) {
    throw new OutlookCalendarError(
      "Não foi possível salvar a conexão do Outlook.",
    );
  }
}

export async function clearOutlookTokens(ownerId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("integration_credentials")
    .delete()
    .eq("owner_id", ownerId)
    .eq("provider_id", OUTLOOK_CALENDAR_PROVIDER_ID);

  if (error) {
    throw new OutlookCalendarError(
      "Não foi possível remover a conexão do Outlook.",
    );
  }
}

async function refreshAccessToken(ownerId: string, refreshToken: string) {
  const clientId = process.env.MICROSOFT_ENTRA_CLIENT_ID;
  const clientSecret = getRuntimeSecret("MICROSOFT_ENTRA_CLIENT_SECRET");
  const redirectUri = process.env.MICROSOFT_ENTRA_REDIRECT_URI;

  if (!clientId || !clientSecret || !redirectUri) {
    throw new OutlookCalendarError(
      "A configuração do Microsoft Entra para o Outlook está incompleta.",
    );
  }

  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    grant_type: "refresh_token",
    refresh_token: refreshToken,
    scope: "offline_access Calendars.ReadWrite",
  });

  const response = await fetch(
    "https://login.microsoftonline.com/common/oauth2/v2.0/token",
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      cache: "no-store",
    },
  );

  if (!response.ok) {
    // Only an explicit invalid_grant response establishes that the stored
    // refresh token was revoked or expired. Rate limits, server outages and
    // unrelated OAuth errors must not destroy recoverable credentials.
    const errorPayload = (await response.json().catch(() => null)) as
      | { error?: unknown }
      | null;
    if (response.status === 400 && errorPayload?.error === "invalid_grant") {
      await clearOutlookTokens(ownerId);
      throw new OutlookCalendarError(
        "A autorização do Outlook expirou. Conecte novamente sua conta.",
        response.status,
      );
    }

    throw new OutlookCalendarError(
      "Não foi possível renovar a conexão do Outlook. Tente novamente.",
      response.status,
    );
  }

  // HTTP 200 alone does not make external JSON a valid token response.
  // Validate before any credential write to avoid replacing a usable session
  // with an empty access token, invalid expiration or rotated refresh token.
  const payload = (await response.json().catch(() => null)) as
    | { access_token?: unknown; refresh_token?: unknown; expires_in?: unknown }
    | null;
  const accessToken = payload?.access_token;
  const expiresIn = payload?.expires_in;
  const rotatedRefreshToken = payload?.refresh_token;
  if (
    typeof accessToken !== "string" ||
    !accessToken.trim() ||
    typeof expiresIn !== "number" ||
    !Number.isSafeInteger(expiresIn) ||
    expiresIn <= 0 ||
    (rotatedRefreshToken !== undefined &&
      (typeof rotatedRefreshToken !== "string" || !rotatedRefreshToken.trim()))
  ) {
    throw new OutlookCalendarError(
      "Não foi possível renovar a conexão do Outlook. Tente novamente.",
    );
  }

  const expiresAtMs = Date.now() + expiresIn * 1000;
  if (!Number.isFinite(expiresAtMs) || expiresAtMs > 8_640_000_000_000_000) {
    throw new OutlookCalendarError(
      "Não foi possível renovar a conexão do Outlook. Tente novamente.",
    );
  }

  await storeOutlookTokens(ownerId, {
    accessToken,
    refreshToken: typeof rotatedRefreshToken === "string" ? rotatedRefreshToken : refreshToken,
    expiresAt: new Date(expiresAtMs).toISOString(),
  });

  return accessToken;
}

export async function getOutlookAccessToken(
  options: { refresh?: boolean } = {},
): Promise<string | null> {
  const ownerId = await getAuthenticatedSubjectId();
  if (!ownerId) return null;

  const credential = await getStoredCredential(ownerId);
  if (!credential) return null;

  try {
    const expiry = new Date(credential.access_expires_at).getTime();
    if (Number.isFinite(expiry) && expiry > Date.now() + 60_000) {
      return decrypt(credential.access_token_ciphertext);
    }

    if (!options.refresh) return null;
    // Await so network failures are handled by this function's existing
    // error boundary instead of leaking a raw rejected fetch promise.
    return await refreshAccessToken(
      ownerId,
      decrypt(credential.refresh_token_ciphertext),
    );
  } catch (error) {
    if (error instanceof OutlookCalendarError) throw error;
    throw new OutlookCalendarError("Não foi possível ler a conexão do Outlook.");
  }
}

export async function isOutlookCalendarConnected(): Promise<boolean> {
  const ownerId = await getAuthenticatedSubjectId();
  if (!ownerId) return false;

  const credential = await getStoredCredential(ownerId);
  if (!credential) return false;

  try {
    decrypt(credential.access_token_ciphertext);
    decrypt(credential.refresh_token_ciphertext);
    return true;
  } catch {
    return false;
  }
}

export async function clearLegacyOutlookTokenCookies() {
  const jar = await cookies();
  jar.delete(STATE_COOKIE_NAMES.access);
  jar.delete(STATE_COOKIE_NAMES.refresh);
  jar.delete(STATE_COOKIE_NAMES.expiry);
}
