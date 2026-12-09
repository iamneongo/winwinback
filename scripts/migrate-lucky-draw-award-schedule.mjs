import nextEnv from "@next/env";
import pg from "pg";

nextEnv.loadEnvConfig(process.cwd());
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
try {
  await client.connect();
  await client.query("BEGIN");
  await client.query("SET LOCAL lock_timeout = '5s'");
  await client.query("SET LOCAL statement_timeout = '20s'");
  await client.query("ALTER TABLE lucky_draw_periods ADD COLUMN IF NOT EXISTS award_at timestamptz");
  await client.query("ALTER TABLE lucky_draw_periods ADD COLUMN IF NOT EXISTS winner_selection text NOT NULL DEFAULT 'all_ties'");
  await client.query(`DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'lucky_draw_periods'::regclass AND conname = 'lucky_draw_award_after_close') THEN
      ALTER TABLE lucky_draw_periods ADD CONSTRAINT lucky_draw_award_after_close CHECK (award_at IS NULL OR award_at >= end_at);
    END IF;
  END $$`);
  await client.query(`DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'lucky_draw_periods'::regclass AND conname = 'lucky_draw_winner_selection_valid') THEN
      ALTER TABLE lucky_draw_periods ADD CONSTRAINT lucky_draw_winner_selection_valid CHECK (winner_selection IN ('all_ties', 'single_ticket'));
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'lucky_draw_periods'::regclass AND conname = 'lucky_draw_single_requires_award') THEN
      ALTER TABLE lucky_draw_periods ADD CONSTRAINT lucky_draw_single_requires_award CHECK (winner_selection <> 'single_ticket' OR award_at IS NOT NULL);
    END IF;
  END $$`);
  await client.query("COMMIT");
  console.log("Award schedule migration complete; existing schedules left unset.");
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  await client.end();
}
