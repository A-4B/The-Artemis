import { json, errorResponse, readJson } from '@/lib/api';
import { mealUpdateSchema } from '@/lib/validation';
import { deleteMeal, updateMealServings } from '@/server/diet';
import { authedMutation } from '@/server/route';

export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ id: string }> };

/** PATCH /api/meals/:id — correct the serving count. */
export async function PATCH(request: Request, { params }: Context): Promise<Response> {
  try {
    const { id } = await params;
    const { user } = await authedMutation(request);
    const input = mealUpdateSchema.parse(await readJson(request));
    await updateMealServings(user.id, id, input.servings);
    return json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}

/** DELETE /api/meals/:id */
export async function DELETE(request: Request, { params }: Context): Promise<Response> {
  try {
    const { id } = await params;
    const { user } = await authedMutation(request);
    await deleteMeal(user.id, id);
    return json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
