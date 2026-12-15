import type { DietPreference, Region, Settings } from '@prisma/client';
import { APP, DEFAULT_LOCALE, DEFAULTS, type Locale } from '@/config/app';
import { hashPassword, verifyPassword } from '@/lib/auth/password';
import { prisma } from '@/lib/db';
import type { SettingsInput } from '@/lib/validation';

export interface SettingsDto {
  nickname: string;
  email: string;
  age: number;
  onboardingComplete: boolean;
  dietPreference: DietPreference;
  region: Region;
  language: Locale;
  usesEstimatedCycleLengths: boolean;
  usualCycleLength: number;
  usualPeriodLength: number;
  weightKg: number | null;
  heightCm: number | null;
  waterTargetMl: number;
  proteinTargetGPerKg: number;
  extraIronFocus: boolean;
  discreetMode: boolean;
  appLockEnabled: boolean;
  notificationsEnabled: boolean;
  analyticsOptIn: boolean;
}

/** Fetch the settings row, creating it with sensible defaults on first use. */
export async function ensureSettings(userId: string): Promise<Settings> {
  const existing = await prisma.settings.findUnique({ where: { userId } });
  if (existing) return existing;
  return prisma.settings.create({
    data: {
      userId,
      waterTargetMl: DEFAULTS.waterTargetMl,
      proteinTargetGPerKg: DEFAULTS.proteinTargetGPerKg,
      usualCycleLength: DEFAULTS.estimatedCycleLength,
      usualPeriodLength: DEFAULTS.estimatedPeriodLength,
      language: DEFAULT_LOCALE,
    },
  });
}

export async function getSettingsDto(userId: string): Promise<SettingsDto> {
  const [user, settings] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId } }),
    ensureSettings(userId),
  ]);
  return toDto(user.nickname, user.email, user.age, user.onboardingComplete, settings);
}

function toDto(
  nickname: string,
  email: string,
  age: number,
  onboardingComplete: boolean,
  settings: Settings,
): SettingsDto {
  return {
    nickname,
    email,
    age,
    onboardingComplete,
    dietPreference: settings.dietPreference,
    region: settings.region,
    language: settings.language as Locale,
    usesEstimatedCycleLengths: settings.usesEstimatedCycleLengths,
    usualCycleLength: settings.usualCycleLength,
    usualPeriodLength: settings.usualPeriodLength,
    weightKg: settings.weightKg,
    heightCm: (settings as Settings & { heightCm: number | null }).heightCm,
    waterTargetMl: settings.waterTargetMl,
    proteinTargetGPerKg: settings.proteinTargetGPerKg,
    extraIronFocus: settings.extraIronFocus,
    discreetMode: settings.discreetMode,
    appLockEnabled: settings.appLockEnabled,
    notificationsEnabled: settings.notificationsEnabled,
    analyticsOptIn: settings.analyticsOptIn,
  };
}

export async function updateSettings(userId: string, input: SettingsInput): Promise<SettingsDto> {
  await ensureSettings(userId);

  // Profile fields live on the User row, not Settings.
  if (input.nickname !== undefined || input.age !== undefined) {
    await prisma.user.update({
      where: { id: userId },
      data: { nickname: input.nickname, age: input.age },
    });
  }

  const settings = await prisma.settings.update({
    where: { userId },
    data: {
      dietPreference: input.dietPreference,
      region: input.region,
      language: input.language,
      weightKg: input.weightKg === undefined ? undefined : input.weightKg,
      ...(input.heightCm !== undefined ? { heightCm: input.heightCm } : {}),
      waterTargetMl: input.waterTargetMl,
      proteinTargetGPerKg: input.proteinTargetGPerKg,
      extraIronFocus: input.extraIronFocus,
      usualCycleLength: input.usualCycleLength,
      usualPeriodLength: input.usualPeriodLength,
      discreetMode: input.discreetMode,
      notificationsEnabled: input.notificationsEnabled,
      analyticsOptIn: input.analyticsOptIn,
    },
  });

  // Analytics consent is also recorded as an append-only consent row, so the
  // history of what the user agreed to (and when) survives a later toggle.
  if (input.analyticsOptIn !== undefined) {
    await prisma.consentRecord.create({
      data: {
        userId,
        kind: 'analytics',
        granted: input.analyticsOptIn,
        policyVersion: APP.policyVersion,
      },
    });
  }

  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  return toDto(user.nickname, user.email, user.age, user.onboardingComplete, settings);
}

// ── app lock (spec §3) ─────────────────────────────────────────────────────

/**
 * The PIN is a *convenience* lock for a shared phone — it is hashed with
 * Argon2id like a password, but it is not a cryptographic boundary and the docs
 * say so plainly.
 */
export async function setAppLock(userId: string, pin: string | null): Promise<void> {
  await ensureSettings(userId);
  await prisma.settings.update({
    where: { userId },
    data: {
      appLockEnabled: pin !== null,
      appLockPinHash: pin ? await hashPassword(pin) : null,
    },
  });
}

export async function verifyAppLock(userId: string, pin: string): Promise<boolean> {
  const settings = await prisma.settings.findUnique({ where: { userId } });
  if (!settings?.appLockPinHash) return false;
  return verifyPassword(settings.appLockPinHash, pin);
}
