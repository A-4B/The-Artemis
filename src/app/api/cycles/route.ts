import { json, errorResponse, readJson } from '@/lib/api';
import { cycleCreateSchema } from '@/lib/validation';
import { createCycleEntry, getCycleSnapshot } from '@/server/cycle';
import { authedMutation, authedRead, cycleModelInputs } from '@/server/route';

export const dynamic = 'force-dynamic';

/** GET /api/cycles — the phase snapshot plus the full logged history. */
export async function GET(request: Request): Promise<Response> {
  try {
    const { user } = await authedRead(request);
    const snapshot = await getCycleSnapshot(user.id, await cycleModelInputs(user.id));
    return json({ snapshot });
  } catch (error) {
    return errorResponse(error);
  }
}

/** POST /api/cycles — log (or backdate) a period start/end. */
export async function POST(request: Request): Promise<Response> {
  try {
    const { user } = await authedMutation(request);
    const input = cycleCreateSchema.parse(await readJson(request));
    const created = await createCycleEntry(user.id, input);
    const snapshot = await getCycleSnapshot(user.id, await cycleModelInputs(user.id));
    return json({ entry: created, snapshot }, 201);
  } catch (error) {
    return errorResponse(error);
  }
}
