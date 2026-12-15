import Link from 'next/link';
import { Card } from '@/components/ui';
import { DayLogForm } from '@/components/log/DayLogForm';
import { dayKey } from '@/lib/date';
import { getDailyLog } from '@/server/logs';
import { requireOnboardedSession } from '@/server/pages';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Log your day' };

/**
 * The daily log page (spec §2B). Accepts `?date=YYYY-MM-DD` so the calendar can
 * link straight into a specific day.
 */
export default async function LogPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const { userId } = await requireOnboardedSession();
  const params = await searchParams;
  const todayKey = dayKey(new Date());

  const requested = params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date) ? params.date : todayKey;
  const date = requested > todayKey ? todayKey : requested;
  const log = await getDailyLog(userId, date);

  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Log your day</h1>
        <p className="text-sm text-ink-500 dark:text-ink-400">
          Note down how you feel. Everything is optional, and nothing here is a diagnosis.
        </p>
      </header>

      <DayLogForm todayKey={todayKey} initialDate={date} initialLog={log} />

      <Card>
        <p className="text-sm text-ink-500 dark:text-ink-400">
          Logged what you ate?{' '}
          <Link href="/food-log" className="font-medium text-lavender-700 underline dark:text-lavender-200">
            Add meals to your food log
          </Link>{' '}
          to see your diet score.
        </p>
      </Card>
    </div>
  );
}
