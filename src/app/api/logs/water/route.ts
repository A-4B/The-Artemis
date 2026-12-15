import { z } from 'zod';
import { json, errorResponse, readJson } from '@/lib/api';
import { dayString } from '@/lib/validation';
import { adjustWater } from '@/server/logs';
import { authedMutation } from '@/server/route';

export const dynamic = 'force-dynamic';

const waterSchema = z.object({
  date: dayString,
  deltaMl: z.number().int().min(-2000).max(2000),
});

/** POST /api/logs/water — the dashboard's "+250 ml" tap. */
export async function POST(request: Request): Promise<Response> {
  try {
    const { user } = await authedMutation(request);
    const input = waterSchema.parse(await readJson(request));
    const waterMl = await adjustWater(user.id, input.date, input.deltaMl);
    return json({ date: input.date, waterMl });
  } catch (error) {
    return errorResponse(error);
  }
}
