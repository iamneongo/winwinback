import assert from "node:assert/strict";
import { test } from "node:test";
import { createPushGateway, pushMessage } from "../src/lib/mobile/push-gateway";
import { pushErrorDisposition, pushRetryDelay } from "../shared/push";
import { pushTestInput } from "../src/lib/mobile/push-test-input";

test("operator self-tests require a bounded recipient and stable idempotency key", () => {
  assert.deepEqual(
    pushTestInput({
      email: " NTTANTTS@gmail.com ",
      requestId: "2026-12-08-first",
    }),
    { email: "nttantts@gmail.com", requestId: "2026-12-08-first" },
  );
  for (const input of [
    null,
    [],
    {},
    { email: "wrong", requestId: "first" },
    { email: "a@b.test", requestId: "../other" },
    { email: "a@b.test", requestId: "a".repeat(65) },
    { email: `${"a".repeat(255)}@b.test`, requestId: "first" },
  ])
    assert.equal(pushTestInput(input), null);
});
const target = {
  token: "ExpoPushToken[abcdefghijklmno123456]",
  notificationId: "notification-id",
  userId: "recipient-id",
  title: "Đã nhận hoàn tiền",
  body: "Đơn hàng #WWB123 được cộng 25.000đ vào ví.",
};
test("push preview matches the recipient inbox and preserves authenticated tap IDs", () => {
  const message = pushMessage(target);
  assert.deepEqual(message.data, {
    notificationId: "notification-id",
    recipientId: "recipient-id",
  });
  assert.equal(message.channelId, "updates");
  assert.ok(Buffer.byteLength(JSON.stringify(message)) < 4096);
  assert.equal(message.title, target.title);
  assert.equal(message.body, target.body);
});
test("long Unicode previews stay within the provider payload limit", () => {
  const message = pushMessage({
    ...target,
    title: "💚".repeat(200),
    body: "💚".repeat(2000),
  });
  assert.ok(Buffer.byteLength(JSON.stringify(message)) < 4096);
  assert.ok(message.body.endsWith("…"));
  assert.ok(!message.body.includes("\uFFFD"));
  const fallback = pushMessage({ ...target, title: "  ", body: "\n" });
  assert.equal(fallback.title, "Win-Win Back");
  assert.equal(fallback.body, "Mở app để xem chi tiết.");
});
test("gateway sends only to the Expo endpoint and validates ticket acceptance", async () => {
  const gateway = createPushGateway(async (url, options) => {
    assert.equal(url, "https://exp.host/--/api/v2/push/send");
    assert.deepEqual(JSON.parse(String(options?.body)), [pushMessage(target)]);
    assert.equal(
      new Headers(options?.headers).get("Authorization"),
      "Bearer test-key",
    );
    return Response.json({ data: [{ status: "ok", id: "ticket-1" }] });
  }, "test-key");
  assert.deepEqual(await gateway.send(target), {
    status: "ok",
    id: "ticket-1",
  });
});
test("receipt status distinguishes provider delivery, pending and invalid tokens", async () => {
  for (const [data, expected] of [
    [{ "ticket-1": { status: "ok" } }, { status: "ok" }],
    [{}, { status: "error", code: "ReceiptPending" }],
    [
      {
        "ticket-1": {
          status: "error",
          details: { error: "DeviceNotRegistered" },
        },
      },
      { status: "error", code: "DeviceNotRegistered" },
    ],
  ] as const) {
    const gateway = createPushGateway(async (url, options) => {
      assert.equal(url, "https://exp.host/--/api/v2/push/getReceipts");
      assert.deepEqual(JSON.parse(String(options?.body)), {
        ids: ["ticket-1"],
      });
      return Response.json({ data });
    });
    assert.deepEqual(await gateway.receipt("ticket-1"), expected);
  }
});
test("malformed gateway output never marks a notification delivered", async () => {
  for (const response of [
    null,
    {},
    { data: [{}] },
    { data: [{ status: "ok" }] },
    { data: [{ status: "error", details: { error: 42 } }] },
  ]) {
    const gateway = createPushGateway(async () => Response.json(response));
    assert.deepEqual(await gateway.send(target), {
      status: "error",
      code: "InvalidGatewayResponse",
    });
  }
});
test("transient gateway failures retry; credential failures are terminal; expired tokens disable the device", async () => {
  assert.equal(pushErrorDisposition("DeviceNotRegistered"), "disable");
  assert.equal(pushErrorDisposition("InvalidCredentials"), "dead");
  assert.equal(pushErrorDisposition("MessageTooBig"), "dead");
  assert.equal(pushErrorDisposition("MessageRateExceeded"), "retry");
  assert.equal(pushErrorDisposition("ReceiptPending"), "retry");
  assert.ok(pushRetryDelay(2) > pushRetryDelay(1));
  assert.equal(pushRetryDelay(100), 3600);
  const gateway = createPushGateway(
    async () => new Response("busy", { status: 429 }),
  );
  await assert.rejects(gateway.send(target), /PushGatewayUnavailable/);
});
