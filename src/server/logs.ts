import type { FlowIntensity, Mood, Symptom } from '@prisma/client';
import type { CycleModel, PhaseOrUnknown } from '@/lib/cycle';
import { phaseForDate } from '@/lib/cycle';
import { decryptField, encryptField } from '@/lib/crypto';
import { fromDayKey, dayKey } from '@/lib/date';
import { prisma } from '@/lib/db';
import type { DailyLogInput } from '@/lib/validation';
import { dbDateToDayKey, dayKeyToDbDate } from './shared';

/** A daily log, serialised (notes decrypted) for the client. */
export interface DailyLogDto {
  date: string;
  mood: Mood | null;
  energy: number | null;
  painLevel: number | null;
  symptoms: Symptom[];
  headache: boolean;
  bloating: boolean;
  acne: boolean;
  sleepHours: number | null;
  waterMl: number | null;
  flow: FlowIntensity | null;
  notes: string | null;
}

function toDto(row: {
  date: Date;
  mood: Mood | null;
  energy: number | null;
  painLevel: number | null;
  symptoms: Symptom[];
  headache: boolean;
  bloating: boolean;
  acne: boolean;
  sleepHours: number | null;
  waterMl: number | null;
  flow: FlowIntensity | null;
  notes: string | null;
}): DailyLogDto {
  return {
    date: dbDateToDayKey(row.date),
    mood: row.mood,
    energy: row.energy,
    painLevel: row.painLevel,
    symptoms: row.symptoms,
    headache: row.headache,
    bloating: row.bloating,
    acne: row.acne,
    sleepHours: row.sleepHours,
    waterMl: row.waterMl,
    flow: row.flow,
    notes: decryptField(row.notes),
  };
}

export async function getDailyLog(userId: string, dateKey: string): Promise<DailyLogDto | null> {
  const row = await prisma.dailyLog.findUnique({
    where: { userId_date: { userId, date: dayKeyToDbDate(dateKey) } },
  });
  return row ? toDto(row) : null;
}

export async function listDailyLogs(
  userId: string,
  fromKey: string,
  toKey: string,
): Promise<DailyLogDto[]> {
  const rows = await prisma.dailyLog.findMany({
    where: { userId, date: { gte: dayKeyToDbDate(fromKey), lte: dayKeyToDbDate(toKey) } },
    orderBy: { date: 'asc' },
  });
  return rows.map(toDto);
}

/** Create-or-replace the log for one calendar day. */
export async function upsertDailyLog(userId: string, input: DailyLogInput): Promise<DailyLogDto> {
  const date = dayKeyToDbDate(input.date);
  const shared = {
    mood: input.mood ?? null,
    energy: input.energy ?? null,
    painLevel: input.painLevel ?? null,
    symptoms: input.symptoms ?? [],
    headache: input.headache ?? false,
    bloating: input.bloating ?? false,
    acne: input.acne ?? false,
    sleepHours: input.sleepHours ?? null,
    waterMl: input.waterMl ?? null,
    flow: input.flow ?? null,
    notes: input.notes ? encryptField(input.notes) : null,
  };

  const row = await prisma.dailyLog.upsert({
    where: { userId_date: { userId, date } },
    update: shared,
    create: { userId, date, ...shared },
  });
  return toDto(row);
}

/**
 * Nudge the water counter for a day (the dashboard's "+250 ml" tap).
 * Clamped to a sane range so a stuck button can never store nonsense.
 */
export async function adjustWater(userId: string, dateKey: string, deltaMl: number): Promise<number> {
  const existing = await getDailyLog(userId, dateKey);
  const next = Math.max(0, Math.min(10_000, (existing?.waterMl ?? 0) + deltaMl));
  await upsertDailyLog(userId, { date: dateKey, waterMl: next });
  return next;
}

export async function deleteDailyLog(userId: string, dateKey: string): Promise<void> {
  await prisma.dailyLog.deleteMany({
    where: { userId, date: dayKeyToDbDate(dateKey) },
  });
}

/** Symptom frequency grouped by cycle phase, for the "patterns" chart (§2F). */
export interface PhasePatternRow {
  phase: PhaseOrUnknown;
  daysLogged: number;
  averagePain: number;
  averageSleep: number;
  symptomCounts: Partial<Record<Symptom, number>>;
}

export function symptomPatternsByPhase(
  logs: DailyLogDto[],
  model: CycleModel,
  phases: PhaseOrUnknown[],
): PhasePatternRow[] {
  return phases.map((phase) => {
    const inPhase = logs.filter((log) => phaseForDate(fromDayKey(log.date), model).phase === phase);
    const counts: Partial<Record<Symptom, number>> = {};
    for (const log of inPhase) {
      for (const symptom of log.symptoms) counts[symptom] = (counts[symptom] ?? 0) + 1;
    }
    const withPain = inPhase.filter((l) => l.painLevel !== null);
    const withSleep = inPhase.filter((l) => l.sleepHours !== null);
    return {
      phase,
      daysLogged: inPhase.length,
      averagePain: withPain.length
        ? Math.round((withPain.reduce((s, l) => s + (l.painLevel ?? 0), 0) / withPain.length) * 10) / 10
        : 0,
      averageSleep: withSleep.length
        ? Math.round((withSleep.reduce((s, l) => s + (l.sleepHours ?? 0), 0) / withSleep.length) * 10) / 10
        : 0,
      symptomCounts: counts,
    };
  });
}

/** Used by the account export. */
export async function exportDailyLogRows(userId: string): Promise<DailyLogDto[]> {
  const rows = await prisma.dailyLog.findMany({ where: { userId }, orderBy: { date: 'asc' } });
  return rows.map(toDto);
}

export { dayKey };
