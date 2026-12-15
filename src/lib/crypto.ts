import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto';
import { env } from './env';

/**
 * Server-only crypto helpers.
 *
 *  - `sha256`      → store session tokens as hashes, never the raw value.
 *  - `randomToken` → opaque session / CSRF tokens.
 *  - `encryptField` / `decryptField` → AES-256-GCM at-rest encryption for the
 *    one free-text field we keep (`DailyLog.notes`).
 *
 * The key is derived from `SESSION_SECRET`, so rotating that secret also
 * invalidates stored ciphertext — by design.
 */

const KEY_SALT = 'cyclesense.field.encryption.v1';
const PREFIX = 'enc:v1:';

let cachedKey: Buffer | null = null;

function key(): Buffer {
  if (!cachedKey) cachedKey = scryptSync(env.sessionSecret, KEY_SALT, 32);
  return cachedKey;
}

/** URL-safe base64 without padding. */
function b64u(buf: Buffer): string {
  return buf.toString('base64url');
}

/** SHA-256 hex digest — used to store session tokens without the raw value. */
export function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

/** Cryptographically-random opaque token (URL-safe). */
export function randomToken(bytes = 32): string {
  return b64u(randomBytes(bytes));
}

/** Length-safe, constant-time string comparison for tokens. */
export function constantTimeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

/**
 * Encrypt a free-text field with AES-256-GCM.
 * Stored form: `enc:v1:<iv>:<authTag>:<ciphertext>` (all base64url).
 * Already-encrypted input is returned unchanged, so it is safe to call twice.
 */
export function encryptField(plain: string): string {
  if (plain.startsWith(PREFIX)) return plain;
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key(), iv);
  const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  return PREFIX + [b64u(iv), b64u(cipher.getAuthTag()), b64u(encrypted)].join(':');
}

/**
 * Decrypt a field written by `encryptField`. Returns `null` when the payload is
 * missing, on the wrong key, or tampered with — never a partial secret.
 * Plaintext (legacy) values are passed through so older rows keep working.
 */
export function decryptField(stored: string | null | undefined): string | null {
  if (!stored) return null;
  if (!stored.startsWith(PREFIX)) return stored;
  const [, , ivPart, tagPart, dataPart] = stored.split(':');
  try {
    const decipher = createDecipheriv('aes-256-gcm', key(), Buffer.from(ivPart, 'base64url'));
    decipher.setAuthTag(Buffer.from(tagPart, 'base64url'));
    const plain = Buffer.concat([
      decipher.update(Buffer.from(dataPart, 'base64url')),
      decipher.final(),
    ]);
    return plain.toString('utf8');
  } catch {
    return null;
  }
}
