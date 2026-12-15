import Link from 'next/link';
import { Badge, Banner, Card, SectionTitle, Stat } from '@/components/ui';
import { getInsights } from '@/server/insights';
import { requireOnboardedSession } from '@/server/pages';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Insights' };

const CONFIDENCE_TONE = {
  high: 'sage',
  medium: 'neutral',
  low: 'peach',
} as const;

/**
 * Gentle insights (spec §2D). This page never names a condition — it only
 * points at patterns in the user's own logs and suggests a conversation with a
 * doctor where that seems kind and useful.
 */
export default async function InsightsPage() {
  const { userId } = await requireOnboardedSession();
  const insights = await getInsights(userId);

  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Insights</h1>
        <p className="text-sm text-ink-500 dark:text-ink-400">{insights.note}</p>
      </header>

      {insights.allClear ? (
        <Banner tone="success" title="Nothing stands out">
          Your logs do not show anything that needs a check-in right now. Keep logging — patterns are
          easier to see over a few months.
        </Banner>
      ) : null}

      {insights.alerts.length > 0 ? (
        <section className="space-y-3">
          <SectionTitle hint="Soft suggestions, not diagnoses">Worth a gentle check-in</SectionTitle>
          {insights.alerts.map((alert) => (
            <Banner key={alert.id} tone="warning" title={alert.title}>
              {alert.body}
            </Banner>
          ))}
        </section>
      ) : null}

      {insights.dietaryNote ? (
        <Banner tone="warning" title="About your food lately">
          {insights.dietaryNote}
        </Banner>
      ) : null}

      <Card>
        <SectionTitle>Your cycle regularity</SectionTitle>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat
            label="Average cycle"
            value={
              insights.regularity.averageCycleLength
                ? `${insights.regularity.averageCycleLength} d`
                : '—'
            }
          />
          <Stat
            label="Average period"
            value={
              insights.regularity.averagePeriodLength
                ? `${insights.regularity.averagePeriodLength} d`
                : '—'
            }
          />
          <Stat
            label="Cycle variation"
            value={
              insights.regularity.variabilitySd === null
                ? '—'
                : `± ${insights.regularity.variabilitySd} d`
            }
            hint="standard deviation"
          />
          <Stat label="Cycles logged" value={insights.regularity.cyclesLogged} />
        </div>
        <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-ink-500 dark:text-ink-400">
          Prediction confidence:
          <Badge tone={CONFIDENCE_TONE[insights.regularity.confidence]}>
            {insights.regularity.confidence}
          </Badge>
        </p>
        <p className="mt-2 text-xs text-ink-500 dark:text-ink-400">
          Confidence rises as you log more cycles. With no history, the app falls back to the
          estimates you gave at setup and labels them clearly.
        </p>
      </Card>

      <Card>
        <SectionTitle>Where to go next</SectionTitle>
        <ul className="space-y-1 text-sm">
          <li>
            <Link href="/log" className="font-medium text-lavender-700 underline dark:text-lavender-200">
              Log today’s symptoms
            </Link>{' '}
            to improve these patterns.
          </li>
          <li>
            <Link href="/calendar" className="font-medium text-lavender-700 underline dark:text-lavender-200">
              Check your calendar
            </Link>{' '}
            for the current phase and predictions.
          </li>
          <li>
            <Link href="/report" className="font-medium text-lavender-700 underline dark:text-lavender-200">
              Print a monthly report
            </Link>{' '}
            to take to a doctor.
          </li>
        </ul>
      </Card>
    </div>
  );
}
