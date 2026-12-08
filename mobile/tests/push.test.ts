/// <reference types="node" />
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  pushNotificationId,
  expoPushTokenPattern,
  installationKeyPattern,
} from "../../shared/push";
const id = "f2a4711c-1808-49e8-8506-55e6a8f1162c";
test("notification taps are ignored after switching accounts and for malformed payloads", () => {
  assert.equal(
    pushNotificationId({ notificationId: id, recipientId: "alice" }, "alice"),
    id,
  );
  assert.equal(
    pushNotificationId({ notificationId: id, recipientId: "alice" }, "bob"),
    null,
  );
  for (const data of [
    undefined,
    {},
    { recipientId: "alice", notificationId: "../../admin" },
    { recipientId: "alice", notificationId: "https://evil.test" },
  ]) {
    assert.equal(pushNotificationId(data, "alice"), null);
  }
});
test("device registration accepts Expo token forms and rejects oversized or injected tokens", () => {
  assert.ok(expoPushTokenPattern.test("ExpoPushToken[abcdefghijklmno123456]"));
  assert.ok(
    expoPushTokenPattern.test("ExponentPushToken[abcdefghijklmno123456]"),
  );
  assert.ok(!expoPushTokenPattern.test("ExpoPushToken[foo]\nother"));
  assert.ok(!expoPushTokenPattern.test(`ExpoPushToken[${"a".repeat(201)}]`));
  assert.ok(installationKeyPattern.test(id + id));
  assert.ok(!installationKeyPattern.test(id));
});
