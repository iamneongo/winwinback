/** Additive migration; no customer data is removed by installing the schema. */
export const accountDeletionSchemaSql = `
ALTER TABLE users ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
CREATE TABLE IF NOT EXISTS account_deletion_requests (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  otp_hash text, otp_expires_at timestamptz, attempts integer NOT NULL DEFAULT 0,
  sent_at timestamptz, send_window timestamptz, send_count integer NOT NULL DEFAULT 0,
  requested_at timestamptz, updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS account_retention_archives (
  subject_id uuid PRIMARY KEY,
  payload text NOT NULL,
  retain_until timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS apple_revocation_grants (
  subject text PRIMARY KEY, payload text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS account_deletion_emails (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), payload text NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  next_attempt_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT now() + interval '7 days'
);
CREATE OR REPLACE FUNCTION reject_closed_account_auth() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM 1 FROM users WHERE id=NEW.user_id AND deleted_at IS NULL FOR KEY SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'ACCOUNT_CLOSED' USING ERRCODE='23514'; END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS sessions_reject_closed_account ON sessions;
CREATE TRIGGER sessions_reject_closed_account BEFORE INSERT OR UPDATE OF user_id ON sessions
FOR EACH ROW EXECUTE FUNCTION reject_closed_account_auth();
DROP TRIGGER IF EXISTS accounts_reject_closed_account ON accounts;
CREATE TRIGGER accounts_reject_closed_account BEFORE INSERT OR UPDATE OF user_id ON accounts
FOR EACH ROW EXECUTE FUNCTION reject_closed_account_auth();
CREATE OR REPLACE FUNCTION reject_closed_account_balance() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.deleted_at IS NOT NULL AND
    (to_jsonb(NEW)-'updated_at') IS DISTINCT FROM (to_jsonb(OLD)-'updated_at') THEN
    RAISE EXCEPTION 'ACCOUNT_CLOSED' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS users_reject_closed_balance ON users;
CREATE TRIGGER users_reject_closed_balance BEFORE UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION reject_closed_account_balance();
CREATE OR REPLACE FUNCTION skip_closed_account_notification() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM 1 FROM users WHERE id=NEW.user_id AND deleted_at IS NULL FOR KEY SHARE;
  IF NOT FOUND THEN RETURN NULL; END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS notifications_skip_closed_account ON notifications;
CREATE TRIGGER notifications_skip_closed_account BEFORE INSERT ON notifications
FOR EACH ROW EXECUTE FUNCTION skip_closed_account_notification();
`;
