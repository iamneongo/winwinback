import "server-only";
import { createHash } from "node:crypto";
import { Client } from "pg";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { pushErrorDisposition, pushRetryDelay } from "../../../shared/push";
import { createPushGateway } from "./push-gateway";
import { pushDeliverySql, pushPendingSql, pushQueueSql } from "./push-queries";

export function pushConfigured() {
  // Delivery still requires explicit opt-in for each authenticated installation.
  // The optional environment switch is a deployment-level kill switch.
  return process.env.MOBILE_PUSH_ENABLED !== "false";
}
export function installationHash(key: string) {
  return createHash("sha256").update(key).digest("hex");
}

export async function queueMobilePush() {
  // Also recovers an inbox insert whose immediate scheduling was interrupted.
  // Opt-in time prevents sending historical notifications after enabling again.
  await db.execute(sql.raw(pushQueueSql));
}

type Delivery = {
  id: string;
  user_id: string;
  notification_id: string;
  installation_hash: string;
  token: string;
  sent_token: string | null;
  ticket_id: string | null;
  state: string;
  attempts: number;
  eligible: boolean;
};
/** A durable outbox; only one worker sends at a time across server instances. */
export async function processMobilePush() {
  if (!pushConfigured()) return { enabled: false, processed: 0 };
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 8000,
  });
  await client.connect();
  let locked = false;
  let processed = 0;
  const deadline = Date.now() + 70_000;
  const gateway = createPushGateway(fetch, process.env.EXPO_ACCESS_TOKEN);
  try {
    locked =
      (
        await client.query<{ locked: boolean }>(
          "SELECT pg_try_advisory_lock(20261208, 2) AS locked",
        )
      ).rows[0]?.locked ?? false;
    if (!locked) return { enabled: true, processed };
    await queueMobilePush();
    const rows = await client.query<Delivery>(pushPendingSql);
    for (const queued of rows.rows) {
      if (Date.now() > deadline) break;
      const row = (await client.query<Delivery>(pushDeliverySql, [queued.id]))
        .rows[0];
      if (!row) continue;
      if (!row.eligible) {
        await client.query(
          "UPDATE mobile_push_deliveries SET state='skipped' WHERE id=$1",
          [row.id],
        );
        continue;
      }
      let code = "PushGatewayUnavailable";
      try {
        if (row.state === "receipt" && row.ticket_id) {
          const receipt = await gateway.receipt(row.ticket_id);
          if (receipt.status === "ok") {
            await client.query(
              "UPDATE mobile_push_deliveries SET state='sent' WHERE id=$1",
              [row.id],
            );
            processed++;
            continue;
          } else code = receipt.code;
        } else {
          // Keep financial/order details off the lock screen and Expo gateway.
          const ticket = await gateway.send({
            token: row.token,
            notificationId: row.notification_id,
            userId: row.user_id,
          });
          if (ticket.status === "ok" && ticket.id) {
            await client.query(
              "UPDATE mobile_push_deliveries SET state='receipt', ticket_id=$2, sent_token=$3, attempts=0, next_attempt_at=now()+interval '15 minutes' WHERE id=$1",
              [row.id, ticket.id, row.token],
            );
            processed++;
            continue;
          }
          code =
            ticket.status === "error" ? ticket.code : "InvalidGatewayResponse";
        }
      } catch {
        /* Retry without logging credentials, tokens or recipient data. */
      }
      const disposition = pushErrorDisposition(code);
      if (disposition === "disable") {
        await client.query(
          "UPDATE mobile_push_devices SET enabled=false, updated_at=now() WHERE installation_hash=$1 AND token=$2 AND user_id=$3",
          [row.installation_hash, row.sent_token ?? row.token, row.user_id],
        );
      }
      const state =
        disposition === "retry" && row.attempts < 7 ? row.state : "dead";
      await client.query(
        "UPDATE mobile_push_deliveries SET state=$2, attempts=attempts+1, last_error=$3, next_attempt_at=now()+$4*interval '1 second' WHERE id=$1",
        [row.id, state, code.slice(0, 80), pushRetryDelay(row.attempts + 1)],
      );
      processed++;
    }
    return { enabled: true, processed };
  } finally {
    if (locked)
      await client
        .query("SELECT pg_advisory_unlock(20261208, 2)")
        .catch(() => {});
    await client.end();
  }
}

/** Restart-safe polling for the existing standalone Docker deployment. The
 * advisory lock coordinates replicas; the database retains all retry state. */
export function startMobilePushWorker() {
  const state = globalThis as typeof globalThis & {
    mobilePushWorkerStarted?: boolean;
  };
  if (state.mobilePushWorkerStarted) return;
  state.mobilePushWorkerStarted = true;
  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      await processMobilePush();
    } catch {
      console.error("[push] Worker will retry on the next interval");
    } finally {
      running = false;
    }
  };
  setTimeout(() => {
    void tick();
  }, 5000).unref();
  setInterval(() => {
    void tick();
  }, 60_000).unref();
}
