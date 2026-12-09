import { createPrivateKey, sign } from "node:crypto";
import { retentionKey } from "../account-deletion/crypto";

/** Short-lived client secrets avoid Apple's six-month static JWT expiry. */
export function appleClientSecret(input: {
  clientId: string;
  teamId: string;
  keyId: string;
  privateKey: string;
}, now = Math.floor(Date.now() / 1000)): string {
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const header = encode({ alg: "ES256", kid: input.keyId });
  const payload = encode({
    iss: input.teamId,
    sub: input.clientId,
    aud: "https://appleid.apple.com",
    iat: now,
    exp: now + 300,
  });
  const content = `${header}.${payload}`;
  const key = createPrivateKey(input.privateKey.replace(/\\n/g, "\n"));
  if (key.asymmetricKeyType !== "ec" || key.asymmetricKeyDetails?.namedCurve !== "prime256v1")
    throw new Error("Apple Sign In requires a P-256 private key");
  return `${content}.${sign("sha256", Buffer.from(content), {
    key,
    dsaEncoding: "ieee-p1363",
  }).toString("base64url")}`;
}

export function appleAuthConfigured() {
  // Native grants must be encrypted for later Apple-token revocation.
  try { retentionKey(); } catch { return false; }
  return Boolean(process.env.APPLE_CLIENT_ID && process.env.APPLE_TEAM_ID &&
    process.env.APPLE_KEY_ID && process.env.APPLE_PRIVATE_KEY);
}
