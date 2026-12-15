import { describe, expect, it } from 'vitest';
import { BMI_FOCUS, PLAN_AVOID_TAGS } from '@/config/plan';
import { buildSeedFoods } from '@/data/indian-foods';
import { bmiFor, categorizeBmi, computeBmi, healthyWeightRange, proteinTargetG } from '@/lib/bmi';
import { matchesPreference, resolveExampleDay, type PlanFood, type PlanOptions } from '@/lib/plan';

// ── BMI maths ───────────────────────────────────────────────────────────────

describe('BMI maths', () => {
  it('computes BMI from centimetres and kilograms', () => {
    expect(computeBmi(160, 50)).toBe(19.5); // 50 / 1.6² = 19.53
    expect(computeBmi(170, 60)).toBe(20.8);
  });

  it('uses the South Asian adult cut-offs (18.5 / 23 / 25)', () => {
    expect(categorizeBmi(18.4)).toBe('underweight');
    expect(categorizeBmi(18.5)).toBe('normal');
    expect(categorizeBmi(22.9)).toBe('normal');
    expect(categorizeBmi(23)).toBe('overweight');
    expect(categorizeBmi(24.9)).toBe('overweight');
    expect(categorizeBmi(25)).toBe('obese');
  });

  it('flags under-18s instead of applying adult categories blindly', () => {
    expect(bmiFor({ heightCm: 150, weightKg: 45, age: 16 }).adult).toBe(false);
    expect(bmiFor({ heightCm: 160, weightKg: 55, age: 18 }).adult).toBe(true);
  });

  it('reports the healthy weight band for a height', () => {
    const range = healthyWeightRange(160);
    expect(range.minKg).toBe(47.4); // 18.5 × 2.56
    expect(range.maxKg).toBe(58.6); // 22.9 × 2.56
    expect(range.minKg).toBeLessThan(range.maxKg);
  });

  it('derives the protein target from body weight', () => {
    expect(proteinTargetG(55, 0.8)).toBe(44);
  });
});

// ── Plan generator ──────────────────────────────────────────────────────────

const catalogue: PlanFood[] = buildSeedFoods().map((food, index) => ({
  id: `f${index}`,
  name: food.name,
  nameHi: food.nameHi ?? null,
  nameBn: food.nameBn ?? null,
  foodGroup: food.foodGroup,
  region: food.region,
  isVegan: food.isVegan,
  tags: food.tags,
  servingLabel: food.servingLabel,
}));

function options(overrides: Partial<PlanOptions> = {}): PlanOptions {
  return {
    dietPreference: 'VEGETARIAN',
    region: 'NORTH',
    phase: 'follicular',
    category: 'normal',
    ...overrides,
  };
}

describe('diet plan generator', () => {
  it('fills every meal slot of the sample day', () => {
    const day = resolveExampleDay(catalogue, options());
    expect(day).toHaveLength(4);
    for (const meal of day) {
      expect(meal.items.length).toBeGreaterThan(0);
      for (const item of meal.items) {
        expect(item.role.length).toBeGreaterThan(0);
        expect(item.food).not.toBeNull();
      }
    }
  });

  it('never picks fried, sugary or packaged food for a wholesome day', () => {
    for (const preference of ['VEGETARIAN', 'VEGAN', 'EGGETARIAN', 'NON_VEGETARIAN'] as const) {
      const day = resolveExampleDay(catalogue, options({ dietPreference: preference }));
      for (const meal of day) {
        for (const item of meal.items) {
          for (const tag of PLAN_AVOID_TAGS) {
            expect(item.food?.tags).not.toContain(tag);
          }
        }
      }
    }
  });

  it('respects the diet preference (no dairy or meat on a vegan day)', () => {
    const vegan = resolveExampleDay(catalogue, options({ dietPreference: 'VEGAN' }));
    for (const meal of vegan) {
      for (const item of meal.items) {
        if (item.food) {
          expect(item.food.isVegan).toBe(true);
          expect(['DAIRY_CURD', 'EGGS_MEAT_FISH']).not.toContain(item.food.foodGroup);
        }
      }
    }
  });

  it('keeps vegetarian plates free of meat and fish', () => {
    const veg = resolveExampleDay(catalogue, options({ dietPreference: 'VEGETARIAN' }));
    for (const meal of veg) {
      for (const item of meal.items) {
        if (item.food) expect(item.food.foodGroup).not.toBe('EGGS_MEAT_FISH');
      }
    }
  });

  it('is deterministic — the same inputs always give the same day', () => {
    const a = resolveExampleDay(catalogue, options());
    const b = resolveExampleDay(catalogue, options());
    expect(a.map((m) => m.items.map((i) => i.food?.name))).toEqual(
      b.map((m) => m.items.map((i) => i.food?.name)),
    );
  });

  it('prefers the cycle-phase foods when choices are equal', () => {
    const menstrual = resolveExampleDay(catalogue, options({ phase: 'menstrual' }));
    const dinnerDal = menstrual[3].items.find((item) => item.role.includes('dal'));
    // Iron-rich dal suits the menstrual phase; a non-iron option would not win.
    expect(dinnerDal?.food?.tags).toContain('iron-rich');
  });

  it('gives every BMI category a supportive focus and emphasis groups', () => {
    for (const category of ['underweight', 'normal', 'overweight', 'obese'] as const) {
      expect(BMI_FOCUS[category].title.length).toBeGreaterThan(0);
      expect(BMI_FOCUS[category].emphasise.length).toBeGreaterThan(0);
    }
    expect(matchesPreference(
      { id: 'x', name: 'x', foodGroup: 'DAIRY_CURD', region: 'ALL', isVegan: false, tags: [], servingLabel: '1' },
      'VEGAN',
    )).toBe(false);
  });
});
