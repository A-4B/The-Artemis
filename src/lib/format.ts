import { format, parseISO } from 'date-fns';
import { fromDayKey, isSameDay, addDaysTo, toDay } from './date';

/** Human-friendly labels for day keys, used across every page. */

export function formatDayLabel(dayKey: string, now: Date = new Date()): string {
  const date = fromDayKey(dayKey);
  if (isSameDay(date, now)) return 'Today';
  if (isSameDay(date, addDaysTo(now, -1))) return 'Yesterday';
  if (isSameDay(date, addDaysTo(now, 1))) return 'Tomorrow';
  return format(date, 'EEE d MMM');
}

export function formatLongDay(dayKey: string): string {
  return format(fromDayKey(dayKey), 'EEEE, d MMMM yyyy');
}

export function formatMonthLabel(year: number, monthIndex: number): string {
  return format(new Date(year, monthIndex, 1), 'MMMM yyyy');
}

/** `yyyy-MM` key for the calendar query string. */
export function monthKey(year: number, monthIndex: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
}

export function shiftMonth(year: number, monthIndex: number, delta: number): { year: number; month: number } {
  const date = new Date(year, monthIndex + delta, 1);
  return { year: date.getFullYear(), month: date.getMonth() };
}

export function formatScore(value: number): string {
  return (Math.round(value * 10) / 10).toFixed(1);
}

export function formatWater(ml: number | null | undefined): string {
  const value = ml ?? 0;
  if (value >= 1000) return `${(value / 1000).toFixed(value % 1000 === 0 ? 0 : 1)} L`;
  return `${value} ml`;
}

export function describeDays(days: number | null): string {
  if (days === null) return 'Not enough data yet';
  if (days === 0) return 'Expected today';
  if (days === 1) return 'In about 1 day';
  if (days > 1) return `In about ${days} days`;
  return `${Math.abs(days)} day${Math.abs(days) === 1 ? '' : 's'} later than expected`;
}

/** ISO day key from a Date, in the user's local calendar. */
export function toDayKey(date: Date | string): string {
  return format(toDay(date), 'yyyy-MM-dd');
}

export function parseDayKeyStrict(dayKey: string): Date {
  return parseISO(dayKey);
}
