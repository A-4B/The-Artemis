import { INSIGHT_NOTE } from '@/config/health';
import { LOW_INTAKE_MESSAGE } from '@/lib/diet';
import type { ConfidenceLevel } from '@/lib/cycle';
import { addDaysTo, dayKey, daysBetween } from '@/lib/date';
import { prisma } from '@/lib/db';
import { loadCycleModel } from './cycle';
import { getDietScoreView, settingsToDietSettings } from './diet';
import { evaluateHealthAlerts, type HealthAlert } from '@/lib/health';
import { ensureSettings } from './settings';
import { dayKeyToDbDate } from './shared';

export interface InsightsView {
  alerts: HealthAlert[];
  note: string;
  regularity: {
    confidence: ConfidenceLevel;
    averageCycleLength: number | null;
    averagePeriodLength: number | null;
    variabilitySd: number | null;
    cyclesLogged: number;
  };
  /** A caring dietary note when intake has been repeatedly very low (§2E). */
  dietaryNote: string | null;
  /** True when nothing at all has been flagged. */
  allClear: boolean;
}

/** How far back symptom-based rules look. */
const SYMPTOM_WINDOW_DAYS = 90;

/**
 * Gather the user's own logs and evaluate the gentle-alert rules (spec §2D) plus
 * the low-intake dietary guard (spec §2E).
 */
export async function getInsights(userId: string, now: Date = new Date()): Promise<InsightsView> {
  const settings = await ensureSettings(userId);
  const since = dayKeyToDbDate(dayKey(addDaysTo(now, -SYMPTOM_WINDOW_DAYS)));

  const [cycleRows, logs, model] = await Promise.all([
    prisma.cycleEntry.findMany({ where: { userId }, orderBy: { startDate: 'asc' } }),
    prisma.dailyLog.findMany({
      where: { userId, date: { gte: since } },
      select: { painLevel: true, flow: true },
    }),
    loadCycleModel(userId, {
      usualCycleLength: settings.usualCycleLength,
      usualPeriodLength: settings.usualPeriodLength,
    }),
  ]);

  const lastStart = cycleRows.length > 0 ? cycleRows[cycleRows.length - 1].startDate : null;

  const alerts = evaluateHealthAlerts({
    cycleLengths: model.lengths,
    periodLengths: model.periodLengths,
    daysSinceLastPeriod: lastStart ? daysBetween(lastStart, now) : null,
    recentPainLevels: logs.map((log) => log.painLevel ?? 0).filter((level) => level > 0),
    recentHeavyFlowDays: logs.filter((log) => log.flow === 'HEAVY').length,
  });

  const dietView = await getDietScoreView(
    userId,
    settingsToDietSettings(settings),
    dayKey(now),
  );

  return {
    alerts,
    note: INSIGHT_NOTE,
    regularity: {
      confidence: model.confidence,
      averageCycleLength:
        model.computedCycleLength ?? (model.source === 'estimated' ? settings.usualCycleLength : null),
      averagePeriodLength:
        model.computedPeriodLength ?? (model.source === 'estimated' ? settings.usualPeriodLength : null),
      variabilitySd: model.variabilitySd,
      cyclesLogged: cycleRows.length,
    },
    dietaryNote: dietView.lowIntake ? LOW_INTAKE_MESSAGE : null,
    allClear: alerts.length === 0 && !dietView.lowIntake,
  };
}
