import type { CycleEntry } from '@prisma/client';
import type { CycleRecord } from '@/lib/cycle';

/**
 * `@db.Date` columns store a calendar date with no time zone. Prisma serialises
 * a JS `Date` by taking its **UTC** date part, so every write goes through
 * `dayKeyToDbDate`, which builds a UTC-midnight Date from a `YYYY-MM-DD` key.
 *
 * Reads are symmetric: Postgres hands back UTC midnight for the same calendar
 * day, and the domain helpers in `@/lib/date` normalise that to the local day
 * without shifting it (UTC midnight in IST is 05:30 the same morning).
 *
 * Without this, a user in IST who logged 1 January would see it stored as
 * 31 December — a silent off-by-one for the whole app.
 */
export function dayKeyToDbDate(key: string): Date {
  return new Date(`${key}T00:00:00.000Z`);
}

export function dbDateToDayKey(value: Date): string {
  return value.toISOString().slice(0, 10);
}

/** Prisma row → the pure domain shape used by the cycle engine. */
export function toCycleRecord(entry: Pick<CycleEntry, 'startDate' | 'endDate' | 'flow'>): CycleRecord {
  return { startDate: entry.startDate, endDate: entry.endDate, flow: entry.flow };
}
