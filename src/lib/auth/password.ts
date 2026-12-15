import { hash, type Options, verify } from '@node-rs/argon2';

/**
 * Argon2id with parameters from the OWASP "second" recommendation set
 * (19 MiB memory, 2 iterations, 1 lane). Cheap enough for an interactive
 * login, expensive against offline cracking.
 *
 * `Algorithm` is an ambient `const enum` in the binding's typings, which cannot
 * be referenced as a value under `isolatedModules`, so the Argon2id member
 * (numeric 2) is written out and cast to the binding's own option type.
 */
const OPTIONS: Options = {
  algorithm: 2 as Options['algorithm'],
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
};

export function hashPassword(password: string): Promise<string> {
  return hash(password, OPTIONS);
}

/** Never throws: a malformed hash simply fails to match. */
export async function verifyPassword(passwordHash: string, password: string): Promise<boolean> {
  try {
    return await verify(passwordHash, password, OPTIONS);
  } catch {
    return false;
  }
}

/** Minimal, inclusive password policy (no maximum complexity theatre). */
export function passwordProblem(password: string): string | null {
  if (password.length < 8) return 'Use at least 8 characters.';
  if (password.length > 200) return 'That password is too long.';
  return null;
}
