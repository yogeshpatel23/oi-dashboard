import crypto from "crypto";

// CREDENTIALS_ENCRYPTION_KEY must be a 64-char hex string (32 bytes) — see .env.example
const KEY = Buffer.from(process.env.CREDENTIALS_ENCRYPTION_KEY ?? "", "hex");
const ALGO = "aes-256-gcm";

if (KEY.length !== 32 && process.env.NODE_ENV !== "test") {
  // Don't throw at import time in dev to avoid breaking `next build` before .env is set,
  // but every encrypt/decrypt call below will fail loudly if the key is wrong.
  // eslint-disable-next-line no-console
  console.warn(
    "[encryption] CREDENTIALS_ENCRYPTION_KEY is missing or not 32 bytes (64 hex chars). " +
      "Broker credential storage will fail until this is fixed in .env.local."
  );
}

export function encrypt(plaintext: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGO, KEY, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  // store iv + authTag + ciphertext together, base64-encoded
  return Buffer.concat([iv, authTag, encrypted]).toString("base64");
}

export function decrypt(payload: string): string {
  const raw = Buffer.from(payload, "base64");
  const iv = raw.subarray(0, 12);
  const authTag = raw.subarray(12, 28);
  const encrypted = raw.subarray(28);
  const decipher = crypto.createDecipheriv(ALGO, KEY, iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  return decrypted.toString("utf8");
}
