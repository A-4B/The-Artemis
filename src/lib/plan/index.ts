import type { Phase } from '@/config/cycle';
import {
  BMI_FOCUS,
  PHASE_PREFER_TAGS,
  PLAN_AVOID_TAGS,
  PLAN_EXAMPLE_DAY,
  type BmiCategory,
  type PlanFoodRule,
} from '@/config/plan';
import type { FoodGroupName, RegionName } from '@/data/indian-foods';
import type { DietPreferenceValue, MealTypeValue, RegionValue } from '@/lib/validation';

/**
 * Personalised diet-plan generator — pure logic, no database or React imports,
 * so it can be unit-tested against the seed food table.
 *
 * The plan is a *gentle suggestion*: it picks one everyday Indian dish per slot
 * from the food database, filtered by the user's diet preference and region and
 * nudged toward the foods that suit their cycle phase and BMI focus. It sets no
 * calories and no weight goal, and it never calls a food "bad" — fried and
 * packaged items are simply left out of a wholesome sample day.
 */

export interface PlanFood {
  id: string;
  name: string;
  nameHi?: string | null;
  nameBn?: string | null;
  foodGroup: FoodGroupName;
  region: RegionName;
  isVegan: boolean;
  tags: string[];
  servingLabel: string;
}

export interface PlanItem {
  /** Plain-language slot name, e.g. "A dal or legume". */
  role: string;
  /** The best match, or null when the user's filters rule every candidate out. */
  food: PlanFood | null;
  /** A couple of sibling dishes the user could swap in instead. */
  alternatives: PlanFood[];
}

export interface PlanMeal {
  mealType: MealTypeValue;
  items: PlanItem[];
}

export interface PlanOptions {
  dietPreference: DietPreferenceValue;
  region: RegionValue;
  /** 'unknown' before any cycle is logged — then no phase nudge is applied. */
  phase: Phase | 'unknown';
  category: BmiCategory;
}

/** How many swap-in suggestions to show per slot. */
const ALTERNATIVES_PER_SLOT = 2;
/** Pull a food down the list once it is already used earlier in the day. */
const REPEAT_PENALTY = 5;
const TAG_MATCH_POINTS = 3;
const PHASE_TAG_POINTS = 2;
const EMPHASIS_POINTS = 1;

/** Does the user's diet preference allow this food at all? */
export function matchesPreference(food: PlanFood, preference: DietPreferenceValue): boolean {
  switch (preference) {
    case 'VEGAN':
      return food.isVegan;
    case 'VEGETARIAN':
      return food.foodGroup !== 'EGGS_MEAT_FISH';
    case 'EGGETARIAN':
      // Eggs stay; other meat and fish go.
      return food.foodGroup !== 'EGGS_MEAT_FISH' || food.tags.includes('egg');
    default:
      return true;
  }
}

function matchesRegion(food: PlanFood, region: RegionValue): boolean {
  if (region === 'ALL') return true;
  return food.region === 'ALL' || food.region === region;
}

function isAvoided(food: PlanFood): boolean {
  return PLAN_AVOID_TAGS.some((tag) => food.tags.includes(tag));
}

function overlap(a: string[], b: readonly string[]): number {
  return a.filter((item) => b.includes(item)).length;
}

function scoreFor(
  food: PlanFood,
  rule: PlanFoodRule,
  options: PlanOptions,
  used: Set<string>,
): number {
  let score = 0;
  if (rule.tags) score += overlap(food.tags, rule.tags) * TAG_MATCH_POINTS;

  const phaseTags = options.phase === 'unknown' ? [] : PHASE_PREFER_TAGS[options.phase];
  score += overlap(food.tags, phaseTags) * PHASE_TAG_POINTS;

  if (BMI_FOCUS[options.category].emphasise.includes(food.foodGroup)) score += EMPHASIS_POINTS;

  if (used.has(food.id)) score -= REPEAT_PENALTY;
  return score;
}

/** Every food that could fill a slot, once preference, region and "avoid" are applied. */
function candidatesFor(foods: PlanFood[], rule: PlanFoodRule, options: PlanOptions): PlanFood[] {
  return foods.filter(
    (food) =>
      rule.groups.includes(food.foodGroup) &&
      matchesPreference(food, options.dietPreference) &&
      matchesRegion(food, options.region) &&
      !isAvoided(food),
  );
}

/**
 * Resolve `PLAN_EXAMPLE_DAY` against a food catalogue. Deterministic: the same
 * inputs always produce the same day (ties break on name), which keeps the
 * server render and the tests in agreement.
 */
export function resolveExampleDay(foods: PlanFood[], options: PlanOptions): PlanMeal[] {
  const used = new Set<string>();

  return PLAN_EXAMPLE_DAY.map((template) => ({
    mealType: template.mealType,
    items: template.rules.map((rule) => {
      const ranked = candidatesFor(foods, rule, options)
        .map((food) => ({ food, score: scoreFor(food, rule, options, used) }))
        .sort((a, b) => b.score - a.score || a.food.name.localeCompare(b.food.name));

      const chosen = ranked[0];
      if (chosen) used.add(chosen.food.id);

      return {
        role: rule.role,
        food: chosen?.food ?? null,
        alternatives: ranked.slice(1, 1 + ALTERNATIVES_PER_SLOT).map((entry) => entry.food),
      };
    }),
  }));
}
