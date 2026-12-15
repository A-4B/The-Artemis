import { json, errorResponse } from '@/lib/api';
import { dayString } from '@/lib/validation';
import { deleteDailyLog, getDailyLog } from '@/server/logs';
import { authedMutation, authedRead } from '@/server/route';

export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ date: string }> };

/** GET /api/logs/:date */
export async function GET(request: Request, { params }: Context): Promise<Response> {
  try {
    const { date } = await params;
    const key = dayString.parse(date);
    const { user } = await authedRead(request);
    const log = await getDailyLog(user.id, key);
    return json({ log });
  } catch (error) {
    return errorResponse(error);
  }
}

/** DELETE /api/logs/:date */
export async function DELETE(request: Request, { params }: Context): Promise<Response> {
  try {
    const { date } = await params;
    const key = dayString.parse(date);
    const { user } = await authedMutation(request);
    await deleteDailyLog(user.id, key);
    return json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
