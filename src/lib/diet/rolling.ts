import { SCORING_CONFIG, type ScoringConfig } from '@/config/scoring';
import { dayKey } from '@/lib/date';
import type { Phase } from '@/config/cycle';
import { scoreDay } from './score';
import { LOW_INTAKE_MESSAGE, tipsFor } from './tips';
import type { DietInputs, DietScoreResult } from './types';

export interface DayInput {
  date: Date;
  inputs: DietInputs;
}

export interface RollingResult {
  /** Mean of the day totals in the window, rounded to 1 decimal. */
  average: number;
  days: { date: string; total: number; calories: number }[];
  lowIntake: boolean;
  lowIntakeMessage?: string;
  /** Tips for the most recent day in the window. */
  tips: string[];
  flagCounts: { emptyDays: number; onlyProcessedDays: number };
}

/**
 * 7-day rolling diet score (spec §2E).
 *
 * Important: days with nothing logged are **excluded** from the mean rather than
 * counted as zero. Punishing a missed log would be both wrong and unkind — the
 * app has no idea whether the user ate or simply did not record it.
 */
export function scoreRolling(
  input: DayInput[],
  config: ScoringConfig = SCORING_CONFIG,
  phase?: Phase | 'unknown',
): RollingResult {
  const results: { date: Date; result: DietScoreResult }[] = input.map((d) => ({
    date: d.date,
    result: scoreDay(d.inputs, config),
  }));

  const logged = results.filter((r) => !r.result.flags.emptyDay);
  const average =
    logged.length === 0
      ? 0
      : Math.round((logged.reduce((s, r) => s + r.result.total, 0) / logged.length) * 10) / 10;

  // ── The low-intake guard ────────────────────────────────────────────────
  // Deliberately based on *repeated* very low energy intake, and it lowers the
  // tone of the score rather than rewarding restriction with a high number.
  const lowDays = logged.filter((r) => r.result.totals.calories < config.lowIntake.kcalThreshold);
  const lowIntake = lowDays.length >= config.lowIntake.minDays;

  const latest = results.length > 0 ? results[results.length - 1].result : null;
  const tips = latest ? tipsFor(latest, phase) : [];

  return {
    average,
    days: results.map((r) => ({
      date: dayKey(r.date),
      total: r.result.total,
      calories: Math.round(r.result.totals.calories),
    })),
    lowIntake,
    lowIntakeMessage: lowIntake ? LOW_INTAKE_MESSAGE : undefined,
    tips,
    flagCounts: {
      emptyDays: results.filter((r) => r.result.flags.emptyDay).length,
      onlyProcessedDays: results.filter((r) => r.result.flags.onlyProcessed).length,
    },
  };
}

/** Per-user values needed to build a "nothing logged" placeholder day. */
export interface WindowDefaults {
  waterTargetMl: number;
  proteinPerKg: number;
  dietPreference: DietInputs['dietPreference'];
}

/** Fills a window of consecutive days, defaulting missing days to "nothing logged". */
export function buildWindow(
  endDate: Date,
  days: number,
  lookup: (date: Date) => DietInputs | null,
  addDays: (date: Date, n: number) => Date,
  defaults: WindowDefaults,
): DayInput[] {
  const empty: DietInputs = {
    foods: [],
    waterMl: null,
    waterTargetMl: defaults.waterTargetMl,
    proteinPerKg: defaults.proteinPerKg,
    dietPreference: defaults.dietPreference,
  };
  const out: DayInput[] = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const date = addDays(endDate, -i);
    out.push({ date, inputs: lookup(date) ?? empty });
  }
  return out;
}
