import Link from 'next/link';
import { Banner, Card, SectionTitle } from '@/components/ui';
import { AppLockPanel } from '@/components/settings/AppLockPanel';
import { PrivacyActions } from '@/components/settings/PrivacyActions';
import { SettingsForm } from '@/components/settings/SettingsForm';
import { env, usingDevSessionSecret } from '@/lib/env';
import { requirePageSession } from '@/server/pages';

export const metadata = { title: 'Settings & privacy' };
export const dynamic = 'force-dynamic';

/**
 * Settings / privacy (spec §4). Also the home of the DPDP Act 2023 rights —
 * export and erasure — because a privacy promise the user cannot act on is not
 * a promise at all.
 */
export default async function SettingsPage() {
  const { settings } = await requirePageSession();

  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Settings &amp; privacy</h1>
        <p className="text-sm text-ink-500 dark:text-ink-400">
          Signed in as {settings.email}. Everything here is yours to change.
        </p>
      </header>

      {usingDevSessionSecret && !env.isProduction ? (
        <Banner tone="warning" title="Development build">
          No <code>SESSION_SECRET</code> is set, so the app is running on an insecure fallback.
          Set one before deploying — see the README.
        </Banner>
      ) : null}

      <SettingsForm
        analyticsAllowed={env.analyticsAllowedByBuild}
        values={{
          nickname: settings.nickname,
          dietPreference: settings.dietPreference,
          region: settings.region,
          weightKg: settings.weightKg,
          heightCm: settings.heightCm,
          usualCycleLength: settings.usualCycleLength,
          usualPeriodLength: settings.usualPeriodLength,
          usesEstimatedCycleLengths: settings.usesEstimatedCycleLengths,
          waterTargetMl: settings.waterTargetMl,
          proteinTargetGPerKg: settings.proteinTargetGPerKg,
          extraIronFocus: settings.extraIronFocus,
          discreetMode: settings.discreetMode,
          notificationsEnabled: settings.notificationsEnabled,
          analyticsOptIn: settings.analyticsOptIn,
        }}
      />

      <AppLockPanel enabled={settings.appLockEnabled} />

      <div>
        <SectionTitle>Your data</SectionTitle>
        <PrivacyActions />
      </div>

      <Card className="space-y-2 text-sm">
        <SectionTitle>Learn more</SectionTitle>
        <ul className="space-y-2">
          <li>
            <Link className="font-medium text-lavender-700 underline dark:text-lavender-200" href="/privacy">
              Privacy policy — what we store, why, and for how long
            </Link>
          </li>
          <li>
            <Link className="font-medium text-lavender-700 underline dark:text-lavender-200" href="/about">
              About CycleSense and the medical disclaimer
            </Link>
          </li>
        </ul>
      </Card>
    </div>
  );
}
