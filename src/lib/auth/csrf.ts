import { cookies, headers } from 'next/headers';
import { ApiError } from '@/lib/api';
import { sha256 } from '@/lib/crypto';
import { CSRF_COOKIE } from './cookies';

/**
 * Double-submit CSRF protection (spec §3).
 *
 * A mutating request must:
 *  1. send the `cs_csrf` cookie, and
 *  2. echo the same value in the `x-csrf-token` header,
 * so a cross-site form post (which cannot set custom headers) is rejected.
 * We additionally bind the token to the session by comparing its hash with the
 * `csrfHash` stored on the session row.
 */
export async function assertCsrf(session: { csrfHash: string }): Promise<void> {
  const [jar, hdrs] = await Promise.all([cookies(), headers()]);
  const headerToken = hdrs.get('x-csrf-token');
  const cookieToken = jar.get(CSRF_COOKIE)?.value;

  if (!headerToken || !cookieToken) {
    throw new ApiError(403, 'Missing security token. Please refresh the page and try again.');
  }
  if (headerToken !== cookieToken) {
    throw new ApiError(403, 'Security token mismatch. Please refresh the page and try again.');
  }
  if (sha256(headerToken) !== session.csrfHash) {
    throw new ApiError(403, 'Security token is not valid for this session.');
  }
}
