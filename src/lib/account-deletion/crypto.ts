import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

export function retentionKey(): Buffer {
  const key = Buffer.from(process.env.ACCOUNT_RETENTION_KEY ?? "", "base64");
  if (key.length !== 32) throw new Error("ACCOUNT_RETENTION_KEY_NOT_CONFIGURED");
  return key;
}

/** Bind ciphertext to its purpose/subject; swapping two users' records fails. */
export function sealPrivate(value: unknown, purpose: string, key = retentionKey()): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(purpose));
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
  return ["v1", iv.toString("base64url"), cipher.getAuthTag().toString("base64url"), encrypted.toString("base64url")].join(".");
}

export function openPrivate(value: string, purpose: string, key = retentionKey()): unknown {
  const [version, iv, tag, encrypted, extra] = value.split(".");
  if (version !== "v1" || !iv || !tag || !encrypted || extra) throw new Error("INVALID_PRIVATE_RECORD");
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(iv, "base64url"));
  decipher.setAAD(Buffer.from(purpose));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return JSON.parse(Buffer.concat([decipher.update(Buffer.from(encrypted, "base64url")), decipher.final()]).toString("utf8"));
}

/** Ten years after the end of the newest financial record's Vietnamese year. */
export function financialRetentionUntil(dates: Date[]): Date {
  if (!dates.length || dates.some(date => !Number.isFinite(date.getTime()))) throw new Error("INVALID_FINANCIAL_DATE");
  const year = dates.reduce((latest, date) => Math.max(latest, new Date(date.getTime() + 7 * 3600_000).getUTCFullYear()), -Infinity);
  return new Date(`${year + 11}-01-01T00:00:00+07:00`);
}
