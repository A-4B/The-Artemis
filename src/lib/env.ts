/**
 * Environment access.
 *
 * Deliberately lenient: it never throws at import time, so `next build` and
 * `next dev` work before `.env.local` has been filled in, and it warns loudly
 * instead. A production deployment MUST set a real `SESSION_SECRET` and
 * `DATABASE_URL` — see the README, "Environment".
 */

const DEV_SESSION_SECRET = 'cyclesense-development-session-secret-not-for-production';

function flag(value: string | undefined): boolean {
  return value === 'true' || value === '1';
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  isProduction: process.env.NODE_ENV === 'production',
  databaseUrl: process.env.DATABASE_URL ?? '',
  directUrl: process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? '',
  appUrl: process.env.APP_URL ?? 'http://localhost:3000',
  sessionSecret: process.env.SESSION_SECRET || DEV_SESSION_SECRET,
  googleClientId: process.env.GOOGLE_CLIENT_ID ?? '',
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET ?? '',
  /** Analytics are OFF unless the build explicitly opts in AND the user opts in. */
  analyticsAllowedByBuild: flag(process.env.ENABLE_ANALYTICS),
} as const;

/** True when the app is running on the insecure development fallback secret. */
export const usingDevSessionSecret = !process.env.SESSION_SECRET;

/** Google sign-in is "wired but keyless" until credentials are supplied. */
export const googleSignInEnabled = Boolean(env.googleClientId && env.googleClientSecret);

/** Problems worth surfacing in the console / README rather than crashing on. */
export function environmentIssues(): string[] {
  const issues: string[] = [];
  if (!env.databaseUrl) issues.push('DATABASE_URL is not set — the database will not connect.');
  if (!process.env.SESSION_SECRET) {
    issues.push('SESSION_SECRET is not set — using an insecure development fallback.');
  }
  if (!process.env.DIRECT_URL) {
    issues.push('DIRECT_URL is not set — falling back to DATABASE_URL (Supabase direct connection recommended).');
  }
  return issues;
}
