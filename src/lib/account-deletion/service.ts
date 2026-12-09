import { Client, type ClientBase } from "pg";
import { createHmac, randomInt, randomUUID, timingSafeEqual } from "node:crypto";
import { openPrivate, sealPrivate, financialRetentionUntil, retentionKey } from "./crypto";
import { deletionObligationsSql, deletionReady, purgeAccountPersonalDataSql, type DeletionObligations } from "./queries";
import { revokeAppleGrant } from "../auth/apple-grant";
import { sendEmail, emailLayout } from "../email";
import type { AccountDeletionStatus } from "../../../shared/account-deletion";

export function deletionConfigured() {
  if (process.env.ACCOUNT_DELETION_ENABLED !== "true") return false;
  try { retentionKey(); return true; } catch { return false; }
}

export async function withDeletionClient<T>(operation: (client: Client) => Promise<T>) {
  const client = new Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 8000, query_timeout: 15_000 });
  try { await client.connect(); return await operation(client); }
  finally { await client.end().catch(() => {}); }
}

export async function deletionStatus(client: ClientBase, userId: string): Promise<AccountDeletionStatus> {
  const { rows: [row] } = await client.query<DeletionObligations>(deletionObligationsSql, [userId]);
  if (!row || row.deleted_at) throw new Error("ACCOUNT_CLOSED");
  const { rows: [request] } = await client.query<{ requested_at: Date | null }>("SELECT requested_at FROM account_deletion_requests WHERE user_id=$1", [userId]);
  return {
    available: deletionConfigured() && row.role === "user",
    requestedAt: request?.requested_at?.toISOString() ?? null,
    balance: row.balance,
    pending: { orders: row.orders, withdrawals: row.withdrawals, missions: row.missions, draws: row.draws, referrals: row.referrals },
  };
}

function otpHash(userId: string, code: string) {
  if (!process.env.BETTER_AUTH_SECRET) throw new Error("AUTH_NOT_CONFIGURED");
  return createHmac("sha256", process.env.BETTER_AUTH_SECRET).update(`delete:${userId}:${code}`).digest("hex");
}

export async function sendDeletionCode(client: ClientBase, userId: string, deliver = sendEmail) {
  if (!deletionConfigured()) throw new Error("DELETION_NOT_CONFIGURED");
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  let email: string;
  await client.query("BEGIN");
  try {
    const { rows: [user] } = await client.query<{ email: string; role: string; email_verified: boolean; deleted_at: Date | null }>("SELECT email,role,email_verified,deleted_at FROM users WHERE id=$1 FOR UPDATE", [userId]);
    if (!user || user.deleted_at || user.role !== "user" || !user.email_verified) throw new Error("DELETION_NOT_ALLOWED");
    await client.query("INSERT INTO account_deletion_requests(user_id) VALUES($1) ON CONFLICT DO NOTHING", [userId]);
    const { rows: [request] } = await client.query<{ permitted: boolean }>(`SELECT (sent_at IS NULL OR sent_at<now()-interval '60 seconds') AND (send_window IS NULL OR send_window<now()-interval '1 hour' OR send_count<5) AS permitted FROM account_deletion_requests WHERE user_id=$1 FOR UPDATE`, [userId]);
    if (!request.permitted) throw new Error("DELETION_RATE_LIMIT");
    await client.query(`UPDATE account_deletion_requests SET otp_hash=$2,otp_expires_at=now()+interval '10 minutes',attempts=0,
      send_count=CASE WHEN send_window IS NULL OR send_window<now()-interval '1 hour' THEN 1 ELSE send_count+1 END,
      send_window=CASE WHEN send_window IS NULL OR send_window<now()-interval '1 hour' THEN now() ELSE send_window END,
      sent_at=now(),updated_at=now() WHERE user_id=$1`, [userId, otpHash(userId, code)]);
    email = user.email;
    await client.query("COMMIT");
  } catch (error) { await client.query("ROLLBACK"); throw error; }
  const sent = await deliver({ to: email, subject: "Xác nhận xóa tài khoản — Win-Win Back", html: emailLayout("Xác nhận xóa tài khoản", `Mã xác nhận của bạn là <strong>${code}</strong>. Mã có hiệu lực 10 phút. Chỉ nhập mã trong Win-Win Back nếu chính bạn yêu cầu xóa tài khoản. Nếu không phải bạn, hãy bỏ qua email này.`) });
  if (!sent) {
    await client.query("UPDATE account_deletion_requests SET otp_hash=NULL,otp_expires_at=NULL WHERE user_id=$1 AND otp_hash=$2", [userId, otpHash(userId, code)]);
    throw new Error("DELETION_EMAIL_FAILED");
  }
}

export async function confirmDeletionCode(client: ClientBase, userId: string, code: string) {
  if (!/^\d{6}$/.test(code)) throw new Error("INVALID_DELETION_CODE");
  await client.query("BEGIN");
  try {
    const { rows: [request] } = await client.query<{ otp_hash: string | null; valid: boolean; attempts: number }>("SELECT otp_hash,otp_expires_at>now() AS valid,attempts FROM account_deletion_requests WHERE user_id=$1 FOR UPDATE", [userId]);
    if (!request?.otp_hash || !request.valid || request.attempts >= 5) throw new Error("INVALID_DELETION_CODE");
    const expected = Buffer.from(request.otp_hash, "hex");
    const supplied = Buffer.from(otpHash(userId, code), "hex");
    if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) {
      await client.query("UPDATE account_deletion_requests SET attempts=attempts+1 WHERE user_id=$1", [userId]);
      await client.query("COMMIT");
      throw new Error("INVALID_DELETION_CODE");
    }
    await client.query("UPDATE account_deletion_requests SET requested_at=now(),otp_hash=NULL,otp_expires_at=NULL,updated_at=now() WHERE user_id=$1", [userId]);
    await client.query("COMMIT");
  } catch (error) { await client.query("ROLLBACK").catch(() => {}); throw error; }
}

type FinancialRecord = { created_at?: string; requested_at?: string; processed_at?: string | null; ordered_at?: string };

/** Anonymize only after obligations settle. Ledger rows, balances and prize-fund
 * aggregates remain intact; auth/profile/bank/proof data is purged atomically. */
export async function completeAccountDeletion(client: ClientBase, userId: string, revoke = revokeAppleGrant): Promise<boolean> {
  await client.query("BEGIN");
  try {
    const { rows: [request] } = await client.query("SELECT user_id FROM account_deletion_requests WHERE user_id=$1 AND requested_at IS NOT NULL FOR UPDATE SKIP LOCKED", [userId]);
    if (!request) { await client.query("ROLLBACK"); return false; }
    const { rows: [user] } = await client.query<{ email: string }>("SELECT email FROM users WHERE id=$1 AND deleted_at IS NULL FOR UPDATE", [userId]);
    const { rows: [obligations] } = await client.query<DeletionObligations>(deletionObligationsSql, [userId]);
    if (!user || !obligations || !deletionReady(obligations)) { await client.query("ROLLBACK"); return false; }
    const { rows: appleAccounts } = await client.query<{ account_id: string }>("SELECT account_id FROM accounts WHERE user_id=$1 AND provider_id='apple'", [userId]);
    for (const account of appleAccounts) {
      const { rows: [stored] } = await client.query<{ payload: string }>("SELECT payload FROM apple_revocation_grants WHERE subject=$1 FOR UPDATE", [account.account_id]);
      if (!stored) throw new Error("APPLE_REAUTH_REQUIRED");
      const grant = openPrivate(stored.payload, `apple:${account.account_id}`) as { refreshToken?: unknown; clientId?: unknown };
      if (typeof grant.refreshToken !== "string" || typeof grant.clientId !== "string") throw new Error("INVALID_APPLE_GRANT");
      await revoke({ refreshToken: grant.refreshToken, clientId: grant.clientId });
    }
    const records: Record<string, FinancialRecord[]> = {};
    for (const [name, query] of [
      ["ledger", "SELECT * FROM wallet_transactions WHERE user_id=$1 ORDER BY created_at,id"],
      ["withdrawals", "SELECT id,user_id,amount,status,bank_name,bank_account,account_holder,requested_at,processed_at FROM withdrawals WHERE user_id=$1 ORDER BY requested_at,id"],
      ["orders", "SELECT id,user_id,external_order_id,platform,order_amount,commission_amount,cashback_amount,status,cashback_credited_at,ordered_at,created_at FROM orders WHERE user_id=$1 AND (cashback_credited_at IS NOT NULL OR id IN(SELECT order_id FROM wallet_transactions WHERE user_id=$1)) ORDER BY created_at,id"],
      ["rewards", "SELECT id,user_id,mission_key,status,reward,created_at,processed_at FROM mission_claims WHERE user_id=$1 AND status='approved' AND reward>0 ORDER BY created_at,id"],
      ["referrals", "SELECT * FROM referral_rewards WHERE referred_user_id=$1 OR referrer_user_id=$1 ORDER BY created_at"],
    ]) records[name] = (await client.query(query, [userId])).rows;
    const dates = Object.values(records).flat().flatMap(record => [record.created_at, record.requested_at, record.processed_at, record.ordered_at].filter((value): value is string => !!value).map(value => new Date(value)));
    if (dates.length) await client.query("INSERT INTO account_retention_archives(subject_id,payload,retain_until) VALUES($1,$2,$3)", [userId, sealPrivate(records, `retention:${userId}`), financialRetentionUntil(dates)]);
    // Completion notice retains only its encrypted delivery address for 7 days.
    const emailId = randomUUID();
    await client.query("INSERT INTO account_deletion_emails(id,payload) VALUES($1,$2)", [emailId, sealPrivate({ email: user.email }, `deletion-email:${emailId}`)]);
    for (const query of purgeAccountPersonalDataSql) await client.query(query, [userId]);
    for (const account of appleAccounts) await client.query("DELETE FROM apple_revocation_grants WHERE subject=$1", [account.account_id]);
    await client.query("COMMIT");
    return true;
  } catch (error) { await client.query("ROLLBACK").catch(() => {}); throw error; }
}

export async function processAccountDeletions() {
  if (!deletionConfigured()) return;
  await withDeletionClient(async client => {
    const { rows } = await client.query<{ user_id: string }>("SELECT user_id FROM account_deletion_requests WHERE requested_at IS NOT NULL ORDER BY requested_at LIMIT 10");
    for (const row of rows) await completeAccountDeletion(client, row.user_id).catch(() => console.error("[account-deletion] Completion deferred; details redacted"));
    // Purge expired private evidence. Live, anonymized ledger rows remain for
    // aggregate integrity; external marketplace identifiers are anonymized too.
    await client.query("BEGIN");
    try {
      const { rows: expired } = await client.query<{ subject_id: string }>("SELECT subject_id FROM account_retention_archives WHERE retain_until<=now() FOR UPDATE SKIP LOCKED LIMIT 10");
      for (const row of expired) {
        await client.query("UPDATE orders SET external_order_id='deleted:'||id::text WHERE user_id=$1", [row.subject_id]);
        await client.query("DELETE FROM account_retention_archives WHERE subject_id=$1", [row.subject_id]);
      }
      await client.query("DELETE FROM account_deletion_emails WHERE expires_at<=now()");
      await client.query("DELETE FROM account_deletion_requests WHERE requested_at IS NULL AND updated_at<now()-interval '1 day'");
      await client.query("COMMIT");
    } catch (error) { await client.query("ROLLBACK"); throw error; }
    const { rows: emails } = await client.query<{ id: string; payload: string }>(`UPDATE account_deletion_emails SET attempts=attempts+1,next_attempt_at=now()+interval '1 hour'
      WHERE id IN(SELECT id FROM account_deletion_emails WHERE next_attempt_at<=now() AND expires_at>now() ORDER BY next_attempt_at FOR UPDATE SKIP LOCKED LIMIT 10)
      RETURNING id,payload`);
    for (const row of emails) {
      const recipient = openPrivate(row.payload, `deletion-email:${row.id}`) as { email?: unknown };
      if (typeof recipient.email !== "string") continue;
      const sent = await sendEmail({ to: recipient.email, subject: "Tài khoản đã được xóa — Win-Win Back", html: emailLayout("Đã xóa tài khoản", "Thông tin đăng nhập, hồ sơ cá nhân, tài khoản ngân hàng đã lưu và bằng chứng nhiệm vụ của bạn đã được xóa. Các chứng từ giao dịch cần lưu theo quy định được tách riêng, mã hóa và chỉ sử dụng để đối soát hoặc thực hiện nghĩa vụ pháp lý.") });
      if (sent) await client.query("DELETE FROM account_deletion_emails WHERE id=$1", [row.id]);
    }
    const { rows: orphans } = await client.query<{ subject: string; payload: string }>(`SELECT subject,payload FROM apple_revocation_grants g WHERE updated_at<now()-interval '7 days'
      AND NOT EXISTS(SELECT 1 FROM accounts a WHERE a.provider_id='apple' AND a.account_id=g.subject) LIMIT 5`);
    for (const row of orphans) {
      const grant = openPrivate(row.payload, `apple:${row.subject}`) as { refreshToken?: unknown; clientId?: unknown };
      if (typeof grant.refreshToken !== "string" || typeof grant.clientId !== "string") continue;
      try {
        await revokeAppleGrant({ refreshToken: grant.refreshToken, clientId: grant.clientId });
        await client.query("DELETE FROM apple_revocation_grants WHERE subject=$1 AND payload=$2", [row.subject, row.payload]);
      } catch { console.error("[account-deletion] Orphan revocation deferred; details redacted"); }
    }
  });
}

export function startAccountDeletionWorker() {
  const state = globalThis as typeof globalThis & { accountDeletionWorkerStarted?: boolean };
  if (state.accountDeletionWorkerStarted || !deletionConfigured()) return;
  state.accountDeletionWorkerStarted = true;
  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try { await processAccountDeletions(); }
    catch { console.error("[account-deletion] Worker deferred; details redacted"); }
    finally { running = false; }
  };
  setTimeout(() => void tick(), 10_000).unref();
  setInterval(() => void tick(), 60_000).unref();
}
