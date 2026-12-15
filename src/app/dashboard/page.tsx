import Link from 'next/link';
import { Badge, Banner, Button, Card, Stat } from '@/components/ui';
import { ScoreDial } from '@/components/ui/ScoreDial';
import { PHASE_ORDER, phaseTheme } from '@/components/ui/phase';
import { WaterTracker } from '@/components/dashboard/WaterTracker';
import { CycleLengthChart } from '@/components/charts/CycleLengthChart';
import { DietTrendChart } from '@/components/charts/DietTrendChart';
import { SymptomPatternChart } from '@/components/charts/SymptomPatternChart';
import { ALERT_DISCLAIMER, SCORE_DISCLAIMER } from '@/config/app';
import { SCORING_MAX } from '@/config/scoring';
import { addDaysTo, dayKey } from '@/lib/date';
import { describeDays, formatDayLabel, formatLongDay } from '@/lib/format';
import { getCycleSnapshot, loadCycleModel } from '@/server/cycle';
import { getDietScoreView, getDietTrend } from '@/server/diet';
import { getInsights } from '@/server/insights';
import { getDailyLog, listDailyLogs, symptomPatternsByPhase } from '@/server/logs';
import { requireOnboardedSession } from '@/server/pages';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Dashboard' };

const SYMPTOM_WINDOW_DAYS = 90;

/** Today at a glance: phase, next period, diet score, water and quick actions. */
export default async function DashboardPage() {
  const { userId, settings } = await requireOnboardedSession();
  const todayKey = dayKey(new Date());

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

  const [snapshot, todayLog, insights, model, recentLogs] = await Promise.all([
    getCycleSnapshot(userId, inputs),
    getDailyLog(userId, todayKey),
    getInsights(userId),
    loadCycleModel(userId, inputs),
    listDailyLogs(userId, dayKey(addDaysTo(todayKey, -(SYMPTOM_WINDOW_DAYS - 1))), todayKey),
  ]);

  const [dietView, trend] = await Promise.all([
    getDietScoreView(userId, dietSettings, todayKey, snapshot.phase),
    getDietTrend(userId, dietSettings, 30, todayKey),
  ]);

  const theme = phaseTheme(snapshot.phase);
  const phaseInfo = snapshot.phaseInfo;
  const alert = insights.alerts[0] ?? null;

  const cyclePoints = snapshot.history
    .filter((entry) => entry.cycleLength !== null)
    .map((entry) => ({ label: formatDayLabel(entry.startDate), days: entry.cycleLength as number }));

  const symptomRows = symptomPatternsByPhase(recentLogs, model, PHASE_ORDER);

  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Hello, {settings.nickname}</h1>
        <p className="text-sm text-ink-500 dark:text-ink-400">{formatLongDay(todayKey)}</p>
      </header>

      {alert ? (
        <Banner tone="warning" title={alert.title}>
          {alert.body}{' '}
          <Link href="/insights" className="font-medium underline">
            See all insights
          </Link>
        </Banner>
      ) : null}

      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-medium ${theme.pill}`}>
            <span aria-hidden className={`h-2.5 w-2.5 rounded-full ${theme.dot}`} />
            {snapshot.phaseLabel}
            {snapshot.dayOfCycle ? ` · day ${snapshot.dayOfCycle}` : ''}
          </span>
          <div className="flex gap-2">
            <Badge tone={snapshot.confidence === 'high' ? 'sage' : 'neutral'}>
              {snapshot.confidence} confidence
            </Badge>
            {snapshot.lengthSource === 'estimated' ? <Badge tone="peach">estimated</Badge> : null}
          </div>
        </div>

        {phaseInfo ? (
          <div className="space-y-2 text-sm leading-relaxed">
            <p>{phaseInfo.whatHappens}</p>
            <p className="text-ink-500 dark:text-ink-400">{phaseInfo.whatManyFeel}</p>
          </div>
        ) : (
          <p className="text-sm text-ink-500 dark:text-ink-400">
            Log your first period and your phase will appear here.
          </p>
        )}

        <p className="text-xs text-ink-500 dark:text-ink-400">{ALERT_DISCLAIMER}</p>
      </Card>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat
          label="Cycle day"
          value={snapshot.dayOfCycle ?? '—'}
          hint={snapshot.cycleStart ? `since ${formatDayLabel(snapshot.cycleStart)}` : undefined}
        />
        <Stat label="Next period" value={describeDays(snapshot.daysUntilNextPeriod)} />
        <Stat
          label="Average cycle"
          value={snapshot.averageCycleLength ? `${snapshot.averageCycleLength} d` : '—'}
          hint={snapshot.lengthSource === 'estimated' ? 'estimated' : 'from your logs'}
          className="col-span-2 sm:col-span-1"
        />
      </section>

      {snapshot.ovulationWindow ? (
        <p className="text-sm text-ink-500 dark:text-ink-400">
          Estimated ovulation window: {formatDayLabel(snapshot.ovulationWindow.start)} –{' '}
          {formatDayLabel(snapshot.ovulationWindow.end)}. This is a rough estimate only.
        </p>
      ) : null}

      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <ScoreDial
            value={dietView.total}
            max={SCORING_MAX}
            label="Today's diet score"
            sublabel={`7-day ${dietView.rollingAverage.toFixed(1)}`}
          />
          <div className="min-w-[12rem] flex-1 space-y-2">
            {dietView.lowIntake && dietView.lowIntakeMessage ? (
              <Banner tone="warning">{dietView.lowIntakeMessage}</Banner>
            ) : dietView.tips.length > 0 ? (
              <ul className="space-y-1.5 text-sm">
                {dietView.tips.slice(0, 2).map((tip) => (
                  <li key={tip} className="flex gap-2">
                    <span aria-hidden className="text-lavender-500">
                      •
                    </span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            ) : null}
            <Link href="/diet" className="inline-block text-sm font-medium text-lavender-700 underline dark:text-lavender-200">
              See why you got {dietView.total.toFixed(1)}/10
            </Link>
          </div>
        </div>
        <p className="text-xs text-ink-500 dark:text-ink-400">{SCORE_DISCLAIMER}</p>
      </Card>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-semibold">BMI &amp; diet plan</p>
            <p className="text-sm text-ink-500 dark:text-ink-400">
              Check your BMI and get a gentle sample day built around your phase and preferences.
            </p>
          </div>
          <Link
            href="/plan"
            className="inline-flex items-center rounded-full border border-lavender-200 px-4 py-2 text-sm font-medium text-ink-700 hover:bg-lavender-50 dark:border-ink-700 dark:text-ink-50 dark:hover:bg-ink-700"
          >
            Open plan
          </Link>
        </div>
      </Card>

      <Card>
        <WaterTracker
          date={todayKey}
          initialMl={todayLog?.waterMl ?? null}
          targetMl={settings.waterTargetMl}
        />
      </Card>

      <div className="grid grid-cols-2 gap-3">
        <Link href="/log">
          <Button fullWidth variant="secondary">
            Log how you feel
          </Button>
        </Link>
        <Link href="/food-log">
          <Button fullWidth>Log a meal</Button>
        </Link>
      </div>

      <div className="grid gap-3">
        <CycleLengthChart points={cyclePoints} />
        <DietTrendChart points={trend} />
        <SymptomPatternChart rows={symptomRows} />
      </div>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-semibold">Monthly report</p>
            <p className="text-sm text-ink-500 dark:text-ink-400">
              A printable one-month summary you can save as a PDF for a doctor.
            </p>
          </div>
          <Link
            href="/report"
            className="inline-flex items-center rounded-full border border-lavender-200 px-4 py-2 text-sm font-medium text-ink-700 hover:bg-lavender-50 dark:border-ink-700 dark:text-ink-50 dark:hover:bg-ink-700"
          >
            Open report
          </Link>
        </div>
      </Card>
    </div>
  );
}
