import Link from 'next/link';
import { Banner, Card, Stat } from '@/components/ui';
import { PrintButton } from '@/components/report/PrintButton';
import { ALERT_DISCLAIMER, APP, SCORE_DISCLAIMER } from '@/config/app';
import { SCORING_MAX } from '@/config/scoring';
import { addDaysTo, dayKey, daysBetween } from '@/lib/date';
import { formatLongDay, formatMonthLabel, formatScore, monthKey } from '@/lib/format';
import { FLOW_LABELS } from '@/lib/labels';
import { getCycleSnapshot, listCycleEntries } from '@/server/cycle';
import { getDietTrend } from '@/server/diet';
import { getInsights } from '@/server/insights';
import { requireOnboardedSession } from '@/server/pages';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Monthly report' };

const MONTH_PATTERN = /^\d{4}-\d{2}$/;

/**
 * A one-month summary the user can print or save as a PDF to share with a
 * doctor (spec §2F). Everything on it comes from the user's own logs, and the
 * page is explicit that it is not a medical document.
 */
export default async function ReportPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const { userId, settings } = await requireOnboardedSession();
  const params = await searchParams;

  const now = new Date();
  const monthParam = MONTH_PATTERN.test(params.month ?? '')
    ? (params.month as string)
    : monthKey(now.getFullYear(), now.getMonth());
  const [year, monthNumber] = monthParam.split('-').map(Number);

  const monthStart = `${monthParam}-01`;
  const daysInMonth = new Date(year, monthNumber, 0).getDate();
  const monthEnd = `${monthParam}-${String(daysInMonth).padStart(2, '0')}`;
  const todayKey = dayKey(now);

  const inputs = {
    usualCycleLength: settings.usualCycleLength,
    usualPeriodLength: settings.usualPeriodLength,
  };
  const dietSettings = {
    waterTargetMl: settings.waterTargetMl,
    weightKg: settings.weightKg,
    proteinTargetGPerKg: settings.proteinTargetGPerKg,
    dietPreference: settings.dietPreference,
  };

  const [snapshot, entries, insights] = await Promise.all([
    getCycleSnapshot(userId, inputs),
    listCycleEntries(userId),
    getInsights(userId),
  ]);

  const lastDay = monthEnd < todayKey ? monthEnd : todayKey;
  const daysBack = Math.max(1, Math.min(daysInMonth, daysBetween(monthStart, lastDay) + 1));
  const trend = await getDietTrend(userId, dietSettings, daysBack, lastDay);

  const inMonth = entries.filter(
    (entry) => entry.startDate >= monthStart && entry.startDate <= monthEnd,
  );
  const scoredDays = trend.filter((day) => day.calories > 0);
  const averageScore =
    scoredDays.length === 0
      ? null
      : Math.round((scoredDays.reduce((sum, day) => sum + day.total, 0) / scoredDays.length) * 10) / 10;

  return (
    <div className="space-y-6 print:space-y-4">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              {formatMonthLabel(year, monthNumber - 1)}
            </h1>
            <p className="text-sm text-ink-500 dark:text-ink-400">
              {settings.nickname} · generated {formatLongDay(todayKey)}
            </p>
          </div>
          <div className="flex gap-2 print:hidden">
            <Link
              href="/dashboard"
              className="inline-flex items-center rounded-full border border-lavender-200 px-3 py-2 text-sm font-medium text-ink-700 hover:bg-lavender-50 dark:border-ink-700 dark:text-ink-50 dark:hover:bg-ink-700"
            >
              Back to dashboard
            </Link>
            <PrintButton />
          </div>
        </div>
      </header>

      <Banner tone="info" title="About this report">
        This is a summary of what <strong>you</strong> logged in {APP.name}. It is not a medical
        document or a diagnosis. {ALERT_DISCLAIMER}
      </Banner>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Cycles logged" value={snapshot.cyclesLogged} />
        <Stat
          label="Average cycle"
          value={snapshot.averageCycleLength ? `${snapshot.averageCycleLength} d` : '—'}
          hint={snapshot.lengthSource === 'estimated' ? 'estimated' : 'from your logs'}
        />
        <Stat
          label="Average period"
          value={snapshot.averagePeriodLength ? `${snapshot.averagePeriodLength} d` : '—'}
        />
        <Stat
          label="Avg diet score"
          value={averageScore === null ? '—' : formatScore(averageScore)}
          hint={`out of ${SCORING_MAX}`}
        />
      </section>

      <Card className="print:border-0 print:shadow-none">
        <h2 className="font-semibold">Periods logged this month</h2>
        {inMonth.length === 0 ? (
          <p className="mt-1 text-sm text-ink-500 dark:text-ink-400">
            No period start was logged in this month.
          </p>
        ) : (
          <ul className="mt-2 space-y-1 text-sm">
            {inMonth.map((entry) => (
              <li key={entry.id} className="flex flex-wrap justify-between gap-2">
                <span>
                  {formatLongDay(entry.startDate)}
                  {entry.endDate ? ` → ${formatLongDay(entry.endDate)}` : ' (end not logged)'}
                </span>
                <span className="text-ink-500 dark:text-ink-400">
                  {entry.periodLength ? `${entry.periodLength} days` : ''}
                  {entry.flow ? ` · ${FLOW_LABELS[entry.flow]}` : ''}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="print:border-0 print:shadow-none">
        <h2 className="font-semibold">Diet score, day by day</h2>
        {scoredDays.length === 0 ? (
          <p className="mt-1 text-sm text-ink-500 dark:text-ink-400">
            No meals were logged in this month.
          </p>
        ) : (
          <ul className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1 text-sm sm:grid-cols-3">
            {scoredDays.map((day) => (
              <li key={day.date} className="flex justify-between gap-2">
                <span>{day.date.slice(8)}</span>
                <span className="tabular-nums">{formatScore(day.total)}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-xs leading-relaxed text-ink-500 dark:text-ink-400">
          {SCORE_DISCLAIMER}
        </p>
      </Card>

      <Card className="print:border-0 print:shadow-none">
        <h2 className="font-semibold">Gentle notes</h2>
        {insights.alerts.length === 0 ? (
          <p className="mt-1 text-sm text-ink-500 dark:text-ink-400">
            Nothing stood out from your logs. {insights.note}
          </p>
        ) : (
          <ul className="mt-2 space-y-2 text-sm">
            {insights.alerts.map((alert) => (
              <li key={alert.id}>
                <p className="font-medium">{alert.title}</p>
                <p className="text-ink-500 dark:text-ink-400">{alert.body}</p>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <p className="text-xs text-ink-500 dark:text-ink-400 print:hidden">
        Print or save this page as a PDF to share it. Nothing is uploaded anywhere by this step.
      </p>
    </div>
  );
}
