import type { BmiCategory } from '@/config/plan';
import type {
  DietPreferenceValue,
  FlowIntensityValue,
  FoodGroupValue,
  MealTypeValue,
  MoodValue,
  RegionValue,
  SymptomValue,
} from './validation';

/**
 * Plain-language labels for every enum the API accepts. Keeping them in one
 * place means a picker, a chart legend and a PDF export always agree.
 */

export const FLOW_LABELS: Record<FlowIntensityValue, string> = {
  SPOTTING: 'Spotting',
  LIGHT: 'Light',
  MEDIUM: 'Medium',
  HEAVY: 'Heavy',
};

export const MOOD_LABELS: Record<MoodValue, string> = {
  LOW: 'Low',
  FLAT: 'Flat',
  OKAY: 'Okay',
  GOOD: 'Good',
  GREAT: 'Great',
};

export const SYMPTOM_LABELS: Record<SymptomValue, string> = {
  CRAMPS: 'Cramps',
  HEADACHE: 'Headache',
  BLOATING: 'Bloating',
  ACNE: 'Skin breakouts',
  BACK_PAIN: 'Back pain',
  TENDER_BREASTS: 'Tender breasts',
  NAUSEA: 'Nausea',
  FATIGUE: 'Tiredness',
  FOOD_CRAVINGS: 'Food cravings',
  INSOMNIA: 'Trouble sleeping',
  ANXIETY: 'Anxious',
  MOOD_SWINGS: 'Mood swings',
};

export const MEAL_TYPE_LABELS: Record<MealTypeValue, string> = {
  BREAKFAST: 'Breakfast',
  MORNING_SNACK: 'Morning snack',
  LUNCH: 'Lunch',
  EVENING_SNACK: 'Evening snack',
  DINNER: 'Dinner',
  OTHER: 'Other',
};

export const FOOD_GROUP_LABELS: Record<FoodGroupValue, string> = {
  CEREALS_MILLETS: 'Cereals & millets',
  PULSES_LEGUMES: 'Pulses & legumes',
  VEGETABLES: 'Vegetables',
  LEAFY_GREENS: 'Leafy greens',
  FRUITS: 'Fruits',
  DAIRY_CURD: 'Dairy & curd',
  NUTS_SEEDS: 'Nuts & seeds',
  EGGS_MEAT_FISH: 'Eggs, meat & fish',
  FATS_OILS: 'Fats & oils',
  SUGARY_PROCESSED: 'Sugary & packaged',
  BEVERAGES: 'Beverages',
  CONDIMENTS: 'Condiments',
};

export const DIET_PREFERENCE_LABELS: Record<DietPreferenceValue, string> = {
  VEGETARIAN: 'Vegetarian',
  EGGETARIAN: 'Eggetarian',
  NON_VEGETARIAN: 'Non-vegetarian',
  VEGAN: 'Vegan',
};

export const REGION_LABELS: Record<RegionValue, string> = {
  NORTH: 'North India',
  SOUTH: 'South India',
  EAST: 'East India',
  WEST: 'West India',
  NORTHEAST: 'North-east India',
  ALL: 'No preference',
};

/** Deliberately gentle wording — a BMI band is context, not a verdict. */
export const BMI_CATEGORY_LABELS: Record<BmiCategory, string> = {
  underweight: 'Below the healthy range',
  normal: 'Within the healthy range',
  overweight: 'Above the healthy range',
  obese: 'Well above the healthy range',
};
