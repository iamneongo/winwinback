import assert from "node:assert/strict";
import { test } from "node:test";

const base = process.env.MOBILE_TEST_BASE_URL ?? "http://127.0.0.1:3101";

test("customer API returns JSON 401 without redirecting or exposing account data", async () => {
  for (const resource of [
    "overview",
    "account",
    "orders",
    "links",
    "link?code=not-owned",
    "articles",
    "wallet",
    "withdrawal",
    "missions",
    "draw",
    "notifications",
    "notification?id=f2a4711c-1808-49e8-8506-55e6a8f1162c",
    "policies",
  ]) {
    const response = await fetch(`${base}/api/mobile/${resource}`, {
      redirect: "manual",
    });
    assert.equal(response.status, 401, resource);
    assert.match(
      response.headers.get("content-type") ?? "",
      /application\/json/,
    );
    assert.match(response.headers.get("cache-control") ?? "", /no-store/);
    const body = await response.json();
    assert.equal(typeof body.error, "string");
    assert.equal(body.user, undefined);
    assert.equal(response.headers.get("location"), null);
  }
});

test("customer writes reject browser CSRF before evaluating a mutation", async () => {
  for (const resource of ["withdraw", "push-device"]) {
    for (const origin of [
      undefined,
      "https://evil.example",
      "null",
      "winwinback://evil",
    ]) {
      const response = await fetch(`${base}/api/mobile/${resource}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(origin ? { Origin: origin } : {}),
        },
        body: "{}",
      });
      assert.equal(response.status, 403);
    }
    const native = await fetch(`${base}/api/mobile/${resource}`, {
      method: "POST",
      headers: { Origin: "winwinback://", "Content-Type": "application/json" },
      body: "{}",
    });
    assert.equal(native.status, 401);
  }
});

test("push worker cannot be invoked publicly without the cron secret", async () => {
  for (const secret of [undefined, "incorrect-secret"]) {
    for (const method of ["GET", "POST"]) {
      const response = await fetch(`${base}/api/cron/push-notifications`, {
        method,
        headers: secret ? { "x-cron-secret": secret } : {},
      });
      assert.equal(response.status, 401);
    }
  }
});

test("public mobile auth config exposes only the provider availability flag", async () => {
  const response = await fetch(`${base}/api/mobile-config`);
  assert.equal(response.status, 200);
  const config = await response.json();
  assert.deepEqual(Object.keys(config), ["googleEnabled"]);
  assert.equal(typeof config.googleEnabled, "boolean");
});
