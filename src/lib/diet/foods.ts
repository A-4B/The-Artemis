import type { FoodGroupName } from '@/data/indian-foods';
import type { LoggedFood } from './types';

/** Structural shape of a MealLog joined with its FoodItem (no ORM types leaked). */
export interface MealRowForScoring {
  servings: number;
  foodItem: {
    foodGroup: string;
    tags: string[];
    servingGrams: number;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fibre: number;
    iron: number;
    calcium: number;
  };
}

export function toLoggedFood(meal: MealRowForScoring): LoggedFood {
  return {
    foodGroup: meal.foodItem.foodGroup as FoodGroupName,
    tags: meal.foodItem.tags ?? [],
    servings: meal.servings,
    servingGrams: meal.foodItem.servingGrams,
    per100g: {
      calories: meal.foodItem.calories,
      protein: meal.foodItem.protein,
      carbs: meal.foodItem.carbs,
      fat: meal.foodItem.fat,
      fibre: meal.foodItem.fibre,
      iron: meal.foodItem.iron,
      calcium: meal.foodItem.calcium,
    },
  };
}

export function toLoggedFoods(meals: MealRowForScoring[]): LoggedFood[] {
  return meals.map(toLoggedFood);
}

/**
 * Very small search helper for the food picker. Deliberately simple: normalised
 * substring match on the English/Hindi/Bengali name, so it behaves identically
 * on the server and in tests (no fuzzy library, no surprise ranking).
 */
export function matchesQuery(names: (string | null | undefined)[], query: string): boolean {
  const q = query.trim().toLowerCase();
  if (q === '') return true;
  return names.some((name) => (name ?? '').toLowerCase().includes(q));
}
