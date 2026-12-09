import { createHash } from "node:crypto";
import { appleClientSecret } from "./apple-secret";

const bundleId = "vn.winwinback.app";
type Fetch = typeof fetch;

export async function exchangeNativeAppleCode(code: string, nonce: string, transport: Fetch = fetch) {
  if (!code || code.length > 4096 || !nonce || nonce.length > 256) throw new Error("INVALID_APPLE_GRANT");
  const response = await transport("https://appleid.apple.com/auth/token", {
    method: "POST", redirect: "error", signal: AbortSignal.timeout(8000),
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: bundleId,
      client_secret: appleClientSecret({ clientId: bundleId, teamId: process.env.APPLE_TEAM_ID!, keyId: process.env.APPLE_KEY_ID!, privateKey: process.env.APPLE_PRIVATE_KEY! }),
      code, grant_type: "authorization_code",
    }),
  });
  if (!response.ok) throw new Error("APPLE_CODE_EXCHANGE_FAILED");
  const data: unknown = await response.json();
  if (!data || typeof data !== "object") throw new Error("INVALID_APPLE_GRANT");
  const grant = data as Record<string, unknown>;
  if (typeof grant.id_token !== "string" || !grant.id_token || grant.id_token.length > 8192 || typeof grant.refresh_token !== "string" || !grant.refresh_token || grant.refresh_token.length > 4096)
    throw new Error("INVALID_APPLE_GRANT");
  // This payload comes from Apple's HTTPS token endpoint. Better Auth performs
  // signature, audience, expiry and nonce verification before signing in.
  const payload = JSON.parse(Buffer.from(grant.id_token.split(".")[1], "base64url").toString()) as Record<string, unknown>;
  if (typeof payload.sub !== "string" || !payload.sub || payload.sub.length > 255 || payload.aud !== bundleId || payload.iss !== "https://appleid.apple.com" ||
    payload.nonce !== createHash("sha256").update(nonce).digest("hex"))
    throw new Error("INVALID_APPLE_GRANT");
  return { subject: payload.sub, idToken: grant.id_token, refreshToken: grant.refresh_token, clientId: bundleId };
}

export async function revokeAppleGrant(grant: { refreshToken: string; clientId: string }, transport: Fetch = fetch) {
  if (!grant.clientId || ![bundleId, process.env.APPLE_CLIENT_ID].includes(grant.clientId)) throw new Error("INVALID_APPLE_CLIENT");
  if (!grant.refreshToken || grant.refreshToken.length > 4096) throw new Error("INVALID_APPLE_GRANT");
  const response = await transport("https://appleid.apple.com/auth/revoke", {
    method: "POST", redirect: "error", signal: AbortSignal.timeout(8000),
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: grant.clientId,
      client_secret: appleClientSecret({ clientId: grant.clientId, teamId: process.env.APPLE_TEAM_ID!, keyId: process.env.APPLE_KEY_ID!, privateKey: process.env.APPLE_PRIVATE_KEY! }),
      token: grant.refreshToken, token_type_hint: "refresh_token",
    }),
  });
  if (!response.ok) throw new Error("APPLE_REVOKE_FAILED");
}
