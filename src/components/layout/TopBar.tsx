'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useLocale, useT, useTheme } from '@/components/providers';
import { cn } from '@/components/ui';
import { api } from '@/lib/client/api';
import { LOCALES, LOCALE_LABELS } from '@/lib/i18n';

const THEME_CYCLE = ['system', 'light', 'dark'] as const;
const THEME_GLYPH: Record<(typeof THEME_CYCLE)[number], string> = {
  system: '◐',
  light: '☀',
  dark: '☾',
};

function ThemeToggle() {
  const { mode, setMode } = useTheme();
  const nextMode = THEME_CYCLE[(THEME_CYCLE.indexOf(mode) + 1) % THEME_CYCLE.length];
  return (
    <button
      type="button"
      onClick={() => setMode(nextMode)}
      aria-label={`Theme: ${mode}. Switch to ${nextMode}.`}
      title={`Theme: ${mode}`}
      className="flex h-9 w-9 items-center justify-center rounded-full border border-lavender-200 text-base text-ink-700 hover:bg-lavender-50 dark:border-ink-700 dark:text-ink-50 dark:hover:bg-ink-700"
    >
      <span aria-hidden>{THEME_GLYPH[mode]}</span>
    </button>
  );
}

function LocaleSwitch() {
  const { locale, setLocale } = useLocale();
  return (
    <label className="sr-only">
      Language
      <select
        value={locale}
        onChange={(event) => setLocale(event.target.value as (typeof LOCALES)[number])}
        className="h-9 rounded-full border border-lavender-200 bg-white px-2 text-sm dark:border-ink-700 dark:bg-ink-900"
      >
        {LOCALES.map((code) => (
          <option key={code} value={code}>
            {LOCALE_LABELS[code]}
          </option>
        ))}
      </select>
    </label>
  );
}

export function TopBar({ title, signedIn }: { title: string; signedIn: boolean }) {
  const t = useT();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function signOut(): Promise<void> {
    setSigningOut(true);
    try {
      await api.post('/api/auth/logout');
      router.replace('/');
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-lavender-100 bg-white/90 backdrop-blur print:hidden dark:border-ink-700 dark:bg-ink-900/90">
      <div className="mx-auto flex max-w-2xl items-center justify-between gap-2 px-4 py-2.5">
        <Link href={signedIn ? '/dashboard' : '/'} className="truncate font-semibold tracking-tight">
          {title}
        </Link>
        <div className="flex items-center gap-2">
          <div className="hidden sm:block">
            <LocaleSwitch />
          </div>
          <ThemeToggle />
          {signedIn ? (
            <>
              <Link
                href="/settings"
                className={cn(
                  'flex h-9 items-center rounded-full border border-lavender-200 px-3 text-sm font-medium',
                  'text-ink-700 hover:bg-lavender-50 dark:border-ink-700 dark:text-ink-50 dark:hover:bg-ink-700',
                )}
              >
                {t('nav.settings')}
              </Link>
              <button
                type="button"
                onClick={() => void signOut()}
                disabled={signingOut}
                className="h-9 rounded-full px-3 text-sm font-medium text-ink-500 hover:bg-lavender-50 disabled:opacity-60 dark:text-ink-400 dark:hover:bg-ink-700"
              >
                {signingOut ? '…' : t('nav.signOut')}
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="flex h-9 items-center rounded-full bg-lavender-600 px-3.5 text-sm font-medium text-white hover:bg-lavender-700"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
      {/* On very small screens the language picker still needs to be reachable. */}
      <div className="px-4 pb-2 sm:hidden">
        <LocaleSwitch />
      </div>
    </header>
  );
}
