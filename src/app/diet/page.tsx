import Link from 'next/link';
import { Banner, Card, ProgressBar, SectionTitle } from '@/components/ui';
import { ScoreDial } from '@/components/ui/ScoreDial';
import { SCORE_DISCLAIMER } from '@/config/app';
import { SCORING_MAX } from '@/config/scoring';
import { dayKey } from '@/lib/date';
import { formatDayLabel, formatScore } from '@/lib/format';
import { ENCOURAGEMENT } from '@/lib/diet';
import { FOOD_GROUP_LABELS } from '@/lib/labels';
import { getCycleSnapshot } from '@/server/cycle';
import { getDietScoreView } from '@/server/diet';
import { requireOnboardedSession } from '@/server/pages';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Diet score' };

/** The full, transparent breakdown behind the score (spec §2E). */
export default async function DietScorePage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const { userId, settings } = await requireOnboardedSession();
  const params = await searchParams;
  const todayKey = dayKey(new Date());
  const requested = params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date) ? params.date : todayKey;
  const date = requested > todayKey ? todayKey : requested;

  const inputs = {
    usualCycleLength: settings.usualCycleLength,
    usualPeriodLength: settings.usualPeriodLength,
  };
  const snapshot = await getCycleSnapshot(userId, inputs);
  const view = await getDietScoreView(
    userId,
    {
      waterTargetMl: settings.waterTargetMl,
      weightKg: settings.weightKg,
      proteinTargetGPerKg: settings.proteinTargetGPerKg,
      dietPreference: settings.dietPreference,
    },
    date,
    snapshot.phase,
  );

  const totals = view.totals;

  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Diet score</h1>
        <p className="text-sm text-ink-500 dark:text-ink-400">{formatDayLabel(date)}</p>
      </header>

      {view.lowIntake && view.lowIntakeMessage ? (
        <Banner tone="warning" title="A gentle check-in">
          {view.lowIntakeMessage}
        </Banner>
      ) : null}

      <Card className="flex flex-wrap items-center justify-between gap-4">
        <ScoreDial
          value={view.total}
          max={SCORING_MAX}
          size={160}
          label="Diet score"
          sublabel={`7-day ${formatScore(view.rollingAverage)}`}
        />
        <div className="min-w-[14rem] flex-1 space-y-2">
          <h2 className="font-semibold">Why you got {formatScore(view.total)}/{SCORING_MAX}</h2>
          <ul className="space-y-2">
            {view.components.map((component) => (
              <li key={component.key} className="space-y-1">
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="font-medium">{component.label}</span>
                  <span className="tabular-nums text-ink-500 dark:text-ink-400">
                    {component.points > 0 ? '+' : ''}
                    {component.points} / {component.maxPoints}
                  </span>
                </div>
                <ProgressBar value={Math.max(0, component.points)} max={component.maxPoints} label={component.label} />
                <p className="text-xs text-ink-500 dark:text-ink-400">{component.detail}</p>
              </li>
            ))}
          </ul>
        </div>
      </Card>

      <Card>
        <SectionTitle hint="Approximate">What the numbers added up to</SectionTitle>
        <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-ink-500 dark:text-ink-400">Energy</dt>
            <dd className="font-medium">{Math.round(totals.calories)} kcal</dd>
          </div>
          <div>
            <dt className="text-ink-500 dark:text-ink-400">Protein</dt>
            <dd className="font-medium">{Math.round(totals.protein)} g</dd>
          </div>
          <div>
            <dt className="text-ink-500 dark:text-ink-400">Carbs</dt>
            <dd className="font-medium">{Math.round(totals.carbs)} g</dd>
          </div>
          <div>
            <dt className="text-ink-500 dark:text-ink-400">Fat</dt>
            <dd className="font-medium">{Math.round(totals.fat)} g</dd>
          </div>
          <div>
            <dt className="text-ink-500 dark:text-ink-400">Fibre</dt>
            <dd className="font-medium">{Math.round(totals.fibre)} g</dd>
          </div>
          <div>
            <dt className="text-ink-500 dark:text-ink-400">Iron</dt>
            <dd className="font-medium">{Math.round(totals.iron * 10) / 10} mg</dd>
          </div>
          <div>
            <dt className="text-ink-500 dark:text-ink-400">Calcium</dt>
            <dd className="font-medium">{Math.round(totals.calcium)} mg</dd>
          </div>
          <div>
            <dt className="text-ink-500 dark:text-ink-400">Water</dt>
            <dd className="font-medium">
              {settings.waterTargetMl > 0 ? `${settings.waterTargetMl / 1000} L goal` : '—'}
            </dd>
          </div>
        </dl>
        <p className="mt-3 text-xs leading-relaxed text-ink-500 dark:text-ink-400">
          {SCORE_DISCLAIMER}
        </p>
      </Card>

      <Card>
        <SectionTitle>Food groups you covered</SectionTitle>
        <ul className="flex flex-wrap gap-2 text-xs">
          {view.variety.applicable.map((group) => {
            const present = view.variety.present.includes(group);
            return (
              <li
                key={group}
                className={
                  present
                    ? 'rounded-full bg-sage-100 px-2.5 py-1 text-sage-900 dark:bg-sage-900/50 dark:text-sage-50'
                    : 'rounded-full bg-ink-50 px-2.5 py-1 text-ink-500 dark:bg-ink-700 dark:text-ink-50'
                }
              >
                {FOOD_GROUP_LABELS[group]}
                {present ? ' ✓' : ''}
              </li>
            );
          })}
        </ul>
      </Card>

      {view.tips.length > 0 ? (
        <Card>
          <SectionTitle>A couple of kind suggestions</SectionTitle>
          <ul className="space-y-2 text-sm">
            {view.tips.map((tip) => (
              <li key={tip} className="flex gap-2">
                <span aria-hidden className="text-lavender-500">
                  •
                </span>
                <span>{tip}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-ink-500 dark:text-ink-400">{ENCOURAGEMENT}</p>
        </Card>
      ) : null}

      <Card>
        <SectionTitle hint="Unlogged days are left out">Last 7 days</SectionTitle>
        <ul className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm sm:grid-cols-3">
          {view.rollingDays.map((day) => (
            <li key={day.date} className="flex justify-between gap-2">
              <span className={day.date === date ? 'font-medium' : ''}>{formatDayLabel(day.date)}</span>
              <span className="tabular-nums">
                {day.calories > 0 ? formatScore(day.total) : '—'}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm">
          <Link
            href={`/food-log?date=${date}`}
            className="font-medium text-lavender-700 underline dark:text-lavender-200"
          >
            Log or adjust meals for this day
          </Link>
        </p>
      </Card>
    </div>
  );
}
