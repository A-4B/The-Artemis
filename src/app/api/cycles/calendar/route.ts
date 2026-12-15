import { badRequest, json, errorResponse } from '@/lib/api';
import { getMonthGrid } from '@/server/cycle';
import { authedRead, cycleModelInputs } from '@/server/route';

export const dynamic = 'force-dynamic';

/**
 * GET /api/cycles/calendar?month=YYYY-MM
 * A 6-week, Monday-first grid colour-coded by phase plus the next few forecasts.
 */
export async function GET(request: Request): Promise<Response> {
  try {
    const { user } = await authedRead(request);
    const month = new URL(request.url).searchParams.get('month');
    if (!month || !/^\d{4}-\d{2}$/.test(month)) {
      throw badRequest('Provide a month as YYYY-MM.');
    }
    const [year, monthIndex] = month.split('-').map(Number);
    if (monthIndex < 1 || monthIndex > 12) throw badRequest('That month does not exist.');

    const grid = await getMonthGrid(
      user.id,
      await cycleModelInputs(user.id),
      year,
      monthIndex - 1,
    );
    return json({ month, ...grid });
  } catch (error) {
    return errorResponse(error);
  }
}
