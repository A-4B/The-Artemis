import { env, googleSignInEnabled } from '@/lib/env';
import { json, errorResponse } from '@/lib/api';
import { getSession } from '@/lib/auth';
import { getSettingsDto } from '@/server/settings';

export const dynamic = 'force-dynamic';

/** GET /api/auth/me — the current user, or `{ user: null }` when signed out. */
export async function GET(): Promise<Response> {
  try {
    const context = await getSession();
    if (!context) {
      return json({ user: null, settings: null, googleEnabled: googleSignInEnabled, analyticsAllowed: env.analyticsAllowedByBuild });
    }
    const settings = await getSettingsDto(context.user.id);
    return json({
      user: {
        id: context.user.id,
        email: context.user.email,
        nickname: context.user.nickname,
        onboardingComplete: context.user.onboardingComplete,
      },
      settings,
      googleEnabled: googleSignInEnabled,
      analyticsAllowed: env.analyticsAllowedByBuild,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
