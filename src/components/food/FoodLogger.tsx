'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import {
  Banner,
  Button,
  Card,
  EmptyState,
  Chip,
  ChipGroup,
  SectionTitle,
  TextField,
} from '@/components/ui';
import { ApiClientError, api } from '@/lib/client/api';
import { formatDayLabel } from '@/lib/format';
import { FOOD_GROUP_LABELS, MEAL_TYPE_LABELS } from '@/lib/labels';
import { MEAL_TYPES, type MealTypeValue } from '@/lib/validation';
import type { FoodDto, MealDto } from '@/server/diet';
import { CustomFoodForm } from './CustomFoodForm';

/** Approximate energy for one serving, from the per-100 g value. */
function caloriesPerServing(food: FoodDto): number {
  return Math.round((food.calories * food.servingGrams) / 100);
}

/**
 * The food log (spec §2E): search the seeded Indian food database, add it to a
 * meal, then adjust or remove entries. Totals are shown here as a rough guide;
 * the score itself lives on the diet page.
 */
export function FoodLogger({
  todayKey,
  initialDate,
  initialMeals,
  defaultRegion,
}: {
  todayKey: string;
  initialDate: string;
  initialMeals: MealDto[];
  defaultRegion: string;
}) {
  const router = useRouter();
  const [date, setDate] = useState(initialDate);
  const [meals, setMeals] = useState<MealDto[]>(initialMeals);
  const [mealType, setMealType] = useState<MealTypeValue>('BREAKFAST');
  const [servings, setServings] = useState('1');

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<FoodDto[]>([]);
  const [searching, setSearching] = useState(false);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Debounced search against the food API.
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed === '') {
      setResults([]);
      setSearching(false);
      return;
    }
    let cancelled = false;
    setSearching(true);
    const timer = window.setTimeout(() => {
      api
        .get<{ foods: FoodDto[] }>(`/api/foods?q=${encodeURIComponent(trimmed)}&limit=25`)
        .then((response) => {
          if (!cancelled) setResults(response.foods);
        })
        .catch(() => {
          if (!cancelled) setResults([]);
        })
        .finally(() => {
          if (!cancelled) setSearching(false);
        });
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  const totalCalories = useMemo(
    () => meals.reduce((sum, meal) => sum + caloriesPerServing(meal.food) * meal.servings, 0),
    [meals],
  );

  async function changeDate(next: string): Promise<void> {
    setDate(next);
    setError(null);
    if (next > todayKey) return;
    try {
      const response = await api.get<{ meals: MealDto[] }>(`/api/meals?date=${next}`);
      setMeals(response.meals);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'We could not load that day.');
    }
  }

  async function addMeal(food: FoodDto): Promise<void> {
    setBusyId(food.id);
    setError(null);
    try {
      const { meal } = await api.post<{ meal: MealDto }>('/api/meals', {
        date,
        mealType,
        foodItemId: food.id,
        servings: Math.max(0.25, Number(servings) || 1),
      });
      setMeals((current) => [...current, meal]);
      setQuery('');
      setResults([]);
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusyId(null);
    }
  }

  async function changeServings(meal: MealDto, next: number): Promise<void> {
    const clamped = Math.min(20, Math.max(0.25, next));
    setMeals((current) =>
      current.map((item) => (item.id === meal.id ? { ...item, servings: clamped } : item)),
    );
    try {
      await api.patch(`/api/meals/${meal.id}`, { servings: clamped });
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Something went wrong. Please try again.');
      setMeals((current) => current.map((item) => (item.id === meal.id ? meal : item)));
    }
  }

  async function removeMeal(meal: MealDto): Promise<void> {
    setBusyId(meal.id);
    try {
      await api.delete(`/api/meals/${meal.id}`);
      setMeals((current) => current.filter((item) => item.id !== meal.id));
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <Card className="space-y-3">
        <TextField
          label="Which day?"
          id="food-date"
          type="date"
          max={todayKey}
          value={date}
          onChange={(event) => void changeDate(event.target.value)}
          hint="You can backdate any earlier day."
        />
        <ChipGroup label="Which meal?">
          {MEAL_TYPES.map((type) => (
            <Chip key={type} selected={mealType === type} onClick={() => setMealType(type)}>
              {MEAL_TYPE_LABELS[type]}
            </Chip>
          ))}
        </ChipGroup>
        <TextField
          label="How many servings?"
          id="food-servings"
          type="number"
          inputMode="decimal"
          min={0.25}
          max={20}
          step={0.25}
          className="w-40"
          value={servings}
          onChange={(event) => setServings(event.target.value)}
        />
      </Card>

      <Card className="space-y-3">
        <SectionTitle hint="IFCT 2017 / ICMR-NIN, approximate">Find a food</SectionTitle>
        <TextField
          label="Search"
          id="food-search"
          placeholder="roti, dal, idli, poha, curd…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        {searching ? <p className="text-sm text-ink-500 dark:text-ink-400">Searching…</p> : null}
        {!searching && query.trim() !== '' && results.length === 0 ? (
          <p className="text-sm text-ink-500 dark:text-ink-400">
            Nothing matched. You can add it as a custom food below.
          </p>
        ) : null}
        <ul className="divide-y divide-lavender-100 dark:divide-ink-700">
          {results.map((food) => (
            <li key={food.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <div className="text-sm">
                <p className="font-medium">
                  {food.name}
                  {food.isCustom ? (
                    <span className="ml-2 rounded-full bg-lavender-100 px-2 py-0.5 text-xs text-lavender-800 dark:bg-lavender-900 dark:text-lavender-100">
                      custom
                    </span>
                  ) : null}
                </p>
                <p className="text-ink-500 dark:text-ink-400">
                  {food.servingLabel} · ~{caloriesPerServing(food)} kcal · {FOOD_GROUP_LABELS[food.foodGroup]}
                </p>
              </div>
              <Button
                size="sm"
                variant="secondary"
                disabled={busyId === food.id}
                onClick={() => void addMeal(food)}
              >
                {busyId === food.id ? '…' : `Add to ${MEAL_TYPE_LABELS[mealType].toLowerCase()}`}
              </Button>
            </li>
          ))}
        </ul>
        <CustomFoodForm defaultRegion={defaultRegion} onCreated={(food) => void addMeal(food)} />
      </Card>

      {error ? <Banner tone="warning">{error}</Banner> : null}

      <Card>
        <SectionTitle hint={`~${totalCalories} kcal`}>
          {formatDayLabel(date)}’s meals
        </SectionTitle>
        {meals.length === 0 ? (
          <EmptyState title="Nothing logged for this day">
            Search for a food above and add it to a meal. Your diet score updates straight away.
          </EmptyState>
        ) : (
          <div className="space-y-4">
            {MEAL_TYPES.map((type) => {
              const group = meals.filter((meal) => meal.mealType === type);
              if (group.length === 0) return null;
              return (
                <div key={type}>
                  <h3 className="text-sm font-semibold">{MEAL_TYPE_LABELS[type]}</h3>
                  <ul className="mt-1 space-y-2">
                    {group.map((meal) => (
                      <li key={meal.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                        <span>
                          {meal.food.name}{' '}
                          <span className="text-ink-500 dark:text-ink-400">
                            ({meal.food.servingLabel} × {meal.servings})
                          </span>
                        </span>
                        <span className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            aria-label={`One less serving of ${meal.food.name}`}
                            onClick={() => void changeServings(meal, meal.servings - 0.5)}
                          >
                            −
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            aria-label={`One more serving of ${meal.food.name}`}
                            onClick={() => void changeServings(meal, meal.servings + 0.5)}
                          >
                            +
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={busyId === meal.id}
                            onClick={() => void removeMeal(meal)}
                          >
                            {busyId === meal.id ? '…' : 'Remove'}
                          </Button>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
        <p className="mt-3 text-sm">
          <Link href="/diet" className="font-medium text-lavender-700 underline dark:text-lavender-200">
            See today’s diet score and how it was worked out
          </Link>
        </p>
      </Card>
    </div>
  );
}
