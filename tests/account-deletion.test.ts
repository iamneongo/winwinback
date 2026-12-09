import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { test } from "node:test";
import { financialRetentionUntil, openPrivate, sealPrivate } from "../src/lib/account-deletion/crypto";
import { deletionReady, type DeletionObligations } from "../src/lib/account-deletion/queries";

test("private records are authenticated, randomized, and bound to subject/purpose", () => {
  const key = randomBytes(32);
  const value = { bankAccount: "fixture-private-account", amount: "9007199254740993" };
  const encrypted = sealPrivate(value, "retention:fixture-a", key);
  assert.equal(encrypted.includes(value.bankAccount), false);
  assert.notEqual(encrypted, sealPrivate(value, "retention:fixture-a", key));
  assert.deepEqual(openPrivate(encrypted, "retention:fixture-a", key), value);
  assert.throws(() => openPrivate(encrypted, "retention:fixture-b", key));
  assert.throws(() => openPrivate(encrypted, "retention:fixture-a", randomBytes(32)));
  const parts = encrypted.split("."); parts[3] = Buffer.from("tampered").toString("base64url");
  assert.throws(() => openPrivate(parts.join("."), "retention:fixture-a", key));
});

test("retention uses the end of the financial year in Vietnam, not account closure", () => {
  assert.equal(financialRetentionUntil([new Date("2025-12-31T18:00:00Z")]).toISOString(), "2036-12-31T17:00:00.000Z");
  assert.equal(financialRetentionUntil([new Date("2020-06-01"), new Date("2022-06-01")]).toISOString(), "2032-12-31T17:00:00.000Z");
  assert.throws(() => financialRetentionUntil([]));
  assert.throws(() => financialRetentionUntil([new Date("invalid")]));
});

test("deletion never forfeits money, pending rewards or a privileged account", () => {
  const ready: DeletionObligations = { balance: "0", orders: 0, withdrawals: 0, missions: 0, draws: 0, referrals: 0, role: "user", deleted_at: null };
  assert.equal(deletionReady(ready), true);
  for (const field of ["orders", "withdrawals", "missions", "draws", "referrals"])
    assert.equal(deletionReady({ ...ready, [field]: 1 }), false);
  for (const balance of ["1", "-1", "NaN", "9007199254740993"])
    assert.equal(deletionReady({ ...ready, balance }), false);
  assert.equal(deletionReady({ ...ready, role: "admin" }), false);
  assert.equal(deletionReady({ ...ready, deleted_at: new Date() }), false);
});
