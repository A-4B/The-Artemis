import { NextResponse } from 'next/server';
import { googleSignInEnabled } from '@/lib/env';

export const dynamic = 'force-dynamic';

/**
 * GET /api/auth/google — Google sign-in entry point.
 *
 * "Wired but keyless" (see docs/ARCHITECTURE.md): the UI shows the button and
 * this endpoint answers honestly. Supplying GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET
 * is the only step needed to enable the real OAuth flow.
 */
export async function GET(): Promise<Response> {
  if (!googleSignInEnabled) {
    return NextResponse.json(
      {
        error: 'Google sign-in is not configured on this deployment.',
        hint: 'Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to enable it, or continue with email and password.',
      },
      { status: 501 },
    );
  }

  return NextResponse.json(
    {
      error: 'Google sign-in is configured but the OAuth exchange is not implemented in this build.',
      hint: 'Use email and password, or wire the OAuth code exchange in app/api/auth/google.',
    },
    { status: 501 },
  );
}
