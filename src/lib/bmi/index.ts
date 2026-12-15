import { BMI, type BmiCategory } from '@/config/plan';

/**
 * Pure BMI maths (spec §6: keep domain logic free of I/O so it can be tested).
 *
 * ⚠️  BMI is a *screening* number, not a diagnosis. It cannot tell muscle from
 * fat, and it is only meaningful for adults — for anyone under 18 the healthy
 * range depends on age and sex, so we flag that instead of guessing. All the
 * thresholds live in `src/config/plan.ts`.
 */

export interface BmiResult {
  /** Body mass index, rounded to one decimal. */
  bmi: number;
  category: BmiCategory;
  /** False for under-18s: adult cut-offs do not apply to growing bodies. */
  adult: boolean;
  /** Weight band that sits inside the healthy BMI range for this height. */
  healthyMinKg: number;
  healthyMaxKg: number;
}

const round1 = (value: number): number => Math.round(value * 10) / 10;

/** BMI = kg / m². Height is entered in centimetres. */
export function computeBmi(heightCm: number, weightKg: number): number {
  const metres = heightCm / 100;
  return round1(weightKg / (metres * metres));
}

/** Map a BMI value to its South Asian adult category (see config for cut-offs). */
export function categorizeBmi(bmi: number): BmiCategory {
  if (bmi < BMI.normalMin) return 'underweight';
  if (bmi < BMI.overweightMin) return 'normal';
  if (bmi < BMI.obeseMin) return 'overweight';
  return 'obese';
}

/**
 * The weight range that would place this height inside the healthy BMI band.
 * Shown as context ("a rough healthy range for your height"), never as a goal.
 */
export function healthyWeightRange(heightCm: number): { minKg: number; maxKg: number } {
  const metres = heightCm / 100;
  return {
    minKg: round1(BMI.healthyLow * metres * metres),
    maxKg: round1(BMI.healthyHigh * metres * metres),
  };
}

/** One call that gives the UI everything it needs for a reading. */
export function bmiFor(input: { heightCm: number; weightKg: number; age: number }): BmiResult {
  const bmi = computeBmi(input.heightCm, input.weightKg);
  const range = healthyWeightRange(input.heightCm);
  return {
    bmi,
    category: categorizeBmi(bmi),
    adult: input.age >= BMI.adultAge,
    healthyMinKg: range.minKg,
    healthyMaxKg: range.maxKg,
  };
}

/**
 * Daily protein target in grams, from body weight. This is the single hand-off
 * from the BMI side to the diet plan — the same sum the diet score already uses.
 */
export function proteinTargetG(weightKg: number, gramsPerKg: number): number {
  return Math.round(weightKg * gramsPerKg);
}
