import type { FoodGroupName } from '@/data/indian-foods';

export type DietPreference = 'VEGETARIAN' | 'EGGETARIAN' | 'NON_VEGETARIAN' | 'VEGAN';

/** Nutrients per 100 g, as stored on a FoodItem. */
export interface NutrientsPer100g {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fibre: number;
  iron: number;
  calcium: number;
}

/** One logged food, already joined to its FoodItem. Pure data, no DB types. */
export interface LoggedFood {
  foodGroup: FoodGroupName;
  tags: string[];
  /** Number of `servingLabel` units the user logged. */
  servings: number;
  /** Weight of one unit, in grams. */
  servingGrams: number;
  per100g: NutrientsPer100g;
}

export interface DietInputs {
  foods: LoggedFood[];
  waterMl?: number | null;
  waterTargetMl: number;
  /** Optional. When absent the config reference weight is used. */
  weightKg?: number | null;
  /** Grams of protein per kg body weight. */
  proteinPerKg: number;
  dietPreference: DietPreference;
}

export interface ScoreComponent {
  key: string;
  label: string;
  points: number;
  maxPoints: number;
  /** Human-readable, kind explanation of how the points were earned. */
  detail: string;
}

export interface NutrientTotals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fibre: number;
  iron: number;
  calcium: number;
}

export interface DietScoreFlags {
  /** Nothing logged at all. */
  emptyDay: boolean;
  /** Everything logged today came from fried / sugary / packaged food. */
  onlyProcessed: boolean;
  /** No animal foods at all today. */
  veganDay: boolean;
  /** Average energy intake across the rolling window is very low. */
  lowIntake: boolean;
}

export interface DietScoreResult {
  total: number;
  components: ScoreComponent[];
  totals: NutrientTotals;
  flags: DietScoreFlags;
  varietyGroupsPresent: FoodGroupName[];
  varietyGroupsApplicable: FoodGroupName[];
  /** False when the score should NOT be celebrated (see the low-intake guard). */
  celebrate: boolean;
  /** Set only by the rolling scorer; a single day cannot know about repeats. */
  lowIntakeMessage?: string;
}
