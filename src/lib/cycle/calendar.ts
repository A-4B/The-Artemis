import { addDays, startOfWeek } from 'date-fns';
import { dayKey } from '@/lib/date';
import { phaseForDate } from './predict';
import type { CycleModel, PhaseOrUnknown } from './types';

/** One cell of the calendar grid. */
export interface CalendarDay {
  date: string;
  dayOfMonth: number;
  /** False for the leading/trailing days that pad the grid. */
  inMonth: boolean;
  isToday: boolean;
  phase: PhaseOrUnknown;
  dayOfCycle: number | null;
  /** True when the cycle length came from a prediction, not a logged next period. */
  isPredicted: boolean;
}

/**
 * A 6-week (42-day), Monday-first grid colour-coded by phase (spec §2C).
 * Pure, so it can be unit-tested or rendered on the server.
 */
export function buildMonthGrid(
  model: CycleModel,
  year: number,
  month: number,
  today: Date = new Date(),
): CalendarDay[] {
  const first = new Date(year, month, 1);
  const gridStart = startOfWeek(first, { weekStartsOn: 1 });
  const todayKeyValue = dayKey(today);

  const days: CalendarDay[] = [];
  for (let i = 0; i < 42; i += 1) {
    const date = addDays(gridStart, i);
    const result = phaseForDate(date, model);
    const key = dayKey(date);
    days.push({
      date: key,
      dayOfMonth: date.getDate(),
      inMonth: date.getMonth() === month && date.getFullYear() === year,
      isToday: key === todayKeyValue,
      phase: result.phase,
      dayOfCycle: result.dayOfCycle,
      isPredicted: result.isPredictedCycle,
    });
  }
  return days;
}
