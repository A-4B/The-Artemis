import { CYCLE } from '@/config/cycle';
import { addDaysTo, clampNumber, daysBetween, toDay } from '@/lib/date';
import type { CycleModel, ForecastCycle, PhaseResult } from './types';

/** Mid-point of the luteal range (12–16 → 14). Never a hardcoded "day 14". */
export const MID_LUTEAL_DAYS = Math.round((CYCLE.lutealMinDays + CYCLE.lutealMaxDays) / 2);

/**
 * Estimate the ovulation window for a cycle.
 *
 * Spec §2C: ovulation is derived *backwards* from the predicted next period
 * start (`nextStart - luteal`), never from a fixed day number, and is shown as a
 * range of about 3 days because the estimate carries real uncertainty.
 */
export function ovulationWindowFor(
  cycleStart: Date,
  nextStart: Date,
  periodEnd: Date,
): { start: Date; end: Date } {
  const center = addDaysTo(nextStart, -MID_LUTEAL_DAYS);
  const half = Math.floor((CYCLE.ovulationWindowDays - 1) / 2);
  let start = addDaysTo(center, -half);
  let end = addDaysTo(center, CYCLE.ovulationWindowDays - 1 - half);

  // Keep the window inside this cycle: after bleeding, before the next period.
  const earliest = addDaysTo(periodEnd, 1);
  const latest = addDaysTo(nextStart, -1);
  if (daysBetween(start, earliest) > 0) start = earliest;
  if (daysBetween(latest, end) > 0) end = latest;
  if (daysBetween(start, end) < 0) end = start;

  return { start, end };
}

/**
 * Resolve the phase for a specific calendar day.
 *
 * Order of resolution (spec §2C):
 *  1. Menstrual  — day 1 until bleeding ends
 *  2. Ovulation  — the estimated window (checked before follicular so a short
 *                  cycle cannot swallow the window)
 *  3. Follicular — after bleeding, before the ovulation window
 *  4. Luteal     — after ovulation until the next period
 */
export function phaseForDate(date: Date, model: CycleModel): PhaseResult {
  const day = toDay(date);
  const empty: PhaseResult = {
    phase: 'unknown',
    dayOfCycle: null,
    cycleStart: null,
    cycleEnd: null,
    ovulationWindow: null,
    cycleLengthUsed: null,
    isPredictedCycle: false,
  };
  if (model.sorted.length === 0) return empty;

  // Latest logged start on or before `day` (skipping future-dated entries).
  let idx = -1;
  for (let i = 0; i < model.sorted.length; i += 1) {
    if (daysBetween(model.sorted[i].startDate, day) >= 0) idx = i;
    else break;
  }
  // Day predates every logged cycle → we genuinely cannot phase it.
  if (idx === -1) return empty;

  const cycleStart = model.sorted[idx].startDate;
  const nextLogged = model.sorted[idx + 1];
  const isPredictedCycle = !nextLogged;
  const cycleLengthUsed = nextLogged
    ? daysBetween(cycleStart, nextLogged.startDate)
    : model.effectiveCycleLength;
  const nextStart = nextLogged ? nextLogged.startDate : addDaysTo(cycleStart, cycleLengthUsed);
  const cycleEnd = addDaysTo(nextStart, -1);

  const periodLengthUsed = model.sorted[idx].endDate
    ? daysBetween(cycleStart, model.sorted[idx].endDate as Date) + 1
    : model.effectivePeriodLength;
  let periodEnd = addDaysTo(cycleStart, Math.max(periodLengthUsed, 1) - 1);
  if (daysBetween(cycleEnd, periodEnd) > 0) periodEnd = cycleEnd;

  const ovulationWindow = ovulationWindowFor(cycleStart, nextStart, periodEnd);
  const dayOfCycle = daysBetween(cycleStart, day) + 1;

  let phase: PhaseResult['phase'];
  if (daysBetween(day, periodEnd) >= 0) phase = 'menstrual';
  else if (daysBetween(ovulationWindow.start, day) >= 0 && daysBetween(day, ovulationWindow.end) >= 0)
    phase = 'ovulation';
  // `daysBetween(a, b)` is (b - a), so a positive value means the day sits
  // *before* the ovulation window → follicular; otherwise it is post-ovulation.
  else if (daysBetween(day, ovulationWindow.start) > 0) phase = 'follicular';
  else phase = 'luteal';

  return {
    phase,
    dayOfCycle,
    cycleStart,
    cycleEnd,
    ovulationWindow,
    cycleLengthUsed,
    isPredictedCycle,
  };
}

/** Day-of-cycle for today, or null when there is no history at all. */
export function currentPhase(now: Date, model: CycleModel): PhaseResult {
  return phaseForDate(now, model);
}

/**
 * A forward strip of cycles for the dashboard/calendar "upcoming" view.
 * Real logged cycles are used where they exist; the rest are predicted.
 */
export function upcomingCycles(model: CycleModel, count = 3, from: Date = new Date()): ForecastCycle[] {
  if (model.sorted.length === 0) return [];
  const cycleLen = model.effectiveCycleLength;
  const periodLen = model.effectivePeriodLength;
  const lastActualIndex = model.sorted.length - 1;
  const today = toDay(from);

  let idx = 0;
  for (let i = 0; i <= lastActualIndex; i += 1) {
    if (daysBetween(model.sorted[i].startDate, today) >= 0) idx = i;
    else break;
  }

  const startFor = (j: number): { start: Date; isPredicted: boolean } => {
    if (j <= lastActualIndex) {
      return { start: model.sorted[j].startDate, isPredicted: false };
    }
    const extra = j - lastActualIndex;
    const tail = addDaysTo(model.sorted[lastActualIndex].startDate, cycleLen * extra);
    return { start: tail, isPredicted: true };
  };

  const out: ForecastCycle[] = [];
  for (let k = 0; k < count; k += 1) {
    const j = idx + k;
    const { start, isPredicted } = startFor(j);
    const next = j + 1 <= lastActualIndex ? model.sorted[j + 1].startDate : null;
    const end = next ? addDaysTo(next, -1) : addDaysTo(start, cycleLen - 1);
    let periodEnd = addDaysTo(start, Math.max(periodLen, 1) - 1);
    if (daysBetween(end, periodEnd) > 0) periodEnd = end;
    const ovulationWindow = ovulationWindowFor(start, addDaysTo(end, 1), periodEnd);
    out.push({ start, end, periodEnd, ovulationWindow, isPredicted });
  }
  return out;
}

/** Days remaining until the next predicted period (negative once overdue). */
export function daysUntilNextPeriod(now: Date, model: CycleModel): number | null {
  if (!model.nextPredictedStart) return null;
  return daysBetween(now, model.nextPredictedStart);
}

export { clampNumber };
