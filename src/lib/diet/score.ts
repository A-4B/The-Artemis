import { SCORING_CONFIG, type ScoringConfig } from '@/config/scoring';
import { clamp01, clampNumber } from '@/lib/date';
import type { FoodGroupName } from '@/data/indian-foods';
import type {
  DietInputs,
  DietScoreFlags,
  DietScoreResult,
  LoggedFood,
  NutrientTotals,
  ScoreComponent,
} from './types';

/** Tags that mark a food as something to have a little less of. */
const PROCESSED_TAGS = ['fried', 'sugary', 'ultra-processed'];
const PROCESSED_GROUP = 'SUGARY_PROCESSED' satisfies FoodGroupName;

const EMPTY_TOTALS: NutrientTotals = {
  calories: 0,
  protein: 0,
  carbs: 0,
  fat: 0,
  fibre: 0,
  iron: 0,
  calcium: 0,
};

/** Scale a food's per-100 g values by the grams actually eaten. */
export function foodNutrients(food: LoggedFood): NutrientTotals {
  const grams = Math.max(food.servings, 0) * Math.max(food.servingGrams, 0);
  const factor = grams / 100;
  return {
    calories: food.per100g.calories * factor,
    protein: food.per100g.protein * factor,
    carbs: food.per100g.carbs * factor,
    fat: food.per100g.fat * factor,
    fibre: food.per100g.fibre * factor,
    iron: food.per100g.iron * factor,
    calcium: food.per100g.calcium * factor,
  };
}

export function sumNutrients(foods: LoggedFood[]): NutrientTotals {
  return foods.reduce<NutrientTotals>((acc, food) => {
    const n = foodNutrients(food);
    return {
      calories: acc.calories + n.calories,
      protein: acc.protein + n.protein,
      carbs: acc.carbs + n.carbs,
      fat: acc.fat + n.fat,
      fibre: acc.fibre + n.fibre,
      iron: acc.iron + n.iron,
      calcium: acc.calcium + n.calcium,
    };
  }, { ...EMPTY_TOTALS });
}

function totalServings(foods: LoggedFood[]): number {
  return foods.reduce((sum, f) => sum + Math.max(f.servings, 0), 0);
}

function servingsWithTag(foods: LoggedFood[], tag: string): number {
  return foods
    .filter((f) => f.tags.includes(tag))
    .reduce((sum, f) => sum + Math.max(f.servings, 0), 0);
}

function servingsInGroups(foods: LoggedFood[], groups: string[]): number {
  return foods
    .filter((f) => (groups as string[]).includes(f.foodGroup))
    .reduce((sum, f) => sum + Math.max(f.servings, 0), 0);
}

function isProcessed(food: LoggedFood): boolean {
  return (
    food.foodGroup === PROCESSED_GROUP ||
    PROCESSED_TAGS.some((tag) => food.tags.includes(tag))
  );
}

/** Which food groups "count" for variety given the user's diet preference. */
export function applicableGroups(preference: DietInputs['dietPreference'], config: ScoringConfig): FoodGroupName[] {
  const base = [...config.variety.groups];
  // The eggs/meat/fish group only applies when the user actually eats it.
  const includeAnimals = preference === 'NON_VEGETARIAN' || preference === 'EGGETARIAN';
  return (includeAnimals ? [...base, ...config.variety.conditionalGroups] : base) as FoodGroupName[];
}

/**
 * Re-normalise a score into [0, maxPoints] and round to 2 decimals so the
 * breakdown numbers always add up to the total that is displayed.
 */
function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * The daily diet score.
 *
 * Every component is deliberately transparent — `components` is exactly the
 * breakdown the UI shows when the user asks "why did I get 7.2/10?".
 * See src/config/scoring.ts for the weights.
 */
export function scoreDay(inputs: DietInputs, config: ScoringConfig = SCORING_CONFIG): DietScoreResult {
  const foods = inputs.foods.filter((f) => f.servings > 0);
  const totals = sumNutrients(foods);
  const servingsTotal = totalServings(foods);
  const components: ScoreComponent[] = [];

  // ── 1. Variety across food groups ────────────────────────────────────────
  const groups = applicableGroups(inputs.dietPreference, config);
  const present = groups.filter((g) => foods.some((f) => f.foodGroup === g));
  const varietyPoints = groups.length > 0 ? (present.length / groups.length) * config.variety.maxPoints : 0;
  components.push({
    key: 'variety',
    label: 'Variety across food groups',
    points: round2(varietyPoints),
    maxPoints: config.variety.maxPoints,
    detail:
      present.length === 0
        ? 'Log a few meals and this will fill up — every different food group you include adds a little here.'
        : `You covered ${present.length} of ${groups.length} food groups today.`,
  });

  // ── 2. Protein adequacy ──────────────────────────────────────────────────
  const referenceWeight = inputs.weightKg && inputs.weightKg > 0 ? inputs.weightKg : config.protein.referenceWeightKg;
  const proteinTarget = referenceWeight * (inputs.proteinPerKg || config.protein.gPerKg);
  const proteinPoints = clamp01(totals.protein / proteinTarget) * config.protein.maxPoints;
  components.push({
    key: 'protein',
    label: 'Protein',
    points: round2(proteinPoints),
    maxPoints: config.protein.maxPoints,
    detail: `About ${Math.round(totals.protein)} g protein, against a gentle target of roughly ${Math.round(proteinTarget)} g.`,
  });

  // ── 3. Vegetables and fruit (5 portions + some leafy greens) ─────────────
  const vegFruitServings = servingsInGroups(foods, ['VEGETABLES', 'LEAFY_GREENS', 'FRUITS']);
  const portionPoints =
    clamp01(vegFruitServings / config.vegetablesAndFruit.portionsTarget) *
    (config.vegetablesAndFruit.maxPoints - config.vegetablesAndFruit.leafyBonusPoints);
  const hasLeafy = foods.some((f) => f.foodGroup === 'LEAFY_GREENS');
  const leafyPoints = hasLeafy ? config.vegetablesAndFruit.leafyBonusPoints : 0;
  components.push({
    key: 'vegetablesAndFruit',
    label: 'Vegetables and fruit',
    points: round2(portionPoints + leafyPoints),
    maxPoints: config.vegetablesAndFruit.maxPoints,
    detail: `${vegFruitServings} portion${vegFruitServings === 1 ? '' : 's'} of vegetables and fruit${
      hasLeafy ? ', including something leafy' : ' — a little greenery would add the last bit'
    }.`,
  });

  // ── 4. Fibre and whole grains ────────────────────────────────────────────
  const halfFibre = config.fibreAndWholeGrains.maxPoints / 2;
  const fibrePoints = clamp01(totals.fibre / config.fibreAndWholeGrains.fibreTargetG) * halfFibre;
  const cerealServings = servingsInGroups(foods, ['CEREALS_MILLETS']);
  const wholeGrainServings = servingsWithTag(foods, 'whole-grain');
  const wholeGrainShare = cerealServings > 0 ? Math.min(wholeGrainServings / cerealServings, 1) : 0;
  const wholeGrainPoints =
    clamp01(wholeGrainShare / config.fibreAndWholeGrains.wholeGrainShareTarget) * halfFibre;
  components.push({
    key: 'fibreAndWholeGrains',
    label: 'Fibre and whole grains',
    points: round2(fibrePoints + wholeGrainPoints),
    maxPoints: config.fibreAndWholeGrains.maxPoints,
    detail: `About ${Math.round(totals.fibre)} g fibre${
      cerealServings > 0
        ? `, and ${Math.round(wholeGrainShare * 100)}% of your grains were whole grain or millet`
        : ''
    }.`,
  });

  // ── 5. Iron- and calcium-rich foods ──────────────────────────────────────
  const ironServings = servingsWithTag(foods, 'iron-rich');
  const calciumServings = servingsWithTag(foods, 'calcium-rich');
  const ironPoints = clamp01(ironServings / config.ironAndCalcium.ironServingsTarget) * (config.ironAndCalcium.maxPoints / 2);
  const calciumPoints =
    clamp01(calciumServings / config.ironAndCalcium.calciumServingsTarget) * (config.ironAndCalcium.maxPoints / 2);
  components.push({
    key: 'ironAndCalcium',
    label: 'Iron and calcium',
    points: round2(ironPoints + calciumPoints),
    maxPoints: config.ironAndCalcium.maxPoints,
    detail: `${ironServings} iron-rich and ${calciumServings} calcium-rich serving${
      calciumServings === 1 ? '' : 's'
    } (think greens, dal, ragi, jaggery, curd, til).`,
  });

  // ── 6. Ultra-processed, fried and sugary foods (bonus / gentle penalty) ──
  const processedServings = foods
    .filter(isProcessed)
    .reduce((sum, f) => sum + Math.max(f.servings, 0), 0);
  const excess = Math.max(0, processedServings - config.ultraProcessed.freeServings);
  const processedPoints = clampNumber(
    config.ultraProcessed.maxPoints - excess * config.ultraProcessed.pointsPerExtraServing,
    config.ultraProcessed.minPoints,
    config.ultraProcessed.maxPoints,
  );
  components.push({
    key: 'ultraProcessed',
    label: 'Fried, sugary and packaged foods',
    points: round2(processedPoints),
    maxPoints: config.ultraProcessed.maxPoints,
    detail:
      processedServings <= config.ultraProcessed.freeServings
        ? 'Nicely balanced — no need to cut anything out.'
        : `${processedServings} servings from fried, sweet or packaged food. A gentle nudge, not a rule.`,
  });

  // ── 7. Hydration (±) ─────────────────────────────────────────────────────
  const waterTarget = inputs.waterTargetMl > 0 ? inputs.waterTargetMl : 2500;
  const waterRatio = (inputs.waterMl ?? 0) / waterTarget;
  const slope = config.hydration.maxAdjustment / (1 - config.hydration.neutralRatio);
  const hydrationPoints = clampNumber(
    (waterRatio - config.hydration.neutralRatio) * slope,
    -config.hydration.maxAdjustment,
    config.hydration.maxAdjustment,
  );
  components.push({
    key: 'hydration',
    label: 'Hydration',
    points: round2(hydrationPoints),
    maxPoints: config.hydration.maxAdjustment,
    detail:
      inputs.waterMl == null
        ? 'Log your water to include this.'
        : `${Math.round((inputs.waterMl / 1000) * 10) / 10} L of your ${Math.round(waterTarget / 100) / 10} L goal.`,
  });

  const rawTotal = components.reduce((sum, c) => sum + c.points, 0);
  const total = round2(clampNumber(rawTotal, config.clampMin, config.maxTotal));

  const processedOnly = servingsTotal > 0 && foods.every(isProcessed);
  const flags: DietScoreFlags = {
    emptyDay: foods.length === 0,
    onlyProcessed: processedOnly,
    veganDay: inputIsVegan(inputs),
    lowIntake: false,
  };

  return {
    total,
    components,
    totals,
    flags,
    varietyGroupsPresent: present,
    varietyGroupsApplicable: groups,
    celebrate: !flags.emptyDay && total > 0,
  };
}

/**
 * A "vegan day" is inferred from the preference, not from individual foods,
 * because a vegan user eating only fruit is still having a vegan day.
 */
function inputIsVegan(inputs: DietInputs): boolean {
  return inputs.dietPreference === 'VEGAN';
}
