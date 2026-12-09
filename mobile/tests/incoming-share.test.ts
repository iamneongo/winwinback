import assert from "node:assert/strict";
import { test } from "node:test";
import { IncomingShareInbox, isIncomingShareUrl, restoreSharedProduct, sharedProductUrl } from "../src/incoming-share";

test("extracts Shopee and TikTok links from real-shaped share messages without fetching", () => {
  assert.equal(sharedProductUrl([{ shareType: "text", value: "Mua sản phẩm này nhé 🛍️ https://s.shopee.vn/abc123?share_channel_code=1" }]), "https://s.shopee.vn/abc123?share_channel_code=1");
  assert.equal(sharedProductUrl([{ shareType: "url", value: "https://vt.tiktok.com/ZS123/" }]), "https://vt.tiktok.com/ZS123/");
  assert.equal(sharedProductUrl([{ value: "Xem tại (https://www.tiktok.com/view/product/12345678)." }]), "https://www.tiktok.com/view/product/12345678");
  assert.equal(sharedProductUrl([{ value: "https://example.com/help Link mua: https://vn.shp.ee/AbC" }]), "https://vn.shp.ee/AbC");
});

test("rejects unsupported files, host spoofing, credentials, schemes and oversized text", () => {
  for (const value of ["https://shopee.vn.evil.test/product/1", "https://evilshopee.vn/x", "https://user:pass@shopee.vn/p", "javascript:alert(1)", "file:///shopee.vn/p", "https://shopee.vn:8888/p", "x".repeat(16_385)])
    assert.equal(sharedProductUrl([{ value }]), null);
  assert.equal(sharedProductUrl([{ shareType: "image", value: "https://shopee.vn/image.png" }]), null);
  assert.equal(sharedProductUrl([]), null);
});

test("a pending share survives reads/login and can be taken only once", () => {
  let clears = 0;
  const inbox = new IncomingShareInbox(() => { clears++; });
  const raw = [{ value: "https://s.shopee.vn/first" }];
  inbox.receive(raw);
  const first = inbox.read()!;
  inbox.receive(raw); // launch + URL + foreground notifications for one share
  assert.equal(inbox.read(), first);
  assert.equal(clears, 0); // still available to a login flow
  assert.equal(inbox.take(first.id), first);
  assert.equal(inbox.take(first.id), null);
  assert.equal(clears, 1);
  assert.equal(inbox.read(), null);
  inbox.receive(raw); // a later explicit share of the same product is allowed
  assert.notEqual(inbox.read()!.id, first.id);
});

test("newer shares replace pending content and stale consumers cannot clear them", () => {
  const inbox = new IncomingShareInbox(() => {});
  inbox.receive([{ value: "https://shopee.vn/first" }]);
  const first = inbox.read()!;
  inbox.receive([{ value: "https://vt.tiktok.com/second" }]);
  assert.equal(inbox.take(first.id), null);
  assert.equal(inbox.read()!.url, "https://vt.tiktok.com/second");
  inbox.receive([{ value: "No supported product here" }]);
  assert.equal(inbox.read()!.url, null);
  assert.ok(inbox.read()!.error);
});

test("native cleanup failure cannot replay a consumed share on foreground", () => {
  const inbox = new IncomingShareInbox(() => { throw new Error("native cleanup failed"); });
  const raw = [{ value: "https://shopee.vn/product/123/456" }];
  inbox.receive(raw);
  assert.equal(inbox.take(inbox.read()!.id)!.url, null);
  inbox.receive(raw);
  assert.equal(inbox.read(), null);
});

test("restores a fresh pending product after an auth process restart, rejecting stale or forged data", () => {
  const now = 1_000_000_000;
  assert.deepEqual(restoreSharedProduct(JSON.stringify({ url: "https://s.shopee.vn/abc", savedAt: now - 1000 }), now), [{ shareType: "url", value: "https://s.shopee.vn/abc" }]);
  for (const saved of ["broken", "null", JSON.stringify({ url: "https://evil.test/", savedAt: now }), JSON.stringify({ url: "https://shopee.vn/abc", savedAt: now + 1 }), JSON.stringify({ url: "https://shopee.vn/abc", savedAt: now - 86_400_001 })])
    assert.equal(restoreSharedProduct(saved, now), null);
});

test("intercepts only the incoming share route and leaves OAuth and push routes alone", () => {
  assert.equal(isIncomingShareUrl("winwinback://expo-sharing"), true);
  for (const url of [null, "invalid", "winwinback://reset-password?token=abc", "winwinback://dashboard/vi", "https://example.com/expo-sharing"])
    assert.equal(isIncomingShareUrl(url), false);
});
