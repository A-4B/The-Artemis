import { json, errorResponse, readJson } from '@/lib/api';
import { cycleUpdateSchema } from '@/lib/validation';
import { deleteCycleEntry, getCycleSnapshot, updateCycleEntry } from '@/server/cycle';
import { authedMutation, cycleModelInputs } from '@/server/route';

export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ id: string }> };

/** PATCH /api/cycles/:id — edit a past entry (start, end, flow or notes). */
export async function PATCH(request: Request, { params }: Context): Promise<Response> {
  try {
    const { id } = await params;
    const { user } = await authedMutation(request);
    const input = cycleUpdateSchema.parse(await readJson(request));
    await updateCycleEntry(user.id, id, input);
    const snapshot = await getCycleSnapshot(user.id, await cycleModelInputs(user.id));
    return json({ snapshot });
  } catch (error) {
    return errorResponse(error);
  }
}

/** DELETE /api/cycles/:id */
export async function DELETE(request: Request, { params }: Context): Promise<Response> {
  try {
    const { id } = await params;
    const { user } = await authedMutation(request);
    await deleteCycleEntry(user.id, id);
    const snapshot = await getCycleSnapshot(user.id, await cycleModelInputs(user.id));
    return json({ snapshot });
  } catch (error) {
    return errorResponse(error);
  }
}
