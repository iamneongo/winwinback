// Validates FCM permission without delivering a notification or printing keys.
// node scripts/verify-mobile-push-credentials.mjs <service-account-file>
import { readFile } from "node:fs/promises";
import { createSign } from "node:crypto";
const path = process.argv[2];
if (!path) throw new Error("Provide a service-account JSON file path");
const key = JSON.parse(await readFile(path, "utf8"));
if (
  key.project_id !== "win-win-back-906e0" ||
  key.client_email !==
    "winwin-back-expo-push@win-win-back-906e0.iam.gserviceaccount.com"
)
  throw new Error("Unexpected sender identity");
const now = Math.floor(Date.now() / 1000);
const encode = (value) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");
const unsigned = `${encode({ alg: "RS256", typ: "JWT" })}.${encode({
  iss: key.client_email,
  scope: "https://www.googleapis.com/auth/firebase.messaging",
  aud: "https://oauth2.googleapis.com/token",
  iat: now,
  exp: now + 3600,
})}`;
const assertion = `${unsigned}.${createSign("RSA-SHA256").update(unsigned).sign(key.private_key, "base64url")}`;
const auth = await fetch("https://oauth2.googleapis.com/token", {
  method: "POST",
  signal: AbortSignal.timeout(15_000),
  body: new URLSearchParams({
    grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
    assertion,
  }),
});
const token = await auth.json();
if (!auth.ok || typeof token.access_token !== "string")
  throw new Error(`FCM authentication failed: HTTP ${auth.status}`);
const response = await fetch(
  `https://fcm.googleapis.com/v1/projects/${key.project_id}/messages:send`,
  {
    method: "POST",
    signal: AbortSignal.timeout(15_000),
    headers: {
      Authorization: `Bearer ${token.access_token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      validate_only: true,
      message: {
        topic: "winwinback-configuration-validation",
        notification: {
          title: "Win-Win Back",
          body: "Configuration validation only",
        },
      },
    }),
  },
);
if (!response.ok) {
  const result = await response.json();
  const reason = result?.error?.details?.find(
    (detail) => typeof detail.reason === "string",
  )?.reason;
  console.error(
    `FCM validation failed: HTTP ${response.status}${reason ? ` (${String(reason).replace(/[^A-Z_]/g, "")})` : ""}`,
  );
  process.exitCode = 1;
} else
  console.log(
    "FCM validate_only: HTTP 200. Sender permission verified; no message delivered.",
  );
