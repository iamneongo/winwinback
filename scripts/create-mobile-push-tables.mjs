// Additive, repeatable migration. No credentials are written or logged.
import pg from "pg";
import { mobilePushSchemaSql } from "../src/lib/mobile/push-schema.ts";
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  await client.query(mobilePushSchemaSql);
  console.log("Mobile push tables ready");
} finally {
  await client.end();
}
