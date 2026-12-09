import assert from "node:assert/strict";
import { createHash, generateKeyPairSync } from "node:crypto";
import { test } from "node:test";
import { exchangeNativeAppleCode, revokeAppleGrant } from "../src/lib/auth/apple-grant";

test("native Apple code exchange binds the grant to the app and nonce before storage", async () => {
  const previous = { ...process.env };
  const { privateKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  process.env.APPLE_TEAM_ID = "FIXTURETEAM";
  process.env.APPLE_KEY_ID = "FIXTUREKEY";
  process.env.APPLE_PRIVATE_KEY = privateKey.export({ type: "pkcs8", format: "pem" }).toString();
  try {
    const nonce = "fixture-nonce";
    const payload = { sub: "apple-subject", aud: "vn.winwinback.app", iss: "https://appleid.apple.com", nonce: createHash("sha256").update(nonce).digest("hex") };
    const token = (claims = payload) => `header.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.signature`;
    let calls = 0;
    const transport: typeof fetch = async (url, init) => {
      calls++;
      assert.equal(url, "https://appleid.apple.com/auth/token");
      assert.equal(init?.redirect, "error");
      assert.equal(init?.method, "POST");
      assert.equal(init?.signal instanceof AbortSignal, true);
      const body = new URLSearchParams(String(init?.body));
      assert.equal(body.get("client_id"), payload.aud);
      assert.equal(body.get("grant_type"), "authorization_code");
      assert.equal(body.get("code"), "one-use-code");
      assert.equal(body.has("client_secret"), true);
      return Response.json({ id_token: token(), refresh_token: "fixture-refresh" });
    };
    assert.deepEqual(await exchangeNativeAppleCode("one-use-code", nonce, transport), {
      subject: payload.sub, idToken: token(), refreshToken: "fixture-refresh", clientId: payload.aud,
    });
    assert.equal(calls, 1);
    for (const changed of [{ aud: "other.app" }, { iss: "https://attacker.invalid" }, { sub: "" }, { nonce: "wrong-nonce" }]) {
      await assert.rejects(exchangeNativeAppleCode("code", nonce, async () => Response.json({ id_token: token({ ...payload, ...changed }), refresh_token: "fixture" })), /INVALID_APPLE_GRANT/);
    }
    await assert.rejects(exchangeNativeAppleCode("code", nonce, async () => new Response(null, { status: 400 })), /APPLE_CODE_EXCHANGE_FAILED/);
    await assert.rejects(exchangeNativeAppleCode("code", nonce, async () => Response.json({ id_token: token(), refresh_token: "" })), /INVALID_APPLE_GRANT/);
    await assert.rejects(exchangeNativeAppleCode("x".repeat(4097), nonce, transport), /INVALID_APPLE_GRANT/);
    assert.equal(calls, 1);

    await revokeAppleGrant({ clientId: payload.aud, refreshToken: "fixture-refresh" }, async (url, init) => {
      assert.equal(url, "https://appleid.apple.com/auth/revoke");
      assert.equal(init?.redirect, "error");
      const body = new URLSearchParams(String(init?.body));
      assert.equal(body.get("token"), "fixture-refresh");
      assert.equal(body.get("token_type_hint"), "refresh_token");
      return new Response(null, { status: 200 });
    });
    await assert.rejects(revokeAppleGrant({ clientId: "other.app", refreshToken: "fixture" }, transport), /INVALID_APPLE_CLIENT/);
    await assert.rejects(revokeAppleGrant({ clientId: payload.aud, refreshToken: "fixture" }, async () => new Response(null, { status: 503 })), /APPLE_REVOKE_FAILED/);
  } finally {
    for (const key of ["APPLE_TEAM_ID", "APPLE_KEY_ID", "APPLE_PRIVATE_KEY"]) {
      if (previous[key] === undefined) delete process.env[key]; else process.env[key] = previous[key];
    }
  }
});
