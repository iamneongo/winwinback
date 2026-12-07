/// <reference types="node" />
import assert from "node:assert/strict";
import { test } from "node:test";
import { ResourceStore } from "../src/resource-store";

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: Error) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}
test("headers and screens share one in-flight read; quick tab returns reuse fresh data", async () => {
  let calls = 0,
    time = 1000;
  const result = deferred<unknown>();
  const store = new ResourceStore(
    () => {
      calls++;
      return result.promise;
    },
    () => time,
  );
  const first = store.fetch("notifications");
  const second = store.fetch("notifications");
  assert.equal(first, second);
  result.resolve({ unread: 3 });
  await first;
  await store.fetch("notifications");
  assert.equal(calls, 1);
  time += 15001;
  await store.fetch("notifications");
  assert.equal(calls, 2);
});
test("pull to refresh bypasses freshness and keeps visible content while fetching", async () => {
  let next = Promise.resolve<unknown>({ balance: 100 });
  const store = new ResourceStore(() => next);
  await store.fetch("wallet");
  const result = deferred<unknown>();
  next = result.promise;
  const refresh = store.fetch("wallet", true);
  assert.deepEqual(store.read("wallet").data, { balance: 100 });
  assert.equal(store.read("wallet").loading, true);
  result.resolve({ balance: 200 });
  await refresh;
  assert.deepEqual(store.read("wallet").data, { balance: 200 });
});
test("a refresh failure preserves content and retry clears the error", async () => {
  let fail = false;
  const store = new ResourceStore(async () => {
    if (fail) throw new Error("offline");
    return [1];
  });
  await store.fetch("orders");
  fail = true;
  await store.fetch("orders", true);
  assert.deepEqual(store.read("orders").data, [1]);
  assert.equal(store.read("orders").error, "offline");
  assert.equal(store.read("orders").loading, false);
  fail = false;
  await store.fetch("orders", true);
  assert.equal(store.read("orders").error, null);
});
test("out-of-order filter responses cannot overwrite another filter's data", async () => {
  const old = deferred<unknown>(),
    current = deferred<unknown>();
  const store = new ResourceStore((path) =>
    path.includes("shopee") ? old.promise : current.promise,
  );
  const a = store.fetch("orders?platform=shopee"),
    b = store.fetch("orders?platform=tiktok");
  current.resolve(["tiktok"]);
  await b;
  old.resolve(["shopee"]);
  await a;
  assert.deepEqual(store.read("orders?platform=tiktok").data, ["tiktok"]);
});
test("writes invalidate fresh cached reads", async () => {
  let calls = 0;
  const store = new ResourceStore(async () => ++calls);
  await store.fetch("wallet");
  store.invalidate();
  await store.fetch("wallet");
  assert.equal(calls, 2);
  assert.equal(store.read("wallet").data, 2);
});
test("a write during an active read causes one follow-up read", async () => {
  let calls = 0;
  const old = deferred<unknown>();
  const store = new ResourceStore(async () =>
    ++calls === 1 ? old.promise : "after-write",
  );
  const unsubscribe = store.subscribe("wallet", () => {});
  const request = store.fetch("wallet");
  await Promise.resolve();
  store.invalidate();
  old.resolve("before-write");
  await request;
  await store.fetch("wallet");
  assert.equal(calls, 2);
  assert.equal(store.read("wallet").data, "after-write");
  unsubscribe();
});
test("sign-out aborts old reads and a new user's cache starts empty", async () => {
  const result = deferred<unknown>();
  let signal: AbortSignal | undefined;
  const store = new ResourceStore((_path, requestSignal) => {
    signal = requestSignal;
    return result.promise;
  });
  const request = store.fetch("wallet");
  await Promise.resolve();
  store.dispose();
  assert.equal(signal?.aborted, true);
  result.resolve({ privateBalance: 100 });
  await request;
  const nextUser = new ResourceStore(async () => ({ privateBalance: 0 }));
  assert.equal(nextUser.read("wallet").data, null);
});
