import assert from "node:assert/strict";
import { test } from "node:test";
import { validResourceResponse } from "../src/resource-response";

test("account deletion status rejects malformed obligations and balances", () => {
  const valid = { available: true, requestedAt: null, balance: "0", pending: { orders: 0, withdrawals: 0, missions: 0, draws: 0, referrals: 0 } };
  assert.equal(validResourceResponse("account-deletion", valid), true);
  for (const invalid of [{ ...valid, balance: 0 }, { ...valid, pending: null }, { ...valid, pending: { ...valid.pending, orders: -1 } }, { ...valid, pending: { ...valid.pending, draws: 0.5 } }])
    assert.equal(validResourceResponse("account-deletion", invalid), false);
});

test("incomplete and null nested data cannot reach screen renderers", () => {
  for (const resource of [
    "overview",
    "account",
    "wallet",
    "orders",
    "links",
    "articles",
    "link",
    "notifications",
    "notification",
    "missions",
    "withdrawal",
    "policies",
    "draw",
  ])
    for (const malformed of [
      null,
      {},
      { items: null, total: 0, page: 1, pages: 1 },
    ])
      assert.equal(validResourceResponse(resource, malformed), false, resource);
});
test("wallet validates money and rows instead of silently treating malformed data as zero", () => {
  const empty = { items: [], total: 0, page: 1, pages: 1 };
  const wallet = {
    balance: 50000,
    waitingAmount: 0,
    withdrawnAmount: 0,
    minWithdrawal: 50000,
    bankAccount: null,
    transactions: empty,
    withdrawals: empty,
  };
  assert.equal(validResourceResponse("wallet?page=2", wallet), true);
  assert.equal(
    validResourceResponse("wallet", { ...wallet, balance: "50000" }),
    false,
  );
  assert.equal(
    validResourceResponse("wallet", { ...wallet, balance: Infinity }),
    false,
  );
  assert.equal(
    validResourceResponse("wallet", {
      ...wallet,
      transactions: { ...empty, items: [{}] },
    }),
    false,
  );
});
test("valid empty pages and added response fields remain compatible", () => {
  const empty = { items: [], total: 0, page: 1, pages: 1, futureField: true };
  assert.equal(validResourceResponse("orders?status=completed", empty), true);
  assert.equal(
    validResourceResponse("notifications", { ...empty, unreadCount: 0 }),
    true,
  );
  assert.equal(
    validResourceResponse("policies", {
      title: "Bảo mật",
      description: "",
      sections: [],
    }),
    true,
  );
});
