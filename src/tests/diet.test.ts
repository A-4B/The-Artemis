import { describe, expect, it } from 'vitest';
import { buildSeedFoods } from '@/data/indian-foods';
import { SCORING_CONFIG } from '@/config/scoring';
import { applicableGroups, scoreDay, scoreRolling, tipsFor } from '@/lib/diet';
import type { DayInput, DietInputs, LoggedFood } from '@/lib/diet';
import { fromDayKey } from '@/lib/date';

const seed = buildSeedFoods();
const byName = new Map(seed.map((f) => [f.name, f]));

function food(name: string, servings = 1): LoggedFood {
  const f = byName.get(name);
  if (!f) throw new Error(`Seed food not found: ${name}`);
  return {
    foodGroup: f.foodGroup,
    tags: f.tags,
    servings,
    servingGrams: f.servingGrams,
    per100g: {
      calories: f.calories,
      protein: f.protein,
      carbs: f.carbs,
      fat: f.fat,
      fibre: f.fibre,
      iron: f.iron,
      calcium: f.calcium,
    },
  };
}

function inputs(overrides: Partial<DietInputs> = {}): DietInputs {
  return {
    foods: [],
    waterMl: 2500,
    waterTargetMl: 2500,
    weightKg: null,
    proteinPerKg: 0.8,
    dietPreference: 'VEGETARIAN',
    ...overrides,
  };
}

describe('food database integrity', () => {
  it('seeds at least 150 Indian foods (spec §2E)', () => {
    expect(seed.length).toBeGreaterThanOrEqual(150);
  });

  it('has unique (name, serving) pairs so the Prisma unique constraint holds', () => {
    const keys = seed.map((f) => `${f.name}::${f.servingLabel}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('has plausible, non-negative nutrient values and a serving weight', () => {
    for (const f of seed) {
      for (const value of [f.calories, f.protein, f.carbs, f.fat, f.fibre, f.iron, f.calcium]) {
        expect(Number.isFinite(value)).toBe(true);
        expect(value).toBeGreaterThanOrEqual(0);
      }
      expect(f.servingGrams).toBeGreaterThan(0);
      expect(f.source.length).toBeGreaterThan(0);
    }
  });

  it('covers every food group the scoring engine looks at', () => {
    const groups = new Set(seed.map((f) => f.foodGroup));
    for (const g of [
      'CEREALS_MILLETS',
      'PULSES_LEGUMES',
      'VEGETABLES',
      'LEAFY_GREENS',
      'FRUITS',
      'DAIRY_CURD',
      'NUTS_SEEDS',
      'EGGS_MEAT_FISH',
    ]) {
      expect(groups.has(g as never)).toBe(true);
    }
  });

  it('marks animal foods as not vegan and plant foods as vegan', () => {
    expect(byName.get('Curd (full fat)')?.isVegan).toBe(false);
    expect(byName.get('Boiled egg')?.isVegan).toBe(false);
    expect(byName.get('Palak (spinach, cooked)')?.isVegan).toBe(true);
    expect(byName.get('Toor dal (cooked)')?.isVegan).toBe(true);
  });
});

describe('diet score - normal days', () => {
  it('gives a high score to a varied, balanced day', () => {
    const result = scoreDay(
      inputs({
        foods: [
          food('Roti (whole wheat)', 3),
          food('Soya chunks curry'),
          food('Mixed veg sabzi'),
          food('Palak (spinach, cooked)'),
          food('Curd (full fat)'),
          food('Banana'),
          food('Almonds'),
        ],
      }),
    );
    expect(result.total).toBeGreaterThanOrEqual(8);
    expect(result.flags.onlyProcessed).toBe(false);
    expect(result.varietyGroupsPresent.length).toBeGreaterThanOrEqual(6);
  });

  it('always shows a breakdown that adds up to the total', () => {
    const result = scoreDay(inputs({ foods: [food('Roti (whole wheat)', 2), food('Toor dal (cooked)')] }));
    const sum = result.components.reduce((s, c) => s + c.points, 0);
    expect(Math.abs(sum - result.total)).toBeLessThanOrEqual(0.05);
  });

  it('scales the protein target with the optional weight', () => {
    const foods = [food('Toor dal (cooked)', 2)];
    const withoutWeight = scoreDay(inputs({ foods }));
    const heavier = scoreDay(inputs({ foods, weightKg: 80 }));
    const proteinOf = (r: typeof withoutWeight) => r.components.find((c) => c.key === 'protein')!.points;
    expect(proteinOf(heavier)).toBeLessThan(proteinOf(withoutWeight));
  });

  it('counts the hydration component in both directions', () => {
    const base = inputs({ foods: [food('Roti (whole wheat)', 2)] });
    const low = scoreDay({ ...base, waterMl: 200 });
    const high = scoreDay({ ...base, waterMl: 3000 });
    const hydration = (r: typeof low) => r.components.find((c) => c.key === 'hydration')!.points;
    expect(hydration(high)).toBeGreaterThan(hydration(low));
    expect(hydration(high)).toBeLessThanOrEqual(0.5);
    expect(hydration(low)).toBeGreaterThanOrEqual(-0.5);
  });
});

describe('diet score - edge cases', () => {
  it('handles an empty day without crashing and without inventing points', () => {
    const result = scoreDay(inputs({ foods: [], waterMl: null }));
    expect(result.flags.emptyDay).toBe(true);
    expect(result.total).toBe(0);
    const tips = tipsFor(result, 'luteal');
    expect(tips[0]).toMatch(/nothing logged yet/i);
    expect(tips.length).toBeLessThanOrEqual(3);
  });

  it('gives a low score to an only-junk day and never calls it balanced', () => {
    const result = scoreDay(
      inputs({
        foods: [food('Samosa', 2), food('Potato chips', 2), food('Cola drink', 1), food('Jalebi', 2)],
      }),
    );
    expect(result.flags.onlyProcessed).toBe(true);
    expect(result.total).toBeLessThan(4);
    expect(result.components.find((c) => c.key === 'ultraProcessed')!.points).toBeLessThan(0);
  });

  it('never exceeds 10 or drops below 0, even on an extreme junk day', () => {
    const junk = scoreDay(
      inputs({
        foods: [food('Samosa', 5), food('Bhujia', 5), food('Cream cake slice', 5), food('Namkeen mixture', 5)],
        waterMl: 0,
      }),
    );
    expect(junk.total).toBeGreaterThanOrEqual(0);
    expect(junk.total).toBeLessThanOrEqual(10);
  });

  it('applies the vegan day rules (no animal food group in the variety count)', () => {
    const vegan = applicableGroups('VEGAN', SCORING_CONFIG);
    const vegetarian = applicableGroups('VEGETARIAN', SCORING_CONFIG);
    const nonVeg = applicableGroups('NON_VEGETARIAN', SCORING_CONFIG);
    const eggetarian = applicableGroups('EGGETARIAN', SCORING_CONFIG);
    expect(vegan).not.toContain('EGGS_MEAT_FISH');
    expect(vegetarian).not.toContain('EGGS_MEAT_FISH');
    expect(nonVeg).toContain('EGGS_MEAT_FISH');
    expect(eggetarian).toContain('EGGS_MEAT_FISH');
    expect(vegan.length).toBe(7);
    expect(nonVeg.length).toBe(8);
  });

  it('scores a vegan day using plant foods only', () => {
    const result = scoreDay(
      inputs({
        dietPreference: 'VEGAN',
        foods: [
          food('Roti (whole wheat)', 2),
          food('Rajma (cooked)'),
          food('Mixed veg sabzi'),
          food('Methi leaves sabzi'),
          food('Banana'),
          food('Sesame seeds (til)'),
        ],
      }),
    );
    expect(result.flags.veganDay).toBe(true);
    expect(result.total).toBeGreaterThanOrEqual(6);
    expect(result.varietyGroupsApplicable).not.toContain('EGGS_MEAT_FISH');
  });
});

describe('diet score - rolling window and the low-intake guard', () => {
  const balanced: LoggedFood[] = [
    food('Roti (whole wheat)', 3),
    food('Soya chunks curry'),
    food('Mixed veg sabzi'),
    food('Palak (spinach, cooked)'),
    food('Curd (full fat)'),
    food('Banana'),
  ];

  it('excludes days with nothing logged instead of scoring them zero', () => {
    const days: DayInput[] = [
      { date: fromDayKey('2026-03-01'), inputs: inputs({ foods: [] }) },
      { date: fromDayKey('2026-03-02'), inputs: inputs({ foods: balanced }) },
    ];
    const rolling = scoreRolling(days);
    const dayScore = scoreDay(inputs({ foods: balanced })).total;
    expect(rolling.average).toBeCloseTo(dayScore, 1);
    expect(rolling.flagCounts.emptyDays).toBe(1);
  });

  it('raises the gentle low-intake message after several very low days', () => {
    const light = inputs({ foods: [food('Lemon water', 1), food('Green tea', 1)] });
    const days: DayInput[] = [
      { date: fromDayKey('2026-03-01'), inputs: light },
      { date: fromDayKey('2026-03-02'), inputs: light },
      { date: fromDayKey('2026-03-03'), inputs: light },
    ];
    const rolling = scoreRolling(days);
    expect(rolling.lowIntake).toBe(true);
    expect(rolling.lowIntakeMessage).toMatch(/doctor or a dietitian/i);
  });

  it('does not flag low intake for a normal week', () => {
    const days: DayInput[] = [1, 2, 3, 4, 5].map((n) => ({
      date: fromDayKey(`2026-04-0${n}`),
      inputs: inputs({ foods: balanced }),
    }));
    const rolling = scoreRolling(days);
    expect(rolling.lowIntake).toBe(false);
    expect(rolling.average).toBeGreaterThan(6);
  });

  it('returns 2-3 tips for the latest day', () => {
    const rolling = scoreRolling([
      { date: fromDayKey('2026-03-01'), inputs: inputs({ foods: balanced }) },
    ]);
    expect(rolling.tips.length).toBeGreaterThanOrEqual(2);
    expect(rolling.tips.length).toBeLessThanOrEqual(3);
  });
});
