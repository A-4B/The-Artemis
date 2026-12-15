import { CYCLE } from '@/config/cycle';
import { addDaysTo, clampNumber, daysBetween, toDay } from '@/lib/date';
import { confidenceFrom } from './confidence';
import type { CycleModel, CycleRecord } from './types';

/** Sort ascending and drop duplicate start days (keeps the richest record). */
export function sortCycles(cycles: CycleRecord[]): CycleRecord[] {
  const byDay = new Map<string, CycleRecord>();
  for (const c of cycles) {
    const key = toDay(c.startDate).toISOString();
    const existing = byDay.get(key);
    if (!existing) {
      byDay.set(key, c);
      continue;
    }
    // Prefer the record that carries an endDate / flow.
    byDay.set(key, {
      startDate: existing.startDate,
      endDate: existing.endDate ?? c.endDate ?? null,
      flow: existing.flow ?? c.flow ?? null,
    });
  }
  return [...byDay.values()]
    .map((c) => ({ ...c, startDate: toDay(c.startDate), endDate: c.endDate ? toDay(c.endDate) : null }))
    // `daysBetween(a, b)` is (b - a), so this sorts oldest → newest.
    .sort((a, b) => daysBetween(b.startDate, a.startDate));
}

/**
 * Gaps between consecutive period starts. A gap outside the plausible range is
 * treated as *missing data* (a long logging gap) rather than a real cycle, and is
 * dropped from the average instead of dragging the prediction off.
 */
export function computeCycleLengths(cycles: CycleRecord[]): { lengths: number[]; dropped: number } {
  const sorted = sortCycles(cycles);
  const lengths: number[] = [];
  let dropped = 0;
  for (let i = 1; i < sorted.length; i += 1) {
    const gap = daysBetween(sorted[i - 1].startDate, sorted[i].startDate);
    if (gap >= CYCLE.plausibleCycleMin && gap <= CYCLE.plausibleCycleMax) lengths.push(gap);
    else if (gap > CYCLE.plausibleCycleMax) dropped += 1;
  }
  return { lengths, dropped };
}

/** Bleeding durations, only where the user logged both start and end. */
export function computePeriodLengths(cycles: CycleRecord[]): number[] {
  return sortCycles(cycles)
    .filter((c) => c.endDate)
    .map((c) => daysBetween(c.startDate, c.endDate as Date) + 1)
    .filter((n) => n >= CYCLE.plausiblePeriodMin && n <= CYCLE.plausiblePeriodMax);
}

/** Mean of the last `n` values (n defaults to the averaging window). */
export function meanOfLast(values: number[], n: number): number | null {
  if (values.length === 0) return null;
  const slice = values.slice(-Math.min(n, values.length));
  return slice.reduce((sum, v) => sum + v, 0) / slice.length;
}

export function standardDeviation(values: number[]): number | null {
  if (values.length < 2) return null;
  const mean = values.reduce((s, v) => s + v, 0) / values.length;
  const variance = values.reduce((s, v) => s + (v - mean) ** 2, 0) / (values.length - 1);
  return Math.sqrt(variance);
}

/** Number of completed cycles that should feed the average (spec §2C: 3–6). */
export function averagingWindow(count: number): number {
  return clampNumber(count, CYCLE.averagingWindowMin, CYCLE.averagingWindowMax);
}

/** The learned replacements for the onboarding's estimated defaults. */
export interface LearnedDefaults {
  /** True once there are enough cycles to stop calling the lengths "estimated". */
  usable: boolean;
  cycleLength: number | null;
  periodLength: number | null;
  cyclesUsed: number;
}

/**
 * Spec §2A: onboarding defaults are marked "estimated" and replaced with computed
 * averages once 3 cycles have been logged. Returns `usable: false` before that so
 * the caller keeps showing the "estimated" badge.
 */
export function learnedDefaults(cycles: CycleRecord[]): LearnedDefaults {
  const sorted = sortCycles(cycles);
  const { lengths } = computeCycleLengths(sorted);
  const periodLengths = computePeriodLengths(sorted);
  // The spec counts *logged periods* (3 cycles logged), not the gaps between
  // them, so a user with three entries has two intervals and clears the bar.
  if (sorted.length < CYCLE.cyclesBeforeLearnedDefaults) {
    return { usable: false, cycleLength: null, periodLength: null, cyclesUsed: lengths.length };
  }
  const window = averagingWindow(lengths.length);
  const recent = lengths.slice(-window);
  const avgCycle = Math.round(recent.reduce((s, v) => s + v, 0) / recent.length);
  const periodWindow = periodLengths.slice(-window);
  const avgPeriod =
    periodWindow.length > 0
      ? Math.round(periodWindow.reduce((s, v) => s + v, 0) / periodWindow.length)
      : null;
  return { usable: true, cycleLength: avgCycle, periodLength: avgPeriod, cyclesUsed: recent.length };
}

export interface BuildModelInput {
  cycles: CycleRecord[];
  /** From settings. Marked "estimated" until 3 cycles have been logged. */
  usualCycleLength: number;
  usualPeriodLength: number;
}

/**
 * Build the full cycle model: averages, learned-vs-estimated lengths, confidence
 * and the predicted next period start.
 *
 * Rules honoured here (spec §2C / §2A):
 *  - never assume 28 days when the user's own data exists,
 *  - predict the next period from the average of the last 3–6 cycles,
 *  - `usesEstimatedCycleLengths` defaults are replaced after 3 cycles.
 */
export function buildCycleModel(input: BuildModelInput): CycleModel {
  const sorted = sortCycles(input.cycles);
  const { lengths } = computeCycleLengths(sorted);
  const periodLengths = computePeriodLengths(sorted);

  const windowSize = averagingWindow(lengths.length);
  const computedCycleLength = meanOfLast(lengths, windowSize);
  const computedPeriodLength = meanOfLast(periodLengths, windowSize);
  const variabilitySd = standardDeviation(lengths.slice(-windowSize));

  const hasComputed = computedCycleLength !== null;
  const source: CycleModel['source'] = hasComputed ? 'computed' : 'estimated';
  const effectiveCycleLength = Math.round(
    clampNumber(
      computedCycleLength ?? input.usualCycleLength,
      CYCLE.plausibleCycleMin,
      CYCLE.plausibleCycleMax,
    ),
  );
  const effectivePeriodLength = Math.round(
    clampNumber(
      computedPeriodLength ?? input.usualPeriodLength,
      CYCLE.plausiblePeriodMin,
      CYCLE.plausiblePeriodMax,
    ),
  );

  const lastStart = sorted.length > 0 ? sorted[sorted.length - 1].startDate : null;
  const nextPredictedStart = lastStart ? addDaysTo(lastStart, effectiveCycleLength) : null;

  return {
    sorted,
    lengths,
    periodLengths,
    computedCycleLength: computedCycleLength === null ? null : Math.round(computedCycleLength * 10) / 10,
    computedPeriodLength: computedPeriodLength === null ? null : Math.round(computedPeriodLength * 10) / 10,
    variabilitySd,
    source,
    effectiveCycleLength,
    effectivePeriodLength,
    cyclesUsed: hasComputed ? lengths.slice(-windowSize).length : 0,
    confidence: confidenceFrom(lengths, variabilitySd),
    lastStart,
    nextPredictedStart,
  };
}
