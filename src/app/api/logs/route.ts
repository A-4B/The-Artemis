import { badRequest, json, errorResponse, readJson } from '@/lib/api';
import { dayKey, addDaysTo } from '@/lib/date';
import { dailyLogSchema } from '@/lib/validation';
import { listDailyLogs, upsertDailyLog } from '@/server/logs';
import { authedMutation, authedRead } from '@/server/route';

export const dynamic = 'force-dynamic';

const DEFAULT_RANGE_DAYS = 30;

/** GET /api/logs?from=YYYY-MM-DD&to=YYYY-MM-DD — the daily-log range. */
export async function GET(request: Request): Promise<Response> {
  try {
    const { user } = await authedRead(request);
    const params = new URL(request.url).searchParams;
    const to = params.get('to') ?? dayKey(new Date());
    const from = params.get('from') ?? dayKey(addDaysTo(to, -(DEFAULT_RANGE_DAYS - 1)));
    const logs = await listDailyLogs(user.id, from, to);
    return json({ from, to, logs });
  } catch (error) {
    return errorResponse(error);
  }
}

/**
 * POST /api/logs — create or replace the log for one day.
 * Editing and backdating both go through here (spec §2B).
 */
export async function POST(request: Request): Promise<Response> {
  try {
    const { user } = await authedMutation(request);
    const input = dailyLogSchema.parse(await readJson(request));
    if (input.date > dayKey(new Date())) throw badRequest('You cannot log a future day.');
    const log = await upsertDailyLog(user.id, input);
    return json({ log });
  } catch (error) {
    return errorResponse(error);
  }
}
