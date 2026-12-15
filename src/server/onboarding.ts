import { APP } from '@/config/app';
import { prisma } from '@/lib/db';
import type { OnboardingInput } from '@/lib/validation';
import { dayKeyToDbDate } from './shared';

/**
 * Finish onboarding (spec §2A): store the profile, seed the cycle defaults and
 * record the very first period so the app has something to work with.
 *
 * When the user answers "I don't know" their lengths stay *marked estimated*
 * (`usesEstimatedCycleLengths: true`) until three of their own cycles are logged.
 */
export async function completeOnboarding(userId: string, input: OnboardingInput): Promise<void> {
  const estimated = input.cycleLength === null || input.periodLength === null;

  await prisma.user.update({
    where: { id: userId },
    data: { nickname: input.nickname, age: input.age, onboardingComplete: true },
  });

  await prisma.settings.upsert({
    where: { userId },
    update: {
      dietPreference: input.dietPreference ?? undefined,
      region: input.region ?? undefined,
      language: input.language ?? undefined,
      weightKg: input.weightKg ?? undefined,
      ...(input.heightCm !== undefined ? { heightCm: input.heightCm } : {}),
      usualCycleLength: input.cycleLength ?? 28,
      usualPeriodLength: input.periodLength ?? 5,
      usesEstimatedCycleLengths: estimated,
    },
    create: {
      userId,
      dietPreference: input.dietPreference ?? 'VEGETARIAN',
      region: input.region ?? 'NORTH',
      language: input.language ?? 'en',
      weightKg: input.weightKg ?? null,
      ...(input.heightCm !== undefined ? { heightCm: input.heightCm } : {}),
      usualCycleLength: input.cycleLength ?? 28,
      usualPeriodLength: input.periodLength ?? 5,
      usesEstimatedCycleLengths: estimated,
    },
  });

  // The first logged period. If the user knows their period length, store the
  // end date too so the bleeding phase is accurate straight away.
  const startDate = dayKeyToDbDate(input.lastPeriodStart);
  const endDate =
    input.periodLength !== null
      ? dayKeyToDbDate(addDays(input.lastPeriodStart, input.periodLength - 1))
      : null;

  await prisma.cycleEntry.upsert({
    where: { userId_startDate: { userId, startDate } },
    update: { endDate },
    create: { userId, startDate, endDate },
  });

  await prisma.consentRecord.create({
    data: {
      userId,
      kind: 'health_data_processing',
      granted: true,
      policyVersion: APP.policyVersion,
    },
  });
}

function addDays(key: string, days: number): string {
  const date = new Date(`${key}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
