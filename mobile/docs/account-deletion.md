# Account deletion operations

Customers initiate deletion from Account > Xóa tài khoản or `/xoa-tai-khoan` on the website. Verified-email OTP expires after ten minutes, permits five incorrect attempts, and is resend-limited. Pending balances, orders, withdrawal corrections, mission reviews, prize results and referral obligations defer completion without forfeiting funds. Customers can cancel before completion.

Completion revokes Apple grants before deleting local login/profile/session/push/bank/proof data. A tombstone preserves ledger references and aggregate integrity. Required financial supporting details are encrypted separately, retained ten years after the end of the latest financial year, then purged. Completion-email delivery addresses expire after seven days. Review which actual documents require retention before public release; this is not a justification to retain every profile field.

`ACCOUNT_RETENTION_KEY` is an independent 32-byte base64 AES-GCM key. Back it up outside git with restricted access. Do not rotate or lose it without re-encrypting existing archives and Apple revocation grants. Never put it in Expo public variables. `ACCOUNT_DELETION_ENABLED=true` starts the one-minute standalone worker. Disable the flag and restart to pause processing; queued requests remain durable.

Run `npm run db:migrate-account-deletion` in the target deployment environment before deploying code that reads `users.deleted_at`. The migration is additive and installs closed-account guards; it does not delete customer data. The production PostgreSQL instance is internal to Dokploy. Local `.env.local` is a separate Neon development database.

Dokploy's MCP masks the entire environment and build-secret fields. Never merge `[REDACTED]` values back into `application.saveEnvironment`. Preserve original values in a private local process, verify serialization round-trips, and read back the saved configuration. During preparation a masked-value overwrite was recovered from the running container before any restart. A restricted backup of original and prepared environment values remains outside the repository.

`npm run test:store` covers crypto, Apple grant boundaries, pending-obligation rules and safe redirects. Storage verification uses a unique schema on a direct database connection, excludes public from its search path, clones definitions only and drops only its own fixture schema. Do not use session-local TEMP tables or SET state with Neon transaction pooling.

Native screen and real-device Apple revocation/push acceptance are release gates. The store reviewer uses a normal customer account; there is no OTP, session or financial-permission bypass.
