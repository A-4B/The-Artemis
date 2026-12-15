import type { Phase } from '@/config/cycle';
import { BMI, BMI_FOCUS, PLAN_TARGETS, type BmiCategory } from '@/config/plan';
import type { FoodGroupName, RegionName } from '@/data/indian-foods';
import { computeBmi, categorizeBmi, proteinTargetG } from '@/lib/bmi';
import { prisma } from '@/lib/db';
import { resolveExampleDay, type PlanFood, type PlanMeal } from '@/lib/plan';
import type { DietPreferenceValue, RegionValue } from '@/lib/validation';
import type { SettingsDto } from './settings';

/**
 * The BMI reading + personalised diet plan (spec §6), assembled for the `/plan`
 * page. The maths lives in `src/lib/bmi` and the food selection in
 * `src/lib/plan` — this layer only reads the database and glues the pieces.
 */

export interface PlanFocus {
  title: string;
  body: string;
  emphasise: FoodGroupName[];
}

export interface PlanTargets {
  /** Protein target in grams, from the user's weight. Null until weight is set. */
  proteinG: number | null;
  waterMl: number;
  vegFruitPortions: number;
  fibreG: number;
}

export interface PlanView {
  /** True once height and weight are both known, so a BMI can be shown. */
  hasInputs: boolean;
  /** False for under-18s, where adult BMI categories do not apply. */
  adult: boolean;
  category: BmiCategory | null;
  /** Null when inputs are missing, or when the user is under 18. */
  focus: PlanFocus | null;
  targets: PlanTargets;
  phase: Phase | 'unknown';
  meals: PlanMeal[];
}

/** Every food the plan may draw from: the seed table plus the user's own foods. */
async function loadPlanFoods(userId: string): Promise<PlanFood[]> {
  const rows = await prisma.foodItem.findMany({
    where: { OR: [{ isCustom: false }, { createdById: userId }] },
    select: {
      id: true,
      name: true,
      nameHi: true,
      nameBn: true,
      foodGroup: true,
      region: true,
      isVegan: true,
      tags: true,
      servingLabel: true,
    },
    orderBy: { name: 'asc' },
  });

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    nameHi: row.nameHi,
    nameBn: row.nameBn,
    foodGroup: row.foodGroup as FoodGroupName,
    region: row.region as RegionName,
    isVegan: row.isVegan,
    tags: row.tags,
    servingLabel: row.servingLabel,
  }));
}

export async function getPlanView(
  userId: string,
  settings: SettingsDto,
  phase: Phase | 'unknown',
): Promise<PlanView> {
  const { heightCm, weightKg, age } = settings;
  const hasInputs = heightCm !== null && weightKg !== null;
  const adult = age >= BMI.adultAge;

  // Adult BMI categories only. Under-18s need BMI-for-age charts, so we hold the
  // reading back rather than mislabel a growing body.
  const category =
    hasInputs ? categorizeBmi(computeBmi(heightCm as number, weightKg as number)) : null;

  const targets: PlanTargets = {
    proteinG: weightKg !== null ? proteinTargetG(weightKg, settings.proteinTargetGPerKg) : null,
    waterMl: settings.waterTargetMl > 0 ? settings.waterTargetMl : PLAN_TARGETS.waterMlFallback,
    vegFruitPortions: PLAN_TARGETS.vegFruitPortions,
    fibreG: PLAN_TARGETS.fibreG,
  };

  const foods = await loadPlanFoods(userId);
  const meals = resolveExampleDay(foods, {
    dietPreference: settings.dietPreference as DietPreferenceValue,
    region: settings.region as RegionValue,
    phase,
    // Without a BMI we still build a sensible sample day from the "normal" focus.
    category: category ?? 'normal',
  });

  return {
    hasInputs,
    adult,
    category,
    focus: category && adult ? BMI_FOCUS[category] : null,
    targets,
    phase,
    meals,
  };
}
