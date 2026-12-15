import { badRequest, json, errorResponse, readJson } from '@/lib/api';
import { dayKey } from '@/lib/date';
import { mealCreateSchema } from '@/lib/validation';
import { addMeal, loadMeals } from '@/server/diet';
import { authedMutation, authedRead } from '@/server/route';

export const dynamic = 'force-dynamic';

/** GET /api/meals?date=YYYY-MM-DD — a day's meals. */
export async function GET(request: Request): Promise<Response> {
  try {
    const { user } = await authedRead(request);
    const date = new URL(request.url).searchParams.get('date') ?? dayKey(new Date());
    const meals = await loadMeals(user.id, date);
    return json({ date, meals });
  } catch (error) {
    return errorResponse(error);
  }
}

/** POST /api/meals — log a food for a meal. Also refreshes that day's score. */
export async function POST(request: Request): Promise<Response> {
  try {
    const { user } = await authedMutation(request);
    const input = mealCreateSchema.parse(await readJson(request));
    if (input.date > dayKey(new Date())) throw badRequest('You cannot log a future day.');
    const meal = await addMeal(user.id, input);
    return json({ meal }, 201);
  } catch (error) {
    return errorResponse(error);
  }
}
