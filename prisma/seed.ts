/**
 * Database seed (spec §1: "seed data", §2E: 150+ Indian foods).
 *
 * Run with:  npm run db:seed
 *
 * - The Indian food database is always seeded (idempotent `upsert` on the
 *   `(name, servingLabel)` unique key), so re-running is safe.
 * - A demo account is created in development so the dashboard has something to
 *   show. It is skipped in production unless `SEED_DEMO_USER=true` is set.
 */

import { PrismaClient, type MealType, type Mood, type Symptom } from '@prisma/client';
import { buildSeedFoods, FOOD_COUNT } from '../src/data/indian-foods';
import { hashPassword } from '../src/lib/auth/password';

const prisma = new PrismaClient();

const DEMO_EMAIL = 'demo@cyclesense.app';
const DEMO_PASSWORD = 'cyclesense-demo';

function day(offsetFromToday: number): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + offsetFromToday);
  return d;
}

async function seedFoods(): Promise<Map<string, string>> {
  const foods = buildSeedFoods();
  const idByName = new Map<string, string>();

  for (const food of foods) {
    const data = {
      foodGroup: food.foodGroup,
      region: food.region,
      isVegan: food.isVegan,
      tags: food.tags,
      calories: food.calories,
      protein: food.protein,
      carbs: food.carbs,
      fat: food.fat,
      fibre: food.fibre,
      iron: food.iron,
      calcium: food.calcium,
      servingGrams: food.servingGrams,
    };
    const row = await prisma.foodItem.upsert({
      where: { name_servingLabel: { name: food.name, servingLabel: food.servingLabel } },
      update: data,
      create: { name: food.name, servingLabel: food.servingLabel, source: food.source, ...data },
    });
    idByName.set(food.name, row.id);
  }

  console.log(`✓ Seeded ${foods.length} foods (dataset: ${FOOD_COUNT} rows).`);
  return idByName;
}

async function seedDemoUser(foodIds: Map<string, string>): Promise<void> {
  if (process.env.NODE_ENV === 'production' && process.env.SEED_DEMO_USER !== 'true') {
    console.log('• Demo user skipped (set SEED_DEMO_USER=true to include it).');
    return;
  }

  // Cascades wipe the previous demo data, so this is a clean, repeatable reset.
  await prisma.user.deleteMany({ where: { email: DEMO_EMAIL } });

  const user = await prisma.user.create({
    data: {
      email: DEMO_EMAIL,
      nickname: 'Demo',
      age: 26,
      passwordHash: await hashPassword(DEMO_PASSWORD),
      onboardingComplete: true,
      settings: {
        create: {
          dietPreference: 'VEGETARIAN',
          region: 'SOUTH',
          language: 'en',
          usesEstimatedCycleLengths: false,
          usualCycleLength: 29,
          usualPeriodLength: 5,
          weightKg: 56,
          waterTargetMl: 2500,
        },
      },
      consents: {
        create: {
          kind: 'health_data_processing',
          granted: true,
          policyVersion: '2026-11-1',
        },
      },
    },
  });

  // Four logged cycles, slightly irregular (27–31 days), so the prediction and
  // the confidence label have something real to work with.
  const cycleStarts = [-113, -85, -56, -27];
  const periodLengths = [5, 4, 5, 4];
  for (let i = 0; i < cycleStarts.length; i += 1) {
    const start = day(cycleStarts[i]);
    const end = day(cycleStarts[i] + periodLengths[i] - 1);
    await prisma.cycleEntry.create({
      data: {
        userId: user.id,
        startDate: start,
        endDate: end,
        flow: i % 2 === 0 ? 'MEDIUM' : 'HEAVY',
      },
    });
  }

  // Two weeks of daily logs with a believable symptom pattern.
  const moods: Mood[] = ['FLAT', 'OKAY', 'GOOD', 'GOOD', 'GREAT', 'OKAY', 'LOW'];
  for (let i = 13; i >= 0; i -= 1) {
    const symptoms: Symptom[] = [];
    if (i % 7 === 0) symptoms.push('CRAMPS');
    if (i % 5 === 0) symptoms.push('BLOATING');
    if (i % 4 === 0) symptoms.push('HEADACHE');
    await prisma.dailyLog.create({
      data: {
        userId: user.id,
        date: day(-i),
        mood: moods[i % moods.length],
        energy: 3 + ((i % 3) - 1),
        painLevel: i % 7 === 0 ? 5 : 0,
        symptoms,
        headache: i % 4 === 0,
        bloating: i % 5 === 0,
        sleepHours: 6.5 + (i % 3) * 0.5,
        waterMl: 1800 + (i % 5) * 200,
        flow: i < 4 ? 'LIGHT' : null,
      },
    });
  }

  // A week of simple meals so the diet score and trend chart render.
  const plan: { mealType: MealType; items: [string, number][] }[][] = [
    // index 0 = breakfast, 1 = lunch, 2 = snack, 3 = dinner
    [
      { mealType: 'BREAKFAST', items: [['Idli', 2], ['Sambar', 1]] },
      { mealType: 'LUNCH', items: [['White rice (cooked)', 2], ['Toor dal (cooked)', 1], ['Mixed veg sabzi', 1]] },
      { mealType: 'EVENING_SNACK', items: [['Banana', 1]] },
      { mealType: 'DINNER', items: [['Roti (whole wheat)', 2], ['Palak (spinach, cooked)', 1], ['Curd (full fat)', 1]] },
    ],
    [
      { mealType: 'BREAKFAST', items: [['Poha (flattened rice)', 1], ['Chai (with milk & sugar)', 1]] },
      { mealType: 'LUNCH', items: [['Roti (whole wheat)', 3], ['Rajma (cooked)', 1]] },
      { mealType: 'EVENING_SNACK', items: [['Samosa', 1], ['Green tea', 1]] },
      { mealType: 'DINNER', items: [['Millet khichdi', 1], ['Curd (full fat)', 1]] },
    ],
    [
      { mealType: 'BREAKFAST', items: [['Upma (rava)', 1]] },
      { mealType: 'LUNCH', items: [['Brown rice (cooked)', 2], ['Chole (cooked chickpeas)', 1], ['Cucumber', 1]] },
      { mealType: 'EVENING_SNACK', items: [['Almonds', 1]] },
      { mealType: 'DINNER', items: [['Plain dosa', 2], ['Sambar', 1]] },
    ],
  ];

  for (let d = 4; d >= 0; d -= 1) {
    const meals = plan[d % plan.length];
    for (const meal of meals) {
      for (const [name, servings] of meal.items) {
        const foodItemId = foodIds.get(name);
        if (!foodItemId) continue;
        await prisma.mealLog.create({
          data: { userId: user.id, date: day(-d), mealType: meal.mealType, foodItemId, servings },
        });
      }
    }
  }

  console.log(`✓ Demo account ready → ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
}

async function main(): Promise<void> {
  const foodIds = await seedFoods();
  await seedDemoUser(foodIds);
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
