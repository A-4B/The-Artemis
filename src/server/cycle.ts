import type { FlowIntensity } from '@prisma/client';
import { PHASE_INFO, type Phase } from '@/config/cycle';
import {
  buildCycleModel,
  buildMonthGrid,
  daysUntilNextPeriod,
  phaseForDate,
  upcomingCycles,
  type CalendarDay,
  type ConfidenceLevel,
  type CycleModel,
  type ForecastCycle,
  type PhaseOrUnknown,
} from '@/lib/cycle';
import { decryptField, encryptField } from '@/lib/crypto';
import { dayKey, daysBetween } from '@/lib/date';
import { prisma } from '@/lib/db';
import type { CycleCreateInput, CycleUpdateInput } from '@/lib/validation';
import { dbDateToDayKey, dayKeyToDbDate, toCycleRecord } from './shared';

/**
 * Everything the cycle-aware UI needs, already serialised to plain JSON so it can
 * cross the server/client boundary.
 */
export interface CycleSnapshot {
  today: string;
  phase: PhaseOrUnknown;
  phaseLabel: string;
  dayOfCycle: number | null;
  cycleStart: string | null;
  cycleEnd: string | null;
  ovulationWindow: { start: string; end: string } | null;
  nextPeriodStart: string | null;
  daysUntilNextPeriod: number | null;
  averageCycleLength: number | null;
  averagePeriodLength: number | null;
  confidence: ConfidenceLevel;
  /** "estimated" until enough cycles are logged, then "computed". */
  lengthSource: 'computed' | 'estimated';
  cyclesLogged: number;
  /** True when the current cycle length is a prediction rather than a logged next period. */
  isPredictedCycle: boolean;
  phaseInfo: (typeof PHASE_INFO)[Phase] | null;
  history: CycleHistoryItem[];
}

export interface CycleHistoryItem {
  id: string;
  startDate: string;
  endDate: string | null;
  flow: FlowIntensity | null;
  notes: string | null;
  /** Gap to the *next* logged period, i.e. this cycle's length (null for the latest). */
  cycleLength: number | null;
  periodLength: number | null;
}

export interface CycleModelInputs {
  usualCycleLength: number;
  usualPeriodLength: number;
}

export async function listCycleEntries(userId: string): Promise<CycleHistoryItem[]> {
  const rows = await prisma.cycleEntry.findMany({
    where: { userId },
    orderBy: { startDate: 'asc' },
  });

  return rows.map((row, index) => {
    const start = dbDateToDayKey(row.startDate);
    const end = row.endDate ? dbDateToDayKey(row.endDate) : null;
    const next = rows[index + 1];
    return {
      id: row.id,
      startDate: start,
      endDate: end,
      flow: row.flow,
      notes: decryptField(row.notes),
      cycleLength: next ? daysBetween(row.startDate, next.startDate) : null,
      periodLength: row.endDate ? daysBetween(row.startDate, row.endDate) + 1 : null,
    };
  });
}

/** Build the pure cycle model from the user's logs + their onboarding defaults. */
export async function loadCycleModel(userId: string, inputs: CycleModelInputs): Promise<CycleModel> {
  const rows = await prisma.cycleEntry.findMany({
    where: { userId },
    orderBy: { startDate: 'asc' },
  });
  return buildCycleModel({ cycles: rows.map(toCycleRecord), ...inputs });
}

/** Convenience wrapper used by the dashboard, calendar and insights pages. */
export async function getCycleSnapshot(
  userId: string,
  inputs: CycleModelInputs,
  now: Date = new Date(),
): Promise<CycleSnapshot> {
  const [model, history] = await Promise.all([
    loadCycleModel(userId, inputs),
    listCycleEntries(userId),
  ]);

  const phase = phaseForDate(now, model);
  const today = dayKey(now);

  return {
    today,
    phase: phase.phase,
    phaseLabel: phase.phase === 'unknown' ? 'Not enough data yet' : PHASE_INFO[phase.phase].label,
    dayOfCycle: phase.dayOfCycle,
    cycleStart: phase.cycleStart ? dayKey(phase.cycleStart) : null,
    cycleEnd: phase.cycleEnd ? dayKey(phase.cycleEnd) : null,
    ovulationWindow: phase.ovulationWindow
      ? { start: dayKey(phase.ovulationWindow.start), end: dayKey(phase.ovulationWindow.end) }
      : null,
    nextPeriodStart: model.nextPredictedStart ? dayKey(model.nextPredictedStart) : null,
    daysUntilNextPeriod: daysUntilNextPeriod(now, model),
    averageCycleLength: model.computedCycleLength ?? model.effectiveCycleLength,
    averagePeriodLength: model.computedPeriodLength ?? model.effectivePeriodLength,
    confidence: model.confidence,
    lengthSource: model.source,
    cyclesLogged: history.length,
    isPredictedCycle: phase.isPredictedCycle,
    phaseInfo: phase.phase === 'unknown' ? null : PHASE_INFO[phase.phase],
    history,
  };
}

export async function getMonthGrid(
  userId: string,
  inputs: CycleModelInputs,
  year: number,
  month: number,
  now: Date = new Date(),
): Promise<{ days: CalendarDay[]; upcoming: CalendarForecast[] }> {
  const model = await loadCycleModel(userId, inputs);
  return {
    days: buildMonthGrid(model, year, month, now),
    upcoming: upcomingCycles(model, 6, now).map(toForecastDto),
  };
}

export interface CalendarForecast {
  start: string;
  end: string;
  periodEnd: string;
  ovulationWindow: { start: string; end: string };
  isPredicted: boolean;
}

function toForecastDto(cycle: ForecastCycle): CalendarForecast {
  return {
    start: dayKey(cycle.start),
    end: dayKey(cycle.end),
    periodEnd: dayKey(cycle.periodEnd),
    ovulationWindow: { start: dayKey(cycle.ovulationWindow.start), end: dayKey(cycle.ovulationWindow.end) },
    isPredicted: cycle.isPredicted,
  };
}

// ── mutations ───────────────────────────────────────────────────────────────

export async function createCycleEntry(userId: string, input: CycleCreateInput): Promise<{ id: string }> {
  const row = await prisma.cycleEntry.upsert({
    where: { userId_startDate: { userId, startDate: dayKeyToDbDate(input.startDate) } },
    update: {
      endDate: input.endDate ? dayKeyToDbDate(input.endDate) : null,
      flow: input.flow ?? null,
      notes: input.notes ? encryptField(input.notes) : null,
    },
    create: {
      userId,
      startDate: dayKeyToDbDate(input.startDate),
      endDate: input.endDate ? dayKeyToDbDate(input.endDate) : null,
      flow: input.flow ?? null,
      notes: input.notes ? encryptField(input.notes) : null,
    },
  });
  return { id: row.id };
}

export async function updateCycleEntry(
  userId: string,
  id: string,
  input: CycleUpdateInput,
): Promise<void> {
  const existing = await prisma.cycleEntry.findFirst({ where: { id, userId } });
  if (!existing) throw new Error('Cycle entry not found.');

  await prisma.cycleEntry.update({
    where: { id },
    data: {
      startDate: input.startDate ? dayKeyToDbDate(input.startDate) : undefined,
      endDate:
        input.endDate === undefined ? undefined : input.endDate ? dayKeyToDbDate(input.endDate) : null,
      flow: input.flow === undefined ? undefined : input.flow ?? null,
      notes: input.notes === undefined ? undefined : input.notes ? encryptField(input.notes) : null,
    },
  });
}

export async function deleteCycleEntry(userId: string, id: string): Promise<void> {
  await prisma.cycleEntry.deleteMany({ where: { id, userId } });
}

/** Exported for the account export endpoint. */
export async function exportCycleRows(userId: string) {
  const rows = await prisma.cycleEntry.findMany({ where: { userId }, orderBy: { startDate: 'asc' } });
  return rows.map((row) => ({
    startDate: dbDateToDayKey(row.startDate),
    endDate: row.endDate ? dbDateToDayKey(row.endDate) : null,
    flow: row.flow,
    notes: decryptField(row.notes),
  }));
}
