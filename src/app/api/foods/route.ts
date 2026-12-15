import { json, errorResponse, readJson } from '@/lib/api';
import { foodQuerySchema, customFoodSchema, type DietPreferenceValue } from '@/lib/validation';
import { createCustomFood, searchFoods } from '@/server/diet';
import { ensureSettings } from '@/server/settings';
import { authedMutation, authedRead } from '@/server/route';

export const dynamic = 'force-dynamic';

/** GET /api/foods?q=&group=&region=&limit= — search the seeded food database. */
export async function GET(request: Request): Promise<Response> {
  try {
    const { user } = await authedRead(request);
    const params = Object.fromEntries(new URL(request.url).searchParams);
    const query = foodQuerySchema.parse(params);

    // Fall back to the user's own diet preference so the picker is pre-filtered.
    const settings = await ensureSettings(user.id);
    const foods = await searchFoods({
      ...query,
      preference: query.preference ?? (settings.dietPreference as DietPreferenceValue),
    });
    return json({ foods, source: 'IFCT 2017 / ICMR-NIN 2024 (approximate)' });
  } catch (error) {
    return errorResponse(error);
  }
}

/** POST /api/foods — add a custom food (spec §2E). */
export async function POST(request: Request): Promise<Response> {
  try {
    const { user } = await authedMutation(request);
    const input = customFoodSchema.parse(await readJson(request));
    const food = await createCustomFood(user.id, input);
    return json({ food }, 201);
  } catch (error) {
    return errorResponse(error);
  }
}
