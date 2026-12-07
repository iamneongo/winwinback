/// <reference types="node" />
import assert from "node:assert/strict";
import { test } from "node:test";
import { notificationDestination } from "../src/notification-destination";

test("a withdrawal correction notification opens the request, including query/hash links", () => {
  const id = "f2a4711c-1808-49e8-8506-55e6a8f1162c";
  assert.deepEqual(
    notificationDestination(`/dashboard/vi/rut-tien/${id}?source=email#form`),
    { name: "Withdrawal", params: { id } },
  );
});
test("related content routes reach settings, support, policies and article/link detail", () => {
  assert.deepEqual(notificationDestination("/dashboard/tai-khoan"), {
    name: "Account",
  });
  assert.deepEqual(notificationDestination("/dashboard/lien-he"), {
    name: "Contact",
  });
  assert.deepEqual(notificationDestination("/dashboard/faq"), {
    name: "Policy",
    params: { kind: "faq" },
  });
  assert.deepEqual(notificationDestination("/dashboard/bai-viet/abc123"), {
    name: "Link",
    params: { code: "abc123" },
  });
});
test("external and unknown destinations stay inside the customer's overview", () => {
  const fallback = { name: "Customer", params: { screen: "Overview" } };
  for (const path of [
    null,
    "https://evil.example/dashboard/vi",
    "//evil.example/dashboard/vi",
    "javascript:alert(1)",
    "/unknown",
  ])
    assert.deepEqual(notificationDestination(path), fallback);
});
