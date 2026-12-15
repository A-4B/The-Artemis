import { APP, ALERT_DISCLAIMER, SCORE_DISCLAIMER } from '@/config/app';
import { prisma } from '@/lib/db';
import { exportCycleRows } from './cycle';
import { exportDailyLogRows } from './logs';
import { exportMealRows } from './diet';
import { dbDateToDayKey } from './shared';

/**
 * DPDP Act 2023 data rights (spec §3): "Download my data" and "Delete my account
 * and all data".
 *
 * The export is deliberately complete and *plain*: every row the app holds about
 * the user, decrypted where it was stored as ciphertext, with no derived scores
 * tucked away. A person should be able to read the whole file and understand it.
 */

export interface AccountExport {
  exportedAt: string;
  app: { name: string; policyVersion: string };
  notices: string[];
  profile: {
    email: string;
    nickname: string;
    age: number;
    onboardingComplete: boolean;
    createdAt: string;
  };
  settings: Record<string, unknown> | null;
  cycleEntries: Awaited<ReturnType<typeof exportCycleRows>>;
  dailyLogs: Awaited<ReturnType<typeof exportDailyLogRows>>;
  meals: Awaited<ReturnType<typeof exportMealRows>>;
  dietScores: { date: string; total: number; rolling7: number | null }[];
  consents: { kind: string; granted: boolean; policyVersion: string; at: string }[];
}

export async function exportAccountData(userId: string): Promise<AccountExport> {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });

  const [settings, cycleEntries, dailyLogs, meals, scores, consents] = await Promise.all([
    prisma.settings.findUnique({ where: { userId } }),
    exportCycleRows(userId),
    exportDailyLogRows(userId),
    exportMealRows(userId),
    prisma.dietScore.findMany({
      where: { userId },
      orderBy: { date: 'asc' },
      select: { date: true, total: true, rolling7: true },
    }),
    prisma.consentRecord.findMany({ where: { userId }, orderBy: { at: 'asc' } }),
  ]);

  return {
    exportedAt: new Date().toISOString(),
    app: { name: APP.name, policyVersion: APP.policyVersion },
    notices: [ALERT_DISCLAIMER, SCORE_DISCLAIMER],
    profile: {
      email: user.email,
      nickname: user.nickname,
      age: user.age,
      onboardingComplete: user.onboardingComplete,
      createdAt: user.createdAt.toISOString(),
    },
    // The PIN hash is intentionally excluded — it is a secret, not user data.
    settings: settings
      ? {
          dietPreference: settings.dietPreference,
          region: settings.region,
          language: settings.language,
          usualCycleLength: settings.usualCycleLength,
          usualPeriodLength: settings.usualPeriodLength,
          usesEstimatedCycleLengths: settings.usesEstimatedCycleLengths,
          weightKg: settings.weightKg,
          heightCm: (settings as Record<string, unknown>).heightCm,
          waterTargetMl: settings.waterTargetMl,
          proteinTargetGPerKg: settings.proteinTargetGPerKg,
          extraIronFocus: settings.extraIronFocus,
          discreetMode: settings.discreetMode,
          notificationsEnabled: settings.notificationsEnabled,
          analyticsOptIn: settings.analyticsOptIn,
        }
      : null,
    cycleEntries,
    dailyLogs,
    meals,
    dietScores: scores.map((row) => ({
      date: dbDateToDayKey(row.date),
      total: row.total,
      rolling7: row.rolling7,
    })),
    consents: consents.map((row) => ({
      kind: row.kind,
      granted: row.granted,
      policyVersion: row.policyVersion,
      at: row.at.toISOString(),
    })),
  };
}

/** RFC-4180 quoting: wrap when the value contains a comma, quote or newline. */
function csvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  const text = String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function csvSection(title: string, rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return `${title}\n(no records)\n`;
  const headers = Object.keys(rows[0]);
  const lines = [
    headers.join(','),
    ...rows.map((row) => headers.map((header) => csvCell(row[header])).join(',')),
  ];
  return `${title}\n${lines.join('\n')}\n`;
}

/**
 * A single CSV file with one section per table. Spreadsheets read this well, and
 * keeping it to one download avoids "where did that other file go?" confusion.
 */
export async function exportAccountCsv(userId: string): Promise<string> {
  const data = await exportAccountData(userId);

  const parts = [
    `# ${APP.name} data export (policy ${APP.policyVersion})`,
    `# Export generated ${data.exportedAt}. Values are approximate where noted.`,
    '',
    csvSection(
      '# PROFILE',
      [data.profile].map((p) => ({
        email: p.email,
        nickname: p.nickname,
        age: p.age,
        onboardingComplete: p.onboardingComplete,
        createdAt: p.createdAt,
      })),
    ),
    csvSection(
      '# CYCLE ENTRIES',
      data.cycleEntries.map((row) => ({
        startDate: row.startDate,
        endDate: row.endDate,
        flow: row.flow,
        notes: row.notes,
      })),
    ),
    csvSection(
      '# DAILY LOGS',
      data.dailyLogs.map((row) => ({
        date: row.date,
        mood: row.mood,
        energy: row.energy,
        painLevel: row.painLevel,
        symptoms: row.symptoms.join('|'),
        sleepHours: row.sleepHours,
        waterMl: row.waterMl,
        flow: row.flow,
        notes: row.notes,
      })),
    ),
    csvSection(
      '# MEALS (approximate kcal)',
      data.meals.map((row) => ({
        date: row.date,
        mealType: row.mealType,
        food: row.food,
        servingLabel: row.servingLabel,
        servings: row.servings,
        approxCalories: row.approxCalories,
      })),
    ),
    csvSection(
      '# DIET SCORES',
      data.dietScores.map((row) => ({
        date: row.date,
        total: row.total,
        rolling7: row.rolling7,
      })),
    ),
    csvSection(
      '# CONSENT RECORDS',
      data.consents.map((row) => ({
        kind: row.kind,
        granted: row.granted,
        policyVersion: row.policyVersion,
        at: row.at,
      })),
    ),
  ];

  return parts.join('\n');
}

/**
 * Hard delete. Every child table cascades from `User` (see schema.prisma), so a
 * single delete removes the account, its logs, sessions and consent records.
 */
export async function deleteAccount(userId: string): Promise<void> {
  await prisma.user.delete({ where: { id: userId } });
}
