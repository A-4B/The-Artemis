import Link from 'next/link';
import { Banner, Card, SectionTitle } from '@/components/ui';
import { PeriodForm } from '@/components/cycle/PeriodForm';
import { CycleHistoryList } from '@/components/cycle/CycleHistoryList';
import { PHASE_ORDER, phaseTheme } from '@/components/ui/phase';
import { ALERT_DISCLAIMER } from '@/config/app';
import { dayKey } from '@/lib/date';
import { formatDayLabel, formatMonthLabel, monthKey, shiftMonth } from '@/lib/format';
import { getMonthGrid, listCycleEntries } from '@/server/cycle';
import { requireOnboardedSession } from '@/server/pages';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Calendar' };

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTH_PATTERN = /^\d{4}-\d{2}$/;

/** The colour-coded phase calendar (spec §2C) plus period logging (§2B). */
export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const { userId, settings } = await requireOnboardedSession();
  const params = await searchParams;
  const now = new Date();

  let year = now.getFullYear();
  let monthIndex = now.getMonth();
  if (MONTH_PATTERN.test(params.month ?? '')) {
    const [parsedYear, parsedMonth] = (params.month as string).split('-').map(Number);
    if (parsedMonth >= 1 && parsedMonth <= 12) {
      year = parsedYear;
      monthIndex = parsedMonth - 1;
    }
  }

  const inputs = {
    usualCycleLength: settings.usualCycleLength,
    usualPeriodLength: settings.usualPeriodLength,
  };
  const [grid, history] = await Promise.all([
    getMonthGrid(userId, inputs, year, monthIndex, now),
    listCycleEntries(userId),
  ]);

  const previous = shiftMonth(year, monthIndex, -1);
  const next = shiftMonth(year, monthIndex, 1);
  const todayKey = dayKey(now);

  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Calendar</h1>
        <p className="text-sm text-ink-500 dark:text-ink-400">
          Colours show your estimated phase. Everything is built from your own logs.
        </p>
      </header>

      <Card className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <Link
            href={`/calendar?month=${monthKey(previous.year, previous.month)}`}
            className="inline-flex h-9 items-center rounded-full border border-lavender-200 px-3 text-sm font-medium hover:bg-lavender-50 dark:border-ink-700 dark:hover:bg-ink-700"
            aria-label="Previous month"
          >
            ‹ Prev
          </Link>
          <h2 className="text-lg font-semibold">{formatMonthLabel(year, monthIndex)}</h2>
          <Link
            href={`/calendar?month=${monthKey(next.year, next.month)}`}
            className="inline-flex h-9 items-center rounded-full border border-lavender-200 px-3 text-sm font-medium hover:bg-lavender-50 dark:border-ink-700 dark:hover:bg-ink-700"
            aria-label="Next month"
          >
            Next ›
          </Link>
        </div>

        <table className="w-full border-separate border-spacing-1 text-center text-sm">
          <caption className="sr-only">
            Phase calendar for {formatMonthLabel(year, monthIndex)}
          </caption>
          <thead>
            <tr>
              {WEEKDAYS.map((day) => (
                <th key={day} scope="col" className="pb-1 text-xs font-medium text-ink-500 dark:text-ink-400">
                  {day.slice(0, 1)}
                  <span className="sr-only">{day}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[0, 1, 2, 3, 4, 5].map((week) => (
              <tr key={week}>
                {grid.days.slice(week * 7, week * 7 + 7).map((day) => {
                  const theme = phaseTheme(day.phase);
                  return (
                    <td key={day.date}>
                      <span
                        className={[
                          'flex h-10 w-10 flex-col items-center justify-center rounded-xl text-xs',
                          day.inMonth ? `${theme.cell} ${theme.cellText}` : 'opacity-35',
                          day.isToday ? 'ring-2 ring-lavender-600' : '',
                          day.isPredicted ? 'border border-dashed border-ink-400/60' : '',
                        ].join(' ')}
                      >
                        <span className="font-medium">{day.dayOfMonth}</span>
                        {day.dayOfCycle && day.inMonth ? (
                          <span className="text-[9px] leading-none opacity-80">{day.dayOfCycle}</span>
                        ) : null}
                        <span className="sr-only">
                          {day.date} — {theme.label}
                          {day.dayOfCycle ? `, day ${day.dayOfCycle} of cycle` : ''}
                          {day.isPredicted ? ', predicted' : ''}
                        </span>
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>

        <ul className="flex flex-wrap gap-3 pt-1 text-xs">
          {PHASE_ORDER.map((phase) => (
            <li key={phase} className="flex items-center gap-1.5">
              <span aria-hidden className={`h-2.5 w-2.5 rounded-full ${phaseTheme(phase).dot}`} />
              {phaseTheme(phase).label}
            </li>
          ))}
          <li className="flex items-center gap-1.5 text-ink-500 dark:text-ink-400">
            <span aria-hidden className="h-2.5 w-2.5 rounded border border-dashed border-ink-400" />
            predicted
          </li>
        </ul>
        <p className="text-xs text-ink-500 dark:text-ink-400">{ALERT_DISCLAIMER}</p>
      </Card>

      {grid.upcoming.length > 0 ? (
        <Card>
          <SectionTitle>Coming up</SectionTitle>
          <ul className="space-y-2 text-sm">
            {grid.upcoming.slice(0, 3).map((cycle) => (
              <li key={cycle.start} className="flex flex-wrap justify-between gap-2">
                <span>
                  Period from <strong>{formatDayLabel(cycle.start)}</strong> to{' '}
                  {formatDayLabel(cycle.periodEnd)}
                </span>
                <span className="text-ink-500 dark:text-ink-400">
                  ovulation around {formatDayLabel(cycle.ovulationWindow.start)} –{' '}
                  {formatDayLabel(cycle.ovulationWindow.end)}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-ink-500 dark:text-ink-400">
            Estimates only — CycleSense is not a contraceptive.
          </p>
        </Card>
      ) : (
        <Banner tone="info">
          Predictions will appear once you have logged at least one period.
        </Banner>
      )}

      <Card>
        <SectionTitle hint="Backdating is fine">Log or correct a period</SectionTitle>
        <PeriodForm todayKey={todayKey} />
      </Card>

      <section className="space-y-3">
        <SectionTitle>Period history</SectionTitle>
        <CycleHistoryList items={history} todayKey={todayKey} />
      </section>
    </div>
  );
}
