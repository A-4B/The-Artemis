import { json, errorResponse } from '@/lib/api';
import { phaseForDate } from '@/lib/cycle';
import { dayKey } from '@/lib/date';
import { getDietScoreView, getDietTrend, settingsToDietSettings } from '@/server/diet';
import { loadCycleModel } from '@/server/cycle';
import { ensureSettings } from '@/server/settings';
import { authedRead } from '@/server/route';

export const dynamic = 'force-dynamic';

/**
 * GET /api/diet-score?date=YYYY-MM-DD&trend=30
 * The transparent breakdown for one day, plus the 7-day rolling score, with an
 * optional longer trend series for the dashboard chart (spec §2F).
 */
export async function GET(request: Request): Promise<Response> {
  try {
    const { user } = await authedRead(request);
    const params = new URL(request.url).searchParams;
    const date = params.get('date') ?? dayKey(new Date());
    const trendDays = Math.min(Math.max(Number(params.get('trend') ?? 0) || 0, 0), 90);

    const settings = await ensureSettings(user.id);
    const model = await loadCycleModel(user.id, {
      usualCycleLength: settings.usualCycleLength,
      usualPeriodLength: settings.usualPeriodLength,
    });
    const phase = phaseForDate(new Date(`${date}T00:00:00.000Z`), model).phase;

    const view = await getDietScoreView(user.id, settingsToDietSettings(settings), date, phase);
    const trend = trendDays > 0 ? await getDietTrend(user.id, settingsToDietSettings(settings), trendDays, date) : null;

    return json({ view, trend, phase });
  } catch (error) {
    return errorResponse(error);
  }
}
