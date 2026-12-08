import "server-only";
import { createHash } from "node:crypto";
import { Client } from "pg";
import { pushErrorDisposition, pushRetryDelay } from "../../../shared/push";
import { createPushGateway } from "./push-gateway";
import { pushDeliverySql, pushPendingSql, pushQueueSql } from "./push-queries";
import { mobilePushSchemaSql } from "./push-schema";

let storageReady = false;
export function mobilePushErrorCode(error: unknown): string {
  const typeError = error instanceof TypeError;
  for (
    let depth = 0;
    error && typeof error === "object" && depth < 5;
    depth++
  ) {
    const value = error as { code?: unknown; cause?: unknown };
    if (typeof value.code === "string" && /^[A-Z0-9_]{2,40}$/.test(value.code))
      return value.code;
    error = value.cause;
  }
  return typeError ? "TYPE_ERROR" : "UNKNOWN";
}

export function pushConfigured() {
  // Delivery still requires explicit opt-in for each authenticated installation.
  // The optional environment switch is a deployment-level kill switch.
  return process.env.MOBILE_PUSH_ENABLED !== "false";
}
export function installationHash(key: string) {
  return createHash("sha256").update(key).digest("hex");
}

async function queueMobilePush(client: Client) {
  // Also recovers an inbox insert whose immediate scheduling was interrupted.
  // Opt-in time prevents sending historical notifications after enabling again.
  await client.query(pushQueueSql);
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
  title: string;
  body: string;
};
/** A durable outbox; only one worker sends at a time across server instances. */
export async function processMobilePush() {
  if (!pushConfigured()) return { enabled: false, processed: 0 };
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 8000,
  });
  let transaction = false;
  let locked = false;
  let processed = 0;
  const deadline = Date.now() + 70_000;
  const gateway = createPushGateway(fetch, process.env.EXPO_ACCESS_TOKEN);
  let stage = "connect";
  try {
    await client.connect();
    await client.query("BEGIN");
    transaction = true;
    stage = "lock";
    locked =
      (
        await client.query<{ locked: boolean }>(
          "SELECT pg_try_advisory_xact_lock(20261208, 3) AS locked",
        )
      ).rows[0]?.locked ?? false;
    if (!locked) return { enabled: true, processed };
    stage = "bootstrap";
    if (!storageReady) await client.query(mobilePushSchemaSql);
    stage = "queue";
    await queueMobilePush(client);
    stage = "delivery";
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
          // Match the recipient's inbox preview; taps still fetch authenticated detail.
          const ticket = await gateway.send({
            token: row.token,
            notificationId: row.notification_id,
            userId: row.user_id,
            title: row.title,
            body: row.body,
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
    stage = "commit";
    await client.query("COMMIT");
    transaction = false;
    storageReady = true;
    return { enabled: true, processed };
  } catch (error) {
    console.error("[push] Failure", stage, mobilePushErrorCode(error));
    throw error;
  } finally {
    if (transaction) await client.query("ROLLBACK").catch(() => {});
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
    } catch (error) {
      console.error(
        "[push] Worker will retry on the next interval",
        mobilePushErrorCode(error),
      );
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
