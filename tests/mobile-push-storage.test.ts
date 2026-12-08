import assert from "node:assert/strict";
import { test } from "node:test";
import { Client } from "pg";
import { mobilePushSchemaSql } from "../src/lib/mobile/push-schema";
import { randomUUID } from "node:crypto";
import {
  pushDeliverySql,
  pushPendingSql,
  pushQueueSql,
} from "../src/lib/mobile/push-queries";

test(
  "outbox respects opt-in, ownership, session expiry, deduplication and pending opt-out",
  { skip: !process.env.DATABASE_URL },
  async () => {
    const client = new Client({ connectionString: process.env.DATABASE_URL });
    await client.connect();
    try {
      await client.query("BEGIN");
      // TEMP tables shadow production names for this connection only. No customer
      // rows are created/read/deleted. PostgreSQL exercises the real worker queries.
      await client.query(`
      CREATE TEMP TABLE sessions(id text PRIMARY KEY,user_id text,expires_at timestamptz);
      CREATE TEMP TABLE notifications(id text PRIMARY KEY,user_id text,created_at timestamptz,title text DEFAULT 'Đã nhận hoàn tiền',body text DEFAULT 'Đơn hàng được cộng tiền vào ví.');
      CREATE TEMP TABLE mobile_push_devices(installation_hash text PRIMARY KEY,user_id text,session_id text,enabled boolean,token text,enabled_at timestamptz);
      CREATE TEMP TABLE mobile_push_deliveries(id int GENERATED ALWAYS AS IDENTITY,notification_id text,installation_hash text,state text DEFAULT 'queued',next_attempt_at timestamptz DEFAULT now(),UNIQUE(notification_id,installation_hash));
      INSERT INTO sessions VALUES('s-alice','alice',now()+interval '1 hour'),('s-bob','bob',now()+interval '1 hour'),('expired','alice',now()-interval '1 hour');
      INSERT INTO notifications(id,user_id,created_at) VALUES('new','alice',now()-interval '1 minute'),('historical','alice',now()-interval '2 days'),('bob-new','bob',now()-interval '1 minute');
      INSERT INTO mobile_push_devices VALUES
        ('phone','alice','s-alice',true,'token',now()-interval '1 hour'),
        ('off','alice','s-alice',false,'off-token',now()-interval '1 hour'),
        ('expired','alice','expired',true,'expired-token',now()-interval '1 hour'),
        ('new-opt-in','alice','s-alice',true,'new-token',now()),
        ('wrong-session-owner','alice','s-bob',true,'wrong-token',now()-interval '1 hour');
    `);
      await client.query(pushQueueSql);
      await client.query(pushQueueSql);
      const queued = await client.query(
        "SELECT notification_id,installation_hash FROM mobile_push_deliveries",
      );
      assert.deepEqual(queued.rows, [
        { notification_id: "new", installation_hash: "phone" },
      ]);
      assert.equal(
        (await client.query(pushPendingSql)).rows[0]?.eligible,
        true,
      );
      const preview = (await client.query(pushPendingSql)).rows[0];
      assert.equal(preview.title, "Đã nhận hoàn tiền");
      assert.equal(preview.body, "Đơn hàng được cộng tiền vào ví.");
      await client.query(
        "UPDATE mobile_push_devices SET enabled=false WHERE installation_hash='phone'",
      );
      const queuedId = (
        await client.query("SELECT id FROM mobile_push_deliveries LIMIT 1")
      ).rows[0].id;
      assert.equal(
        (await client.query(pushDeliverySql, [queuedId])).rows[0]?.eligible,
        false,
        "a previously selected batch rechecks opt-out before each send",
      );
      assert.equal(
        (await client.query(pushPendingSql)).rows[0]?.eligible,
        false,
        "pending send stops after opt-out",
      );
      await client.query(
        "UPDATE mobile_push_devices SET enabled=true,enabled_at=now() WHERE installation_hash='phone'",
      );
      assert.equal(
        (await client.query(pushPendingSql)).rows[0]?.eligible,
        false,
        "reenabling never replays older queued events",
      );
      await client.query(
        "UPDATE mobile_push_devices SET user_id='bob',session_id='s-bob',enabled_at=now()-interval '1 hour' WHERE installation_hash='phone'",
      );
      assert.equal(
        (await client.query(pushPendingSql)).rows[0]?.eligible,
        false,
        "a queued Alice event cannot reach Bob",
      );
      await client.query(pushQueueSql);
      assert.equal(
        (
          await client.query(
            "SELECT count(*)::int AS count FROM mobile_push_deliveries WHERE notification_id='bob-new'",
          )
        ).rows[0].count,
        1,
      );
      await client.query(
        "UPDATE sessions SET expires_at=now()-interval '1 hour' WHERE id='s-bob'",
      );
      assert.ok(
        (await client.query(pushPendingSql)).rows.every(
          (row: { eligible: boolean }) => !row.eligible,
        ),
        "session expiry stops queued delivery",
      );
    } finally {
      await client.query("ROLLBACK").catch(() => {});
      await client.end();
    }
  },
);

test(
  "bootstrap creates isolated push storage and session deletion cascades targets/outbox",
  { skip: !process.env.DATABASE_URL },
  async () => {
    const client = new Client({ connectionString: process.env.DATABASE_URL });
    await client.connect();
    try {
      await client.query("BEGIN");
      await client.query("SET LOCAL search_path TO pg_temp");
      await client.query(
        "CREATE TEMP TABLE users(id uuid PRIMARY KEY); CREATE TEMP TABLE sessions(id uuid PRIMARY KEY,user_id uuid REFERENCES users(id) ON DELETE CASCADE); CREATE TEMP TABLE notifications(id uuid PRIMARY KEY,user_id uuid REFERENCES users(id) ON DELETE CASCADE)",
      );
      await client.query(mobilePushSchemaSql);
      await client.query(mobilePushSchemaSql);
      const user = randomUUID(),
        session = randomUUID(),
        notification = randomUUID();
      await client.query("INSERT INTO users VALUES($1)", [user]);
      await client.query("INSERT INTO sessions VALUES($1,$2)", [session, user]);
      await client.query("INSERT INTO notifications VALUES($1,$2)", [
        notification,
        user,
      ]);
      await client.query(
        "INSERT INTO mobile_push_devices(installation_hash,user_id,session_id,platform) VALUES('test',$1,$2,'android')",
        [user, session],
      );
      await client.query(
        "INSERT INTO mobile_push_deliveries(notification_id,installation_hash) VALUES($1,'test')",
        [notification],
      );
      await client.query("DELETE FROM sessions WHERE id=$1", [session]);
      assert.equal(
        (
          await client.query(
            "SELECT count(*)::int AS n FROM mobile_push_devices",
          )
        ).rows[0].n,
        0,
      );
      assert.equal(
        (
          await client.query(
            "SELECT count(*)::int AS n FROM mobile_push_deliveries",
          )
        ).rows[0].n,
        0,
      );
      assert.equal(
        (await client.query("SELECT count(*)::int AS n FROM notifications"))
          .rows[0].n,
        1,
      );
    } finally {
      await client.query("ROLLBACK").catch(() => {});
      await client.end();
    }
  },
);

test(
  "transaction advisory locks serialize workers and release with the transaction",
  { skip: !process.env.DATABASE_URL },
  async () => {
    const a = new Client({ connectionString: process.env.DATABASE_URL });
    const b = new Client({ connectionString: process.env.DATABASE_URL });
    await Promise.all([a.connect(), b.connect()]);
    try {
      await a.query("BEGIN");
      await b.query("BEGIN");
      const lock = "SELECT pg_try_advisory_xact_lock(20261208,99) AS locked";
      assert.equal((await a.query(lock)).rows[0].locked, true);
      assert.equal((await b.query(lock)).rows[0].locked, false);
      await a.query("COMMIT");
      assert.equal((await b.query(lock)).rows[0].locked, true);
    } finally {
      await Promise.all([
        a.query("ROLLBACK").catch(() => {}),
        b.query("ROLLBACK").catch(() => {}),
      ]);
      await Promise.all([a.end(), b.end()]);
    }
  },
);
