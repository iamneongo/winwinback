import pg from "pg";
import { accountDeletionSchemaSql } from "../src/lib/account-deletion/schema.ts";

const connection = new URL(process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || "postgres://invalid/invalid");
if (connection.hostname.endsWith(".neon.tech")) connection.hostname = connection.hostname.replace("-pooler.", ".");
if (connection.hostname.includes("-pooler.")) throw new Error("Use a direct database URL for migrations");
const client = new pg.Client({ connectionString: connection.toString(), connectionTimeoutMillis: 8000 });
try {
  await client.connect();
  await client.query("BEGIN");
  await client.query("SET LOCAL lock_timeout='5s'");
  await client.query("SET LOCAL statement_timeout='20s'");
  await client.query(accountDeletionSchemaSql);
  await client.query("COMMIT");
  console.log("Account deletion storage and closed-account guards are installed. No customer accounts were deleted.");
} catch {
  await client.query("ROLLBACK").catch(() => {});
  console.error("Account deletion migration failed; details redacted.");
  process.exitCode = 1;
} finally { await client.end(); }
