import type { Session, Settings, User } from '@prisma/client';
import { cookies } from 'next/headers';
import { unauthorized } from '@/lib/api';
import { randomToken, sha256 } from '@/lib/crypto';
import { prisma } from '@/lib/db';
import { env } from '@/lib/env';
import { CSRF_COOKIE, SESSION_COOKIE } from './cookies';

/**
 * Cookie-backed sessions (spec §1).
 *
 *  - The raw token lives ONLY in an httpOnly cookie. The database stores its
 *    SHA-256 hash, so a leaked database dump cannot be replayed as a session.
 *  - A second, JS-readable `cs_csrf` cookie carries the CSRF token; its hash is
 *    stored on the session and checked on every mutating request.
 *
 * The cookie *names* live in `./cookies` (no server-only imports) so the client
 * fetch wrapper can share them without pulling in `next/headers`.
 */

export { CSRF_COOKIE, SESSION_COOKIE } from './cookies';

const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days

export interface SessionPayload {
  token: string;
  csrfToken: string;
  expiresAt: Date;
}

export interface SessionContext {
  user: User;
  settings: Settings | null;
  session: Session;
}

export async function createSession(
  userId: string,
  userAgent?: string | null,
): Promise<SessionPayload> {
  const token = randomToken(32);
  const csrfToken = randomToken(24);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await prisma.session.create({
    data: {
      userId,
      tokenHash: sha256(token),
      csrfHash: sha256(csrfToken),
      expiresAt,
      userAgent: userAgent ?? null,
    },
  });

  return { token, csrfToken, expiresAt };
}

export async function setSessionCookies(payload: SessionPayload): Promise<void> {
  const jar = await cookies();
  const base = {
    path: '/',
    sameSite: 'lax' as const,
    secure: env.isProduction,
    expires: payload.expiresAt,
  };
  jar.set(SESSION_COOKIE, payload.token, { ...base, httpOnly: true });
  // Readable by JS on purpose: the double-submit CSRF pattern needs the client
  // to echo it back in the `x-csrf-token` header.
  jar.set(CSRF_COOKIE, payload.csrfToken, { ...base, httpOnly: false });
}

/** Resolve the signed-in user, or null. Safe to call from pages and routes. */
export async function getSession(): Promise<SessionContext | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { tokenHash: sha256(token) },
    include: { user: { include: { settings: true } } },
  });
  if (!session) return null;

  if (session.expiresAt.getTime() <= Date.now()) {
    await prisma.session.deleteMany({ where: { id: session.id } });
    return null;
  }

  const { user, ...rest } = session;
  const { settings, ...userRow } = user;
  return { user: userRow, settings, session: rest };
}

/** For API routes: throws a 401 `ApiError` when there is no session. */
export async function requireSession(): Promise<SessionContext> {
  const context = await getSession();
  if (!context) throw unauthorized();
  return context;
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await prisma.session.deleteMany({ where: { tokenHash: sha256(token) } });
  jar.delete(SESSION_COOKIE);
  jar.delete(CSRF_COOKIE);
}

/** Housekeeping: drop sessions that have already expired. */
export async function purgeExpiredSessions(): Promise<void> {
  await prisma.session.deleteMany({ where: { expiresAt: { lte: new Date() } } });
}
