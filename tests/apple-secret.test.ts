import assert from "node:assert/strict";
import { generateKeyPairSync, verify } from "node:crypto";
import { test } from "node:test";
import { appleClientSecret } from "../src/lib/auth/apple-secret";

test("Apple client secret is a valid short-lived P-256 JWT scoped to its client", () => {
  const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const input = {
    clientId: "vn.winwinback.app.web",
    teamId: "FIXTURETEAM",
    keyId: "FIXTUREKEY",
    privateKey: privateKey.export({ type: "pkcs8", format: "pem" }).toString(),
  };
  const jwt = appleClientSecret(input, 1_000_000);
  const [header, payload, signature] = jwt.split(".");
  assert.deepEqual(JSON.parse(Buffer.from(header, "base64url").toString()), { alg: "ES256", kid: input.keyId });
  assert.deepEqual(JSON.parse(Buffer.from(payload, "base64url").toString()), {
    iss: input.teamId, sub: input.clientId, aud: "https://appleid.apple.com", iat: 1_000_000, exp: 1_000_300,
  });
  assert.equal(verify("sha256", Buffer.from(`${header}.${payload}`), { key: publicKey, dsaEncoding: "ieee-p1363" }, Buffer.from(signature, "base64url")), true);
  assert.equal(appleClientSecret({ ...input, privateKey: input.privateKey.replace(/\n/g, "\\n") }, 1_000_000).split(".").length, 3);
});

test("Apple signing rejects an incompatible EC curve", () => {
  const { privateKey } = generateKeyPairSync("ec", { namedCurve: "secp384r1" });
  assert.throws(() => appleClientSecret({ clientId: "fixture", teamId: "fixture", keyId: "fixture", privateKey: privateKey.export({ type: "pkcs8", format: "pem" }).toString() }), /P-256/);
});
