import { FoodLogger } from '@/components/food/FoodLogger';
import { dayKey } from '@/lib/date';
import { loadMeals } from '@/server/diet';
import { requireOnboardedSession } from '@/server/pages';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Food log' };

/** Meal logging and the food database (spec §2E). `?date=` backfills a day. */
export default async function FoodLogPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const { userId, settings } = await requireOnboardedSession();
  const params = await searchParams;
  const todayKey = dayKey(new Date());

  const requested = params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date) ? params.date : todayKey;
  const date = requested > todayKey ? todayKey : requested;
  const meals = await loadMeals(userId, date);

  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Food log</h1>
        <p className="text-sm text-ink-500 dark:text-ink-400">
          Pick from everyday Indian foods. Nutrition values are approximate, from IFCT 2017 and
          ICMR-NIN guidance.
        </p>
      </header>

      <FoodLogger
        todayKey={todayKey}
        initialDate={date}
        initialMeals={meals}
        defaultRegion={settings.region}
      />
    </div>
  );
}
