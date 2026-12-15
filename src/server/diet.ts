import { Prisma, type FoodItem, type MealLog, type MealType, type Settings } from '@prisma/client';
import { SCORING_CONFIG } from '@/config/scoring';
import type { Phase } from '@/config/cycle';
import type { FoodGroupName } from '@/data/indian-foods';
import { phaseForDate } from '@/lib/cycle';
import {
  matchesQuery,
  scoreDay,
  scoreRolling,
  toLoggedFood,
  type DayInput,
  type DietInputs,
  type DietScoreFlags,
  type DietScoreResult,
  type LoggedFood,
  type NutrientTotals,
  type ScoreComponent,
} from '@/lib/diet';
import { addDaysTo, dayKey } from '@/lib/date';
import { prisma } from '@/lib/db';
import { badRequest, notFound } from '@/lib/api';
import type {
  CustomFoodInput,
  DietPreferenceValue,
  FoodGroupValue,
  MealCreateInput,
  RegionValue,
} from '@/lib/validation';
import { dbDateToDayKey, dayKeyToDbDate } from './shared';
import { loadCycleModel } from './cycle';
import { ensureSettings } from './settings';

/** The settings slice the diet engine needs. */
export interface DietSettings {
  waterTargetMl: number;
  weightKg: number | null;
  proteinTargetGPerKg: number;
  dietPreference: DietPreferenceValue;
}

/** Narrow a full settings row to what the scorer reads. */
export function settingsToDietSettings(settings: Settings): DietSettings {
  return {
    waterTargetMl: settings.waterTargetMl,
    weightKg: settings.weightKg,
    proteinTargetGPerKg: settings.proteinTargetGPerKg,
    dietPreference: settings.dietPreference as DietPreferenceValue,
  };
}

export interface FoodDto {
  id: string;
  name: string;
  nameHi: string | null;
  nameBn: string | null;
  foodGroup: FoodGroupValue;
  region: RegionValue;
  isVegan: boolean;
  tags: string[];
  servingLabel: string;
  servingGrams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fibre: number;
  iron: number;
  calcium: number;
  isCustom: boolean;
}

export interface MealDto {
  id: string;
  date: string;
  mealType: MealType;
  servings: number;
  food: FoodDto;
}

export interface DietScoreView {
  date: string;
  total: number;
  components: ScoreComponent[];
  totals: NutrientTotals;
  flags: DietScoreFlags;
  tips: string[];
  celebrate: boolean;
  rollingAverage: number;
  rollingDays: { date: string; total: number; calories: number }[];
  lowIntake: boolean;
  lowIntakeMessage?: string;
  variety: { present: FoodGroupName[]; applicable: FoodGroupName[] };
}

type MealWithFood = MealLog & { foodItem: FoodItem };

function toFoodDto(food: FoodItem): FoodDto {
  return {
    id: food.id,
    name: food.name,
    nameHi: food.nameHi,
    nameBn: food.nameBn,
    foodGroup: food.foodGroup as FoodGroupValue,
    region: food.region as RegionValue,
    isVegan: food.isVegan,
    tags: food.tags,
    servingLabel: food.servingLabel,
    servingGrams: food.servingGrams,
    calories: food.calories,
    protein: food.protein,
    carbs: food.carbs,
    fat: food.fat,
    fibre: food.fibre,
    iron: food.iron,
    calcium: food.calcium,
    isCustom: food.isCustom,
  };
}

function toMealDto(meal: MealWithFood): MealDto {
  return {
    id: meal.id,
    date: dbDateToDayKey(meal.date),
    mealType: meal.mealType,
    servings: meal.servings,
    food: toFoodDto(meal.foodItem),
  };
}

function toDietInputs(settings: DietSettings, foods: LoggedFood[], waterMl: number | null): DietInputs {
  return {
    foods,
    waterMl,
    waterTargetMl: settings.waterTargetMl,
    weightKg: settings.weightKg,
    proteinPerKg: settings.proteinTargetGPerKg,
    dietPreference: settings.dietPreference,
  };
}

// ── food + meal reads ───────────────────────────────────────────────────────

/** Prisma filter that hides foods the user's diet preference excludes. */
function preferenceFilter(preference?: DietPreferenceValue): Prisma.FoodItemWhereInput {
  switch (preference) {
    case 'VEGAN':
      return { isVegan: true };
    case 'VEGETARIAN':
      return { foodGroup: { not: 'EGGS_MEAT_FISH' } };
    case 'EGGETARIAN':
      // Eggs stay; meat and fish go.
      return {
        OR: [{ foodGroup: { not: 'EGGS_MEAT_FISH' } }, { tags: { has: 'egg' } }],
      };
    default:
      return {};
  }
}

export interface FoodSearchParams {
  q?: string;
  group?: FoodGroupValue;
  preference?: DietPreferenceValue;
  region?: RegionValue;
  limit?: number;
}

/**
 * Search the seeded Indian food database. Filtering by name is done in memory
 * with the same pure helper the tests use, so ranking can never drift between
 * server and client.
 */
export async function searchFoods(params: FoodSearchParams = {}): Promise<FoodDto[]> {
  const rows = await prisma.foodItem.findMany({
    where: {
      ...preferenceFilter(params.preference),
      ...(params.group ? { foodGroup: params.group } : {}),
      ...(params.region && params.region !== 'ALL' ? { region: { in: [params.region, 'ALL'] } } : {}),
    },
    orderBy: { name: 'asc' },
    take: 600,
  });

  const filtered = params.q
    ? rows.filter((row) => matchesQuery([row.name, row.nameHi, row.nameBn], params.q as string))
    : rows;

  return filtered.slice(0, params.limit ?? 40).map(toFoodDto);
}

export async function getFoodById(id: string): Promise<FoodDto | null> {
  const row = await prisma.foodItem.findUnique({ where: { id } });
  return row ? toFoodDto(row) : null;
}

export async function createCustomFood(userId: string, input: CustomFoodInput): Promise<FoodDto> {
  try {
    const row = await prisma.foodItem.create({
      data: {
        name: input.name,
        foodGroup: input.foodGroup,
        region: input.region ?? 'ALL',
        isVegan: input.foodGroup !== 'DAIRY_CURD' && input.foodGroup !== 'EGGS_MEAT_FISH',
        tags: input.tags ?? [],
        calories: input.calories,
        protein: input.protein,
        carbs: input.carbs,
        fat: input.fat,
        fibre: input.fibre,
        iron: input.iron,
        calcium: input.calcium,
        servingLabel: input.servingLabel,
        servingGrams: input.servingGrams,
        source: 'User-entered (approximate)',
        isCustom: true,
        createdById: userId,
      },
    });
    return toFoodDto(row);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw badRequest('You already have a food with that name and serving size.');
    }
    throw error;
  }
}

export async function loadMeals(userId: string, dateKeyValue: string): Promise<MealDto[]> {
  const rows = await prisma.mealLog.findMany({
    where: { userId, date: dayKeyToDbDate(dateKeyValue) },
    include: { foodItem: true },
    orderBy: [{ createdAt: 'asc' }],
  });
  return rows.map(toMealDto);
}

export async function loadWindow(
  userId: string,
  endKey: string,
  days: number,
  settings: DietSettings,
): Promise<DayInput[]> {
  const end = new Date(`${endKey}T00:00:00.000Z`);
  const startKeyValue = dayKey(addDaysTo(end, -(days - 1)));

  const [meals, logs] = await Promise.all([
    prisma.mealLog.findMany({
      where: {
        userId,
        date: { gte: dayKeyToDbDate(startKeyValue), lte: dayKeyToDbDate(endKey) },
      },
      include: { foodItem: true },
    }),
    prisma.dailyLog.findMany({
      where: {
        userId,
        date: { gte: dayKeyToDbDate(startKeyValue), lte: dayKeyToDbDate(endKey) },
      },
      select: { date: true, waterMl: true },
    }),
  ]);

  const mealsByDay = new Map<string, LoggedFood[]>();
  for (const meal of meals) {
    const key = dbDateToDayKey(meal.date);
    const list = mealsByDay.get(key) ?? [];
    list.push(toLoggedFood(meal));
    mealsByDay.set(key, list);
  }
  const waterByDay = new Map(logs.map((log) => [dbDateToDayKey(log.date), log.waterMl]));

  const out: DayInput[] = [];
  let cursor = addDaysTo(end, -(days - 1));
  for (let i = 0; i < days; i += 1) {
    const key = dayKey(cursor);
    out.push({
      date: cursor,
      inputs: toDietInputs(settings, mealsByDay.get(key) ?? [], waterByDay.get(key) ?? null),
    });
    cursor = addDaysTo(cursor, 1);
  }
  return out;
}

// ── scoring ─────────────────────────────────────────────────────────────────

export function scoreOneDay(inputs: DietInputs): DietScoreResult {
  return scoreDay(inputs, SCORING_CONFIG);
}

/** The 7-day rolling score plus today's breakdown, ready for the UI. */
export async function getDietScoreView(
  userId: string,
  settings: DietSettings,
  endKey: string,
  phase?: Phase | 'unknown',
): Promise<DietScoreView> {
  const window = await loadWindow(userId, endKey, SCORING_CONFIG.rollingWindowDays, settings);
  const rolling = scoreRolling(window, SCORING_CONFIG, phase);
  const today = scoreOneDay(window[window.length - 1].inputs);

  return {
    date: endKey,
    total: today.total,
    components: today.components,
    totals: today.totals,
    flags: today.flags,
    tips: rolling.tips,
    celebrate: today.celebrate,
    rollingAverage: rolling.average,
    rollingDays: rolling.days,
    lowIntake: rolling.lowIntake,
    lowIntakeMessage: rolling.lowIntakeMessage,
    variety: { present: today.varietyGroupsPresent, applicable: today.varietyGroupsApplicable },
  };
}

/** Per-day totals over a longer window, for the trend chart (§2F). */
export async function getDietTrend(
  userId: string,
  settings: DietSettings,
  days: number,
  endKey: string,
): Promise<{ date: string; total: number; calories: number }[]> {
  const window = await loadWindow(userId, endKey, days, settings);
  return window.map((day) => {
    const result = scoreOneDay(day.inputs);
    return { date: dayKey(day.date), total: result.total, calories: Math.round(result.totals.calories) };
  });
}

/** Persist the computed score so `/diet` history and the export stay consistent. */
export async function persistDayScore(
  userId: string,
  dateKeyValue: string,
  view: DietScoreView,
): Promise<void> {
  const date = dayKeyToDbDate(dateKeyValue);
  const data = {
    total: view.total,
    rolling7: view.rollingAverage,
    breakdown: view.components as unknown as Prisma.InputJsonValue,
    tips: view.tips as unknown as Prisma.InputJsonValue,
    flags: view.flags as unknown as Prisma.InputJsonValue,
  };
  await prisma.dietScore.upsert({
    where: { userId_date: { userId, date } },
    update: data,
    create: { userId, date, ...data },
  });
}

/**
 * Resolve the phase for a day, then recompute and store that day's score.
 * Loads the user's own settings and cycle history so the stored score always
 * matches what the UI would compute.
 */
async function refreshScore(userId: string, dateKeyValue: string): Promise<void> {
  const settings = await ensureSettings(userId);
  const model = await loadCycleModel(userId, {
    usualCycleLength: settings.usualCycleLength,
    usualPeriodLength: settings.usualPeriodLength,
  });
  const phase = phaseForDate(new Date(`${dateKeyValue}T00:00:00.000Z`), model).phase;
  const view = await getDietScoreView(userId, settingsToDietSettings(settings), dateKeyValue, phase);
  await persistDayScore(userId, dateKeyValue, view);
}

// ── meal mutations ──────────────────────────────────────────────────────────

export async function addMeal(userId: string, input: MealCreateInput): Promise<MealDto> {
  const food = await prisma.foodItem.findUnique({ where: { id: input.foodItemId } });
  if (!food) throw notFound('That food is no longer available.');
  if (food.isCustom && food.createdById !== userId) throw notFound('That food is not available.');

  const row = await prisma.mealLog.create({
    data: {
      userId,
      date: dayKeyToDbDate(input.date),
      mealType: input.mealType,
      foodItemId: input.foodItemId,
      servings: input.servings,
    },
    include: { foodItem: true },
  });

  await refreshScore(userId, input.date);
  return toMealDto(row);
}

export async function updateMealServings(
  userId: string,
  mealId: string,
  servings: number,
): Promise<void> {
  const meal = await prisma.mealLog.findFirst({ where: { id: mealId, userId } });
  if (!meal) throw notFound('That meal entry was not found.');

  await prisma.mealLog.update({ where: { id: mealId }, data: { servings } });
  await refreshScore(userId, dbDateToDayKey(meal.date));
}

export async function deleteMeal(userId: string, mealId: string): Promise<void> {
  const meal = await prisma.mealLog.findFirst({ where: { id: mealId, userId } });
  if (!meal) throw notFound('That meal entry was not found.');

  await prisma.mealLog.delete({ where: { id: mealId } });
  await refreshScore(userId, dbDateToDayKey(meal.date));
}

export async function exportMealRows(userId: string) {
  const rows = await prisma.mealLog.findMany({
    where: { userId },
    include: { foodItem: true },
    orderBy: [{ date: 'asc' }],
  });
  return rows.map((row) => ({
    date: dbDateToDayKey(row.date),
    mealType: row.mealType,
    food: row.foodItem.name,
    servingLabel: row.foodItem.servingLabel,
    servings: row.servings,
    approxCalories: Math.round((row.foodItem.calories * row.foodItem.servingGrams * row.servings) / 100),
  }));
}
