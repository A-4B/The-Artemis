import { addDays, differenceInCalendarDays, format, isValid, parseISO, startOfDay } from 'date-fns';

/**
 * All date logic works in *local* calendar days. Cycle tracking is a day-level
 * activity, so we normalise every Date to local midnight before comparing.
 */

/** Normalise any Date/string to local midnight. */
export function toDay(date: Date | string): Date {
  const d = typeof date === 'string' ? parseISO(date) : date;
  if (!isValid(d)) throw new Error(`Invalid date: ${String(date)}`);
  return startOfDay(d);
}

/** `yyyy-MM-dd` key used for maps, API payloads and `@db.Date` columns. */
export function dayKey(date: Date | string): string {
  return format(toDay(date), 'yyyy-MM-dd');
}

export function fromDayKey(key: string): Date {
  const d = parseISO(key);
  if (!isValid(d)) throw new Error(`Invalid day key: ${key}`);
  return startOfDay(d);
}

/** Whole calendar days between two dates (b - a). Can be negative. */
export function daysBetween(a: Date | string, b: Date | string): number {
  return differenceInCalendarDays(toDay(b), toDay(a));
}

export function addDaysTo(date: Date | string, days: number): Date {
  return addDays(toDay(date), days);
}

export function isSameDay(a: Date | string, b: Date | string): boolean {
  return daysBetween(a, b) === 0;
}

export function isWithin(date: Date | string, start: Date | string, end: Date | string): boolean {
  return daysBetween(start, date) >= 0 && daysBetween(date, end) >= 0;
}

export function clampNumber(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function clamp01(value: number): number {
  return clampNumber(value, 0, 1);
}

export function round(value: number, decimals = 1): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/** Inclusive list of day keys between two dates. */
export function eachDay(start: Date | string, end: Date | string): Date[] {
  const out: Date[] = [];
  const total = daysBetween(start, end);
  for (let i = 0; i <= total; i += 1) out.push(addDaysTo(start, i));
  return out;
}
