/**
 * Small in-memory, fixed-window rate limiter (spec §3: "rate-limit APIs").
 *
 * ⚠️  This lives in the Node process, so it protects a single instance. On a
 * multi-instance / serverless deployment, swap the `buckets` map for Redis (or
 * Upstash) — the call sites do not need to change. Documented in the README.
 */

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();
const MAX_TRACKED_KEYS = 10_000;

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  /** Milliseconds until the window resets. */
  retryAfterMs: number;
}

export function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now = Date.now(),
): RateLimitResult {
  // Bound memory: if we somehow track too many keys, drop the oldest entries.
  if (buckets.size > MAX_TRACKED_KEYS) {
    for (const [k, b] of buckets) {
      if (b.resetAt <= now) buckets.delete(k);
      if (buckets.size <= MAX_TRACKED_KEYS) break;
    }
  }

  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1, retryAfterMs: 0 };
  }

  existing.count += 1;
  if (existing.count > limit) {
    return { allowed: false, remaining: 0, retryAfterMs: existing.resetAt - now };
  }
  return { allowed: true, remaining: limit - existing.count, retryAfterMs: 0 };
}

/** Rate limits applied to the public API surface. */
export const RATE_LIMITS = {
  /** Credential endpoints: tight, to slow credential stuffing. */
  auth: { limit: 10, windowMs: 10 * 60 * 1000 },
  /** General authenticated writes. */
  write: { limit: 120, windowMs: 60 * 1000 },
  /** Food search (read-heavy but cheap). */
  search: { limit: 240, windowMs: 60 * 1000 },
} as const;

/** Client IP for rate-limit keys, honouring the common proxy headers. */
export function clientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return request.headers.get('x-real-ip') ?? 'local';
}
