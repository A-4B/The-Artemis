import type { SessionContext } from '@/lib/auth';
import { assertCsrf, clientIp, rateLimit, RATE_LIMITS, requireSession } from '@/lib/auth';
import { tooManyRequests } from '@/lib/api';
import { ensureSettings } from './settings';

/**
 * Route-handler guards.
 *
 * Every mutating route runs the same three steps in the same order — rate limit,
 * authenticate, verify the CSRF token — so they live here once instead of being
 * re-typed (and eventually mis-typed) in each handler.
 */

type Limit = { limit: number; windowMs: number };

/** Rate limit → require a session → verify CSRF. For POST/PATCH/PUT/DELETE. */
export async function authedMutation(
  request: Request,
  limits: Limit = RATE_LIMITS.write,
): Promise<SessionContext> {
  applyLimit('w', request, limits);
  const context = await requireSession();
  await assertCsrf(context.session);
  return context;
}

/** Rate limit → require a session. For authenticated reads. */
export async function authedRead(
  request: Request,
  limits: Limit = RATE_LIMITS.search,
): Promise<SessionContext> {
  applyLimit('r', request, limits);
  return requireSession();
}

/** Rate limit only (used by the public auth endpoints). */
export function limited(key: string, request: Request, limits: Limit): void {
  applyLimit(key, request, limits);
}

function applyLimit(key: string, request: Request, limits: Limit): void {
  const result = rateLimit(`${key}:${clientIp(request)}`, limits.limit, limits.windowMs);
  if (!result.allowed) throw tooManyRequests();
}

/** The user's own onboarding cycle defaults, shaped for the cycle engine. */
export async function cycleModelInputs(
  userId: string,
): Promise<{ usualCycleLength: number; usualPeriodLength: number }> {
  const settings = await ensureSettings(userId);
  return {
    usualCycleLength: settings.usualCycleLength,
    usualPeriodLength: settings.usualPeriodLength,
  };
}
