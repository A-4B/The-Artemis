import Link from 'next/link';
import { BmiCalculator } from '@/components/plan/BmiCalculator';
import { Badge, Banner, Card, SectionTitle, Stat } from '@/components/ui';
import { PLAN_DISCLAIMER } from '@/config/plan';
import { DIET_PREFERENCE_LABELS, FOOD_GROUP_LABELS, MEAL_TYPE_LABELS, REGION_LABELS } from '@/lib/labels';
import { getCycleSnapshot } from '@/server/cycle';
import { requireOnboardedSession } from '@/server/pages';
import { getPlanView } from '@/server/plan';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'BMI & diet plan' };

/**
 * BMI calculator + personalised diet plan (spec §6).
 *
 * The reading comes from `src/lib/bmi`, the food choices from `src/lib/plan`,
 * and both are wired to the user's own profile — their height/weight, diet
 * preference, region and current cycle phase. It suggests; it never prescribes.
 */
export default async function PlanPage() {
  const { userId, settings } = await requireOnboardedSession();

  const snapshot = await getCycleSnapshot(userId, {
    usualCycleLength: settings.usualCycleLength,
    usualPeriodLength: settings.usualPeriodLength,
  });
  const plan = await getPlanView(userId, settings, snapshot.phase);

  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Your BMI &amp; diet plan</h1>
        <p className="text-sm text-ink-500 dark:text-ink-400">
          {DIET_PREFERENCE_LABELS[settings.dietPreference]} · {REGION_LABELS[settings.region]} ·{' '}
          {snapshot.phaseLabel} phase
        </p>
      </header>

      <BmiCalculator
        initialHeightCm={settings.heightCm}
        initialWeightKg={settings.weightKg}
        age={settings.age}
      />

      {plan.focus ? (
        <Card className="space-y-3">
          <SectionTitle hint={plan.category ? 'Based on your BMI' : undefined}>
            {plan.focus.title}
          </SectionTitle>
          <p className="text-sm leading-relaxed text-ink-700 dark:text-ink-50">{plan.focus.body}</p>
          <div className="space-y-1">
            <p className="text-xs font-medium uppercase tracking-wide text-ink-500 dark:text-ink-400">
              Foods to lean on
            </p>
            <ul className="flex flex-wrap gap-2">
              {plan.focus.emphasise.map((group) => (
                <li
                  key={group}
                  className="rounded-full bg-sage-100 px-2.5 py-1 text-xs font-medium text-sage-900 dark:bg-sage-900/50 dark:text-sage-50"
                >
                  {FOOD_GROUP_LABELS[group]}
                </li>
              ))}
            </ul>
          </div>
        </Card>
      ) : plan.hasInputs && !plan.adult ? (
        <Banner tone="info" title="You’re under 18">
          Adult BMI ranges do not apply to growing bodies — a doctor can read a BMI-for-age chart properly. The sample
          day below is still built around your preferences.
        </Banner>
      ) : (
        <Banner tone="info" title="Add your height and weight">
          Save your height and weight above and this page will tailor its focus to your BMI.
        </Banner>
      )}

      <Card>
        <SectionTitle hint="Daily, not a rule">Gentle targets</SectionTitle>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat
            label="Protein"
            value={plan.targets.proteinG !== null ? `${plan.targets.proteinG} g` : '—'}
            hint={plan.targets.proteinG !== null ? 'from your weight' : 'add your weight'}
          />
          <Stat label="Water" value={`${plan.targets.waterMl / 1000} L`} hint="through the day" />
          <Stat label="Veg & fruit" value={`${plan.targets.vegFruitPortions} portions`} hint="aim for variety" />
          <Stat label="Fibre" value={`${plan.targets.fibreG} g`} hint="whole grains help" />
        </div>
      </Card>

      <Card className="space-y-4">
        <SectionTitle hint={`${snapshot.phaseLabel} phase`}>A sample day</SectionTitle>
        <p className="text-sm text-ink-500 dark:text-ink-400">
          Everyday Indian dishes picked for your {DIET_PREFERENCE_LABELS[settings.dietPreference].toLowerCase()}{' '}
          preference and {REGION_LABELS[settings.region].toLowerCase()}. Treat it as a starting point, not a script.
        </p>

        {plan.meals.map((meal) => (
          <div key={meal.mealType} className="space-y-2 border-t border-lavender-100 pt-3 first:border-t-0 first:pt-0 dark:border-ink-700">
            <h3 className="font-semibold">{MEAL_TYPE_LABELS[meal.mealType]}</h3>
            <ul className="space-y-2">
              {meal.items.map((item) => (
                <li key={item.role} className="text-sm">
                  <span className="text-ink-500 dark:text-ink-400">{item.role}: </span>
                  {item.food ? (
                    <>
                      <span className="font-medium">{item.food.name}</span>{' '}
                      <span className="text-xs text-ink-500 dark:text-ink-400">
                        ({item.food.servingLabel})
                      </span>
                      {item.alternatives.length > 0 ? (
                        <span className="block text-xs text-ink-500 dark:text-ink-400">
                          Swap for: {item.alternatives.map((food) => food.name).join(' · ')}
                        </span>
                      ) : null}
                    </>
                  ) : (
                    <span className="text-ink-500 dark:text-ink-400">
                      something you enjoy from this group
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}

        <p className="text-sm">
          <Link
            href="/food-log"
            className="font-medium text-lavender-700 underline dark:text-lavender-200"
          >
            Log what you actually eat
          </Link>
        </p>
      </Card>

      <Card className="space-y-2">
        <Badge tone="neutral">Please read</Badge>
        <p className="text-xs leading-relaxed text-ink-500 dark:text-ink-400">{PLAN_DISCLAIMER}</p>
      </Card>
    </div>
  );
}
