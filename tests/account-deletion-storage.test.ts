import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { randomBytes, randomUUID } from "node:crypto";
import { Client } from "pg";
import { accountDeletionSchemaSql } from "../src/lib/account-deletion/schema";
import { completeAccountDeletion, confirmDeletionCode, sendDeletionCode } from "../src/lib/account-deletion/service";
import { openPrivate, sealPrivate } from "../src/lib/account-deletion/crypto";

// Session state must NEVER use a transaction pooler. A dedicated direct Neon
// connection and a unique schema isolate every write; public is excluded from
// search_path so a missing fixture table fails instead of touching production.
const connection = new URL(process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? "postgres://invalid/invalid");
if (connection.hostname.endsWith(".neon.tech")) connection.hostname = connection.hostname.replace("-pooler.", ".");
if (connection.hostname.includes("-pooler.")) throw new Error("Use a direct database URL for storage tests");
const fixtureSchema = `wwb_deletion_test_${randomUUID().replaceAll("-", "")}`;
const client = new Client({ connectionString: connection.toString(), connectionTimeoutMillis: 8000 });
before(async () => {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required for isolated storage tests");
  process.env.ACCOUNT_DELETION_ENABLED = "true";
  process.env.ACCOUNT_RETENTION_KEY = randomBytes(32).toString("base64");
  process.env.BETTER_AUTH_SECRET = randomBytes(32).toString("hex");
  await client.connect();
  await client.query(`CREATE SCHEMA ${fixtureSchema}`);
  await client.query(`SET search_path TO ${fixtureSchema},pg_catalog`);
  assert.equal((await client.query("SELECT current_schema() AS name")).rows[0].name, fixtureSchema);
  for (const table of ["users", "sessions", "accounts", "bank_accounts", "notifications", "mobile_push_devices", "affiliate_links", "link_clicks", "contact_messages", "verifications", "mission_claims", "withdrawals", "wallet_transactions", "orders", "lucky_draw_tickets", "lucky_draw_periods", "referral_rewards"])
    await client.query(`CREATE TABLE ${table} (LIKE public.${table} INCLUDING ALL)`);
  await client.query(accountDeletionSchemaSql);
});
after(async () => {
  try {
    assert.match(fixtureSchema, /^wwb_deletion_test_[a-f0-9]{32}$/);
    await client.query(`DROP SCHEMA IF EXISTS ${fixtureSchema} CASCADE`);
  } finally { await client.end(); }
});

async function user(balance = 0) {
  const id = randomUUID();
  await client.query("INSERT INTO users(id,email,name,email_verified,balance) VALUES($1,$2,'Fixture customer',true,$3)", [id, `${id}@example.invalid`, balance]);
  return id;
}
async function request(id: string) {
  await client.query("INSERT INTO account_deletion_requests(user_id,requested_at) VALUES($1,now())", [id]);
}
async function count(table: string, id: string) {
  return Number((await client.query(`SELECT count(*) AS count FROM ${table} WHERE user_id=$1`, [id])).rows[0].count);
}

test("closing one account preserves ledger totals, encrypts evidence and leaves another account untouched", async () => {
  const id = await user(); const other = await user(1234); const orderId = randomUUID();
  await client.query("INSERT INTO orders(id,user_id,platform,external_order_id,product_name,status,cashback_amount,cashback_credited_at) VALUES($1,$2,'shopee',$3,'Fixture item','completed',10000,now())", [orderId, id, randomUUID()]);
  await client.query("INSERT INTO wallet_transactions(user_id,type,amount,balance_after,order_id,note) VALUES($1,'cashback',10000,10000,$2,'Private financial note'),($1,'withdrawal',-10000,0,NULL,'Paid withdrawal')", [id, orderId]);
  await client.query("INSERT INTO withdrawals(user_id,amount,status,bank_name,bank_account,account_holder,processed_at) VALUES($1,10000,'paid','Fixture bank','fixture-private-bank','Fixture holder',now())", [id]);
  await client.query("INSERT INTO bank_accounts(user_id,bank_name,bank_account,account_holder) VALUES($1,'Fixture bank','fixture-private-bank','Fixture holder')", [id]);
  await client.query("INSERT INTO sessions(user_id,token,expires_at) VALUES($1,$2,now()+interval '1 day')", [id, randomUUID()]);
  await client.query("INSERT INTO accounts(user_id,provider_id,account_id) VALUES($1::uuid,'credential',$1::text)", [id]);
  await request(id);
  assert.equal(await completeAccountDeletion(client, id, async () => { throw new Error("Unexpected Apple transport"); }), true);
  const closed = (await client.query("SELECT * FROM users WHERE id=$1", [id])).rows[0];
  assert.ok(closed.deleted_at); assert.equal(closed.name, "Tài khoản đã xóa"); assert.match(closed.email, /@winwinback\.invalid$/);
  assert.equal(await count("wallet_transactions", id), 2);
  assert.equal((await client.query("SELECT sum(amount)::text AS total FROM wallet_transactions WHERE user_id=$1", [id])).rows[0].total, "0");
  assert.equal(await count("orders", id), 1);
  assert.equal(await count("sessions", id), 0); assert.equal(await count("accounts", id), 0); assert.equal(await count("bank_accounts", id), 0);
  const archive = (await client.query("SELECT payload FROM account_retention_archives WHERE subject_id=$1", [id])).rows[0].payload;
  assert.equal(archive.includes("fixture-private-bank"), false);
  const decoded = openPrivate(archive, `retention:${id}`) as { withdrawals: { bank_account: string }[] };
  assert.equal(decoded.withdrawals[0].bank_account, "fixture-private-bank");
  assert.equal((await client.query("SELECT bank_account FROM withdrawals WHERE user_id=$1", [id])).rows[0].bank_account, "[Đã xóa]");
  assert.equal((await client.query("SELECT balance::text FROM users WHERE id=$1", [other])).rows[0].balance, "1234");
  assert.equal((await client.query("SELECT name FROM users WHERE id=$1", [other])).rows[0].name, "Fixture customer");
  await assert.rejects(client.query("INSERT INTO sessions(user_id,token,expires_at) VALUES($1,$2,now()+interval '1 day')", [id, randomUUID()]), /ACCOUNT_CLOSED/);
  await assert.rejects(client.query("INSERT INTO accounts(user_id,provider_id,account_id) VALUES($1,'google',$2)", [id, randomUUID()]), /ACCOUNT_CLOSED/);
  await assert.rejects(client.query("UPDATE users SET balance=1 WHERE id=$1", [id]), /ACCOUNT_CLOSED/);
  await assert.rejects(client.query("UPDATE users SET name='Stale OAuth profile',image='https://example.invalid/avatar' WHERE id=$1", [id]), /ACCOUNT_CLOSED/);
  const notice = (await client.query("SELECT id,payload FROM account_deletion_emails ORDER BY next_attempt_at DESC LIMIT 1")).rows[0];
  assert.deepEqual(openPrivate(notice.payload, `deletion-email:${notice.id}`), { email: `${id}@example.invalid` });
});

test("an outstanding balance or order keeps the request pending without deleting personal data", async () => {
  const balanceId = await user(1); await request(balanceId);
  assert.equal(await completeAccountDeletion(client, balanceId), false);
  const orderId = await user(); await request(orderId);
  await client.query("INSERT INTO orders(user_id,platform,external_order_id,product_name) VALUES($1,'tiktok',$2,'Fixture pending item')", [orderId, randomUUID()]);
  assert.equal(await completeAccountDeletion(client, orderId), false);
  for (const id of [balanceId, orderId]) {
    assert.equal((await client.query("SELECT deleted_at FROM users WHERE id=$1", [id])).rows[0].deleted_at, null);
    assert.equal(await count("account_deletion_requests", id), 1);
  }
});

test("Apple revocation failure rolls back every local purge and is safely retryable", async () => {
  const id = await user(); const subject = randomUUID(); await request(id);
  await client.query("INSERT INTO accounts(user_id,provider_id,account_id) VALUES($1,'apple',$2)", [id, subject]);
  await client.query("INSERT INTO apple_revocation_grants(subject,payload) VALUES($1,$2)", [subject, sealPrivate({ refreshToken: "fixture-token", clientId: "vn.winwinback.app" }, `apple:${subject}`)]);
  await assert.rejects(completeAccountDeletion(client, id, async () => { throw new Error("APPLE_REVOKE_FAILED"); }), /APPLE_REVOKE_FAILED/);
  assert.equal(await count("accounts", id), 1);
  assert.equal((await client.query("SELECT deleted_at FROM users WHERE id=$1", [id])).rows[0].deleted_at, null);
  assert.equal(await completeAccountDeletion(client, id, async grant => { assert.equal(grant.refreshToken, "fixture-token"); }), true);
  assert.equal((await client.query("SELECT count(*)::int AS n FROM apple_revocation_grants WHERE subject=$1", [subject])).rows[0].n, 0);
});

test("email codes are hashed, rate limited, bound to one account and capped at five failed attempts", async () => {
  const id = await user(); let code = ""; let emails = 0;
  await sendDeletionCode(client, id, async mail => {
    emails++; code = /<strong>(\d{6})<\/strong>/.exec(mail.html)?.[1] ?? ""; return true;
  });
  assert.match(code, /^\d{6}$/); assert.equal(emails, 1);
  const row = (await client.query("SELECT otp_hash FROM account_deletion_requests WHERE user_id=$1", [id])).rows[0];
  assert.equal(row.otp_hash.length, 64); assert.notEqual(row.otp_hash, code);
  await assert.rejects(sendDeletionCode(client, id, async () => { throw new Error("Unexpected delivery"); }), /DELETION_RATE_LIMIT/);
  const other = await user(); await assert.rejects(confirmDeletionCode(client, other, code), /INVALID_DELETION_CODE/);
  const incorrect = code === "000000" ? "111111" : "000000";
  for (let attempt = 0; attempt < 5; attempt++) await assert.rejects(confirmDeletionCode(client, id, incorrect), /INVALID_DELETION_CODE/);
  await assert.rejects(confirmDeletionCode(client, id, code), /INVALID_DELETION_CODE/);
  assert.equal((await client.query("SELECT attempts FROM account_deletion_requests WHERE user_id=$1", [id])).rows[0].attempts, 5);
  await client.query("UPDATE account_deletion_requests SET sent_at=now()-interval '61 seconds' WHERE user_id=$1", [id]);
  await sendDeletionCode(client, id, async mail => { code = /<strong>(\d{6})<\/strong>/.exec(mail.html)![1]; return true; });
  await confirmDeletionCode(client, id, code);
  assert.ok((await client.query("SELECT requested_at,otp_hash FROM account_deletion_requests WHERE user_id=$1", [id])).rows[0].requested_at);
  await assert.rejects(confirmDeletionCode(client, id, code), /INVALID_DELETION_CODE/);
});
