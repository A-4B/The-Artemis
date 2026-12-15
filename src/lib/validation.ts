import { z } from 'zod';
import { APP, LOCALES } from '@/config/app';
import { BMI } from '@/config/plan';

/**
 * Zod schemas for every value that crosses the API boundary (spec §3).
 *
 * The enum arrays are also exported for the UI (pickers, filters) so the client
 * and the server always agree on the allowed values.
 */

export const FLOW_INTENSITIES = ['SPOTTING', 'LIGHT', 'MEDIUM', 'HEAVY'] as const;
export const MOODS = ['LOW', 'FLAT', 'OKAY', 'GOOD', 'GREAT'] as const;
export const SYMPTOMS = [
  'CRAMPS',
  'HEADACHE',
  'BLOATING',
  'ACNE',
  'BACK_PAIN',
  'TENDER_BREASTS',
  'NAUSEA',
  'FATIGUE',
  'FOOD_CRAVINGS',
  'INSOMNIA',
  'ANXIETY',
  'MOOD_SWINGS',
] as const;
export const MEAL_TYPES = [
  'BREAKFAST',
  'MORNING_SNACK',
  'LUNCH',
  'EVENING_SNACK',
  'DINNER',
  'OTHER',
] as const;
export const DIET_PREFERENCES = ['VEGETARIAN', 'EGGETARIAN', 'NON_VEGETARIAN', 'VEGAN'] as const;
export const REGIONS = ['NORTH', 'SOUTH', 'EAST', 'WEST', 'NORTHEAST', 'ALL'] as const;
export const FOOD_GROUPS = [
  'CEREALS_MILLETS',
  'PULSES_LEGUMES',
  'VEGETABLES',
  'LEAFY_GREENS',
  'FRUITS',
  'DAIRY_CURD',
  'NUTS_SEEDS',
  'EGGS_MEAT_FISH',
  'FATS_OILS',
  'SUGARY_PROCESSED',
  'BEVERAGES',
  'CONDIMENTS',
] as const;

export type FlowIntensityValue = (typeof FLOW_INTENSITIES)[number];
export type MoodValue = (typeof MOODS)[number];
export type SymptomValue = (typeof SYMPTOMS)[number];
export type MealTypeValue = (typeof MEAL_TYPES)[number];
export type DietPreferenceValue = (typeof DIET_PREFERENCES)[number];
export type RegionValue = (typeof REGIONS)[number];
export type FoodGroupValue = (typeof FOOD_GROUPS)[number];

/** `YYYY-MM-DD`, interpreted in the user's local calendar day. */
export const dayString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the YYYY-MM-DD date format.');

const email = z.string().trim().toLowerCase().email('Please enter a valid email address.');
const nickname = z.string().trim().min(1, 'Please add a name or nickname.').max(40);
const age = z
  .number()
  .int('Age must be a whole number.')
  .min(APP.minAge, `You need to be at least ${APP.minAge} to use this app.`)
  .max(120, 'Please enter a realistic age.');

/** Height is only collected for the BMI reading; bounds live in config/plan.ts. */
const heightCm = z
  .number()
  .min(BMI.minHeightCm, `Please enter a height of at least ${BMI.minHeightCm} cm.`)
  .max(BMI.maxHeightCm, `Please enter a height of at most ${BMI.maxHeightCm} cm.`);

// ── auth ────────────────────────────────────────────────────────────────

export const registerSchema = z.object({
  email,
  password: z.string().min(8, 'Use at least 8 characters.').max(200),
  nickname,
  age,
  consent: z.literal(true, {
    errorMap: () => ({ message: 'Please agree to the privacy notice to continue.' }),
  }),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Please enter your password.').max(200),
});
export type LoginInput = z.infer<typeof loginSchema>;

// ── onboarding ──────────────────────────────────────────────────────────

/** Cycle length: a real value, or `null` for "I don't know" → marked estimated. */
const cycleLength = z.union([z.number().int().min(15).max(90), z.null()]);
const periodLength = z.union([z.number().int().min(1).max(15), z.null()]);

export const onboardingSchema = z.object({
  nickname,
  age,
  lastPeriodStart: dayString,
  periodLength,
  cycleLength,
  consent: z.literal(true, {
    errorMap: () => ({ message: 'Please agree to the privacy notice to continue.' }),
  }),
  dietPreference: z.enum(DIET_PREFERENCES).optional(),
  region: z.enum(REGIONS).optional(),
  language: z.enum(LOCALES).optional(),
  weightKg: z.number().min(25).max(250).nullable().optional(),
  heightCm: heightCm.nullable().optional(),
});
export type OnboardingInput = z.infer<typeof onboardingSchema>;

// ── cycle entries ───────────────────────────────────────────────────────

export const cycleCreateSchema = z
  .object({
    startDate: dayString,
    endDate: dayString.nullable().optional(),
    flow: z.enum(FLOW_INTENSITIES).nullable().optional(),
    notes: z.string().trim().max(500).nullable().optional(),
  })
  .refine((v) => !v.endDate || v.endDate >= v.startDate, {
    message: 'The end date cannot be before the start date.',
    path: ['endDate'],
  });
export type CycleCreateInput = z.infer<typeof cycleCreateSchema>;

export const cycleUpdateSchema = z
  .object({
    startDate: dayString.optional(),
    endDate: dayString.nullable().optional(),
    flow: z.enum(FLOW_INTENSITIES).nullable().optional(),
    notes: z.string().trim().max(500).nullable().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: 'Nothing to update.' });
export type CycleUpdateInput = z.infer<typeof cycleUpdateSchema>;

// ── daily log ───────────────────────────────────────────────────────────

export const dailyLogSchema = z.object({
  date: dayString,
  mood: z.enum(MOODS).nullable().optional(),
  energy: z.number().int().min(1).max(5).nullable().optional(),
  painLevel: z.number().int().min(0).max(10).nullable().optional(),
  symptoms: z.array(z.enum(SYMPTOMS)).max(SYMPTOMS.length).optional(),
  headache: z.boolean().optional(),
  bloating: z.boolean().optional(),
  acne: z.boolean().optional(),
  sleepHours: z.number().min(0).max(24).nullable().optional(),
  waterMl: z.number().int().min(0).max(10000).nullable().optional(),
  flow: z.enum(FLOW_INTENSITIES).nullable().optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
});
export type DailyLogInput = z.infer<typeof dailyLogSchema>;

// ── food & meals ────────────────────────────────────────────────────────

export const foodQuerySchema = z.object({
  q: z.string().trim().max(60).optional(),
  group: z.enum(FOOD_GROUPS).optional(),
  preference: z.enum(DIET_PREFERENCES).optional(),
  region: z.enum(REGIONS).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export const customFoodSchema = z.object({
  name: z.string().trim().min(1, 'Give the food a name.').max(60),
  foodGroup: z.enum(FOOD_GROUPS),
  region: z.enum(REGIONS).optional(),
  calories: z.number().min(0).max(2000),
  protein: z.number().min(0).max(200),
  carbs: z.number().min(0).max(200),
  fat: z.number().min(0).max(200),
  fibre: z.number().min(0).max(100),
  iron: z.number().min(0).max(200),
  calcium: z.number().min(0).max(2000),
  servingLabel: z.string().trim().min(1).max(30),
  servingGrams: z.number().min(1).max(2000),
  tags: z.array(z.string().trim().max(30)).max(12).optional(),
});
export type CustomFoodInput = z.infer<typeof customFoodSchema>;

export const mealCreateSchema = z.object({
  date: dayString,
  mealType: z.enum(MEAL_TYPES),
  foodItemId: z.string().min(1),
  servings: z.number().min(0.25).max(20),
});
export type MealCreateInput = z.infer<typeof mealCreateSchema>;

export const mealUpdateSchema = z.object({
  servings: z.number().min(0.25).max(20),
});
export type MealUpdateInput = z.infer<typeof mealUpdateSchema>;

// ── settings ────────────────────────────────────────────────────────────

export const settingsSchema = z.object({
  nickname: nickname.optional(),
  age: age.optional(),
  dietPreference: z.enum(DIET_PREFERENCES).optional(),
  region: z.enum(REGIONS).optional(),
  language: z.enum(LOCALES).optional(),
  weightKg: z.number().min(25).max(250).nullable().optional(),
  heightCm: heightCm.nullable().optional(),
  waterTargetMl: z.number().int().min(500).max(6000).optional(),
  proteinTargetGPerKg: z.number().min(0.5).max(2).optional(),
  extraIronFocus: z.boolean().optional(),
  usualCycleLength: z.number().int().min(15).max(90).optional(),
  usualPeriodLength: z.number().int().min(1).max(15).optional(),
  discreetMode: z.boolean().optional(),
  notificationsEnabled: z.boolean().optional(),
  analyticsOptIn: z.boolean().optional(),
});
export type SettingsInput = z.infer<typeof settingsSchema>;

export const appLockSchema = z.object({
  /** 4–8 digits; the app-lock is a convenience lock, not a security boundary. */
  pin: z.string().regex(/^\d{4,8}$/, 'Use 4 to 8 digits.'),
});
export type AppLockInput = z.infer<typeof appLockSchema>;

// ── query helpers ───────────────────────────────────────────────────────

export const dateRangeQuerySchema = z.object({
  from: dayString.optional(),
  to: dayString.optional(),
  month: z.string().regex(/^\d{4}-\d{2}$/).optional(),
});
export type DateRangeQuery = z.infer<typeof dateRangeQuerySchema>;
