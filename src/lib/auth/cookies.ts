/**
 * Cookie names, kept in a module with no server-only imports.
 *
 * The browser fetch wrapper (`src/lib/client/api.ts`) needs `CSRF_COOKIE`, but
 * the session module that also uses it imports `next/headers` — importing that
 * from a client component is a build error. Keeping the names here breaks that
 * chain so both client and server can share one source of truth.
 */

export const SESSION_COOKIE = 'cs_session';
export const CSRF_COOKIE = 'cs_csrf';
