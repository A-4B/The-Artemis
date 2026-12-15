import type { Phase } from '@/config/cycle';
import type { FoodGroupName } from '@/data/indian-foods';
import type { MealTypeValue } from '@/lib/validation';

/**
 * Configuration for the BMI calculator and the personalised diet plan.
 *
 * Every number the BMI reading and the plan generator use lives here (spec §6:
 * no hard-coded magic numbers), so the whole feature can be reviewed or retuned
 * from one file.
 *
 * ⚠️ SAFETY NOTES (read before changing anything here)
 *  - BMI is a *screening* number only. It says nothing about muscle, bone
 *    density or fitness on its own, and its cut-offs differ by population. The
 *    thresholds below are the WHO Asia-Pacific / ICMR-NIN values for South Asian
 *    adults, because this app is built for India — they are deliberately lower
 *    than the default WHO cut-offs.
 *  - The plan generator NEVER sets a weight-loss goal, never prescribes calories,
 *    and never calls a food "bad". It only nudges toward variety, fibre, enough
 *    protein and hydration, in the same gentle voice as the rest of the app. The
 *    "above the healthy range" copy is supportive, not shaming.
 */

export const BMI_CATEGORIES = ['underweight', 'normal', 'overweight', 'obese'] as const;
export type BmiCategory = (typeof BMI_CATEGORIES)[number];

export const BMI = {
  /** Input bounds, mirrored by the form and the Zod schema. */
  minHeightCm: 100,
  maxHeightCm: 250,
  minWeightKg: 25,
  maxWeightKg: 250,

  /**
   * Category cut-offs for South Asian adults (upper bound, exclusive):
   *   underweight  < 18.5 ≤ normal < 23 ≤ overweight < 25 ≤ obese
   */
  normalMin: 18.5,
  overweightMin: 23,
  obeseMin: 25,

  /** Adult categories apply from this age; below it, BMI-for-age charts are needed. */
  adultAge: 18,

  /** The BMI band shown to the user as the "healthy range". */
  healthyLow: 18.5,
  healthyHigh: 22.9,
} as const;

/** Daily habit targets surfaced in the plan (mirrors the scoring config). */
export const PLAN_TARGETS = {
  vegFruitPortions: 5,
  fibreG: 25,
  /**
   * Water is shown from the user's own water goal; this is only the fallback
   * used when building the plan for someone who has not set one.
   */
  waterMlFallback: 2500,
} as const;

/** Fragments that never belong in a wholesome sample day. */
export const PLAN_AVOID_TAGS = ['fried', 'sugary', 'ultra-processed'] as const;

/**
 * The supportive blurb + food-group emphasis shown for each BMI category. The
 * `emphasise` groups are rendered as gentle "foods to lean on" chips, which is
 * how the BMI reading is wired into the food side of the app.
 */
export const BMI_FOCUS: Record<
  BmiCategory,
  { title: string; body: string; emphasise: FoodGroupName[] }
> = {
  underweight: {
    title: 'Nourishing, energy-rich meals',
    body: 'Your plan leans on steady, nourishing meals with enough energy and protein — dal, curd, paneer, eggs if you eat them, nuts and whole grains. Eating regularly through the day is often easier than large meals.',
    emphasise: ['CEREALS_MILLETS', 'PULSES_LEGUMES', 'DAIRY_CURD', 'NUTS_SEEDS'],
  },
  normal: {
    title: 'Keep the balance you already have',
    body: 'Your plan keeps a varied mix — cereals and millets, pulses, vegetables, fruit, dairy and some nuts — with enough protein and fibre. Steady is the goal, not perfect.',
    emphasise: ['VEGETABLES', 'LEAFY_GREENS', 'FRUITS', 'PULSES_LEGUMES'],
  },
  overweight: {
    title: 'Fibre, protein and steady energy',
    body: 'Your plan leans on fibre-rich vegetables, whole grains and millets, and a good amount of protein at each meal. These help meals feel filling and keep energy steady. There is no target weight here — the aim is how you feel, not a number.',
    emphasise: ['VEGETABLES', 'LEAFY_GREENS', 'CEREALS_MILLETS', 'PULSES_LEGUMES'],
  },
  obese: {
    title: 'Small, kind, steady changes',
    body: 'Your plan focuses on fibre-rich, home-cooked meals with protein at each meal, plus gentle, regular movement. Big overhauls rarely last; small steady changes do — and a doctor or dietitian can support you along the way.',
    emphasise: ['VEGETABLES', 'LEAFY_GREENS', 'PULSES_LEGUMES', 'CEREALS_MILLETS'],
  },
};

/**
 * Tags the plan prefers (not requires) for each cycle phase, so the sample day
 * leans toward what "may help" at that point — the same gentle intent as the
 * phase tips, with no medical claims.
 */
export const PHASE_PREFER_TAGS: Record<Phase, string[]> = {
  menstrual: ['iron-rich', 'calcium-rich'],
  follicular: ['fermented', 'whole-grain'],
  ovulation: ['hydrating'],
  luteal: ['magnesium-rich', 'whole-grain'],
};

/** One slot in the sample day: what it adds to the plate, and how to find it. */
export interface PlanFoodRule {
  /** Plain-language role, e.g. "A dal or legume". */
  role: string;
  /** Any of these food groups counts. At least one must match. */
  groups: FoodGroupName[];
  /**
   * Tags the slot *prefers*, as a nudge not a rule — a match is a bonus, and a
   * candidate with none of them is still allowed. This keeps the same template
   * usable for a vegan, eggetarian or non-vegetarian plate.
   */
  tags?: string[];
}

export interface PlanMealTemplate {
  mealType: MealTypeValue;
  rules: PlanFoodRule[];
}

/**
 * The sample day. Foods are resolved live from the Indian food database by
 * group + tag, then filtered by the user's diet preference and region, so the
 * same template produces a vegan North-Indian day or a non-veg South-Indian one.
 */
export const PLAN_EXAMPLE_DAY: PlanMealTemplate[] = [
  {
    mealType: 'BREAKFAST',
    rules: [
      { role: 'A wholegrain or fermented start', groups: ['CEREALS_MILLETS'], tags: ['whole-grain', 'fermented'] },
      { role: 'A protein to keep you going', groups: ['PULSES_LEGUMES', 'DAIRY_CURD'], tags: ['fermented', 'iron-rich'] },
    ],
  },
  {
    mealType: 'LUNCH',
    rules: [
      { role: 'A cereal or millet', groups: ['CEREALS_MILLETS'] },
      { role: 'A dal or legume', groups: ['PULSES_LEGUMES'], tags: ['iron-rich'] },
      { role: 'A vegetable or leafy green', groups: ['VEGETABLES', 'LEAFY_GREENS'] },
      { role: 'A little curd or a salad', groups: ['DAIRY_CURD', 'VEGETABLES'] },
    ],
  },
  {
    mealType: 'EVENING_SNACK',
    rules: [
      { role: 'A fruit', groups: ['FRUITS'] },
      { role: 'A handful of nuts or seeds', groups: ['NUTS_SEEDS'] },
      { role: 'Something to sip', groups: ['BEVERAGES'], tags: ['hydrating'] },
    ],
  },
  {
    mealType: 'DINNER',
    rules: [
      { role: 'A lighter cereal or millet', groups: ['CEREALS_MILLETS'], tags: ['whole-grain'] },
      { role: 'A dal, legume or protein', groups: ['PULSES_LEGUMES', 'EGGS_MEAT_FISH'] },
      { role: 'Warm vegetables', groups: ['VEGETABLES', 'LEAFY_GREENS'] },
      { role: 'A little curd or a warm vegetable', groups: ['DAIRY_CURD', 'VEGETABLES'], tags: ['fermented'] },
    ],
  },
];

/** Shown under the BMI reading. BMI alone is never a diagnosis. */
export const BMI_DISCLAIMER =
  'BMI is a rough screening number, not a diagnosis. It does not describe muscle, fitness or overall health, and healthy ranges differ between people. Please treat it as one small signal among many.';

/** Shown under the plan. It is a gentle suggestion, not medical advice. */
export const PLAN_DISCLAIMER =
  'This plan is a general wellness suggestion based on everyday Indian food and the ICMR-NIN Dietary Guidelines for Indians. It is not medical or nutritional advice, and it sets no weight or calorie targets.';
