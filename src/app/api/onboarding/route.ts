import { json, errorResponse, readJson } from '@/lib/api';
import { onboardingSchema } from '@/lib/validation';
import { completeOnboarding } from '@/server/onboarding';
import { authedMutation, cycleModelInputs } from '@/server/route';
import { getCycleSnapshot } from '@/server/cycle';
import { getSettingsDto } from '@/server/settings';

export const dynamic = 'force-dynamic';

/** POST /api/onboarding — finish onboarding and seed the first cycle. */
export async function POST(request: Request): Promise<Response> {
  try {
    const { user } = await authedMutation(request);
    const input = onboardingSchema.parse(await readJson(request));

    await completeOnboarding(user.id, input);

    const [settings, snapshot] = await Promise.all([
      getSettingsDto(user.id),
      getCycleSnapshot(user.id, await cycleModelInputs(user.id)),
    ]);
    return json({ settings, snapshot });
  } catch (error) {
    return errorResponse(error);
  }
}
