import pg from "pg";

// Read-only by default. Run during the auth deployment cutover with --apply.
const apply = process.argv.includes("--apply");
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
try {
  await client.connect();
  await client.query("BEGIN");
  await client.query("SET LOCAL lock_timeout = '5s'");
  await client.query("SET LOCAL statement_timeout = '30s'");
  if (apply)
    await client.query('LOCK TABLE "accounts" IN ACCESS EXCLUSIVE MODE');
  const duplicates = await client.query(
    "SELECT count(*)::int AS total FROM (SELECT provider_id, account_id FROM accounts GROUP BY provider_id, account_id HAVING count(*) > 1) AS duplicates",
  );
  if (duplicates.rows[0].total > 0)
    throw new Error(
      "Duplicate provider/account keys exist. Resolve them manually before upgrading; no records were changed.",
    );
  const metadata = await client.query(
    "SELECT is_nullable FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'accounts' AND column_name = 'issuer'",
  );
  console.log(
    `Account key preflight passed. Legacy issuer nullable: ${metadata.rows[0]?.is_nullable ?? "column absent"}.`,
  );
  if (apply) {
    // Install the replacement constraint before removing the old one. Keep
    // issuer values intact so a rollback/recovery can inspect old identities.
    await client.query(
      'CREATE UNIQUE INDEX IF NOT EXISTS "accounts_provider_account_id_idx" ON "accounts" ("provider_id", "account_id")',
    );
    await client.query('DROP INDEX IF EXISTS "accounts_issuer_account_id_idx"');
    if (metadata.rows.length)
      await client.query(
        'ALTER TABLE "accounts" ALTER COLUMN "issuer" DROP NOT NULL',
      );
    await client.query("COMMIT");
    console.log(
      "Applied account provider key migration; no account data deleted.",
    );
  } else {
    await client.query("ROLLBACK");
    console.log(
      "Read-only preflight. No database changes. Use --apply during the deployment cutover.",
    );
  }
} catch (error) {
  await client.query("ROLLBACK").catch(() => {});
  // SQL errors may carry sensitive query data. Print only our own preflight
  // message or the PostgreSQL error code, never the raw DB error.
  console.error(
    error instanceof Error && error.message.startsWith("Duplicate provider/")
      ? error.message
      : `Auth migration failed (${error && typeof error === "object" && "code" in error ? error.code : "unknown"}). Transaction rolled back.`,
  );
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
