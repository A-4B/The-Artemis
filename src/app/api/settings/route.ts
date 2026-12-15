import { json, errorResponse, readJson } from '@/lib/api';
import { settingsSchema } from '@/lib/validation';
import { env, googleSignInEnabled } from '@/lib/env';
import { getSettingsDto, updateSettings } from '@/server/settings';
import { authedMutation, authedRead } from '@/server/route';

export const dynamic = 'force-dynamic';

/** GET /api/settings */
export async function GET(request: Request): Promise<Response> {
  try {
    const { user } = await authedRead(request);
    const settings = await getSettingsDto(user.id);
    return json({
      settings,
      googleEnabled: googleSignInEnabled,
      analyticsAllowed: env.analyticsAllowedByBuild,
    });
  } catch (error) {
    return errorResponse(error);
  }
}

/** PATCH /api/settings — profile, diet preference, privacy toggles. */
export async function PATCH(request: Request): Promise<Response> {
  try {
    const { user } = await authedMutation(request);
    const input = settingsSchema.parse(await readJson(request));
    const settings = await updateSettings(user.id, input);
    return json({ settings });
  } catch (error) {
    return errorResponse(error);
  }
}
