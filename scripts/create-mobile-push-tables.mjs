// Additive, repeatable migration. No credentials are written or logged.
import pg from "pg";
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  await client.query(`
    CREATE TABLE IF NOT EXISTS mobile_push_devices (
      installation_hash text PRIMARY KEY,
      user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      session_id uuid NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
      token text UNIQUE,
      platform text NOT NULL CHECK (platform IN ('android','ios')),
      enabled boolean NOT NULL DEFAULT false,
      enabled_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS mobile_push_devices_user_idx ON mobile_push_devices(user_id);
    CREATE TABLE IF NOT EXISTS mobile_push_deliveries (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      notification_id uuid NOT NULL REFERENCES notifications(id) ON DELETE CASCADE,
      installation_hash text NOT NULL REFERENCES mobile_push_devices(installation_hash) ON DELETE CASCADE,
      state text NOT NULL DEFAULT 'queued',
      attempts integer NOT NULL DEFAULT 0,
      next_attempt_at timestamptz NOT NULL DEFAULT now(),
      ticket_id text,
      sent_token text,
      last_error text,
      created_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT mobile_push_deliveries_notification_device_idx UNIQUE(notification_id, installation_hash)
    );
    CREATE INDEX IF NOT EXISTS mobile_push_deliveries_pending_idx ON mobile_push_deliveries(state, next_attempt_at);
    DO $$ BEGIN
      IF EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='mobile_push_deliveries'::regclass AND conname='mobile_push_deliveries_notification_id_installation_hash_key')
        AND NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='mobile_push_deliveries'::regclass AND conname='mobile_push_deliveries_notification_device_idx') THEN
        ALTER TABLE mobile_push_deliveries RENAME CONSTRAINT mobile_push_deliveries_notification_id_installation_hash_key TO mobile_push_deliveries_notification_device_idx;
      END IF;
    END $$;
  `);
  console.log("Mobile push tables ready");
} finally {
  await client.end();
}
