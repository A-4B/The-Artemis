'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Locale } from '@/config/app';
import { api } from '@/lib/client/api';
import { createTranslator, type TranslationKey, type TranslationVars } from '@/lib/i18n';
import { Button, TextField } from './ui';

const THEME_KEY = 'cs-theme';
const LOCALE_KEY = 'cs-locale';
const UNLOCK_KEY = 'cs-unlocked';

/* ─────────────────────────────────────────────── Theme (light/dark) ───── */

export type ThemeMode = 'light' | 'dark' | 'system';

interface ThemeContextValue {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function applyTheme(mode: ThemeMode): void {
  const prefersDark =
    typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const dark = mode === 'dark' || (mode === 'system' && prefersDark);
  document.documentElement.classList.toggle('dark', dark);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>('system');

  useEffect(() => {
    const stored = window.localStorage.getItem(THEME_KEY) as ThemeMode | null;
    if (stored === 'light' || stored === 'dark' || stored === 'system') setModeState(stored);
  }, []);

  useEffect(() => {
    applyTheme(mode);
    if (mode === 'system') window.localStorage.removeItem(THEME_KEY);
    else window.localStorage.setItem(THEME_KEY, mode);
  }, [mode]);

  const value = useMemo<ThemeContextValue>(() => ({ mode, setMode: setModeState }), [mode]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext) ?? { mode: 'system', setMode: () => undefined };
}

/* ─────────────────────────────────────────────────────── i18n locale ───── */

interface LocaleContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: TranslationKey, vars?: TranslationVars) => string;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({
  children,
  initialLocale = 'en',
  persist = false,
}: {
  children: ReactNode;
  initialLocale?: Locale;
  /** When signed in, the chosen language is also saved to the user's settings. */
  persist?: boolean;
}) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  useEffect(() => {
    const stored = window.localStorage.getItem(LOCALE_KEY);
    if (stored === 'en' || stored === 'hi' || stored === 'bn') setLocaleState(stored);
  }, []);

  const setLocale = useCallback(
    (next: Locale) => {
      setLocaleState(next);
      window.localStorage.setItem(LOCALE_KEY, next);
      document.documentElement.lang = next;
      if (persist) void api.patch('/api/settings', { language: next }).catch(() => undefined);
    },
    [persist],
  );

  const value = useMemo<LocaleContextValue>(
    () => ({ locale, setLocale, t: createTranslator(locale) }),
    [locale, setLocale],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useT(): (key: TranslationKey, vars?: TranslationVars) => string {
  return useContext(LocaleContext)?.t ?? createTranslator('en');
}

export function useLocale(): LocaleContextValue {
  return useContext(LocaleContext) ?? { locale: 'en', setLocale: () => undefined, t: createTranslator('en') };
}

/* ──────────────────────────────────────────────────────── App lock PIN ───── */

function PinScreen({ onSubmit }: { onSubmit: (pin: string) => Promise<boolean> }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(): Promise<void> {
    setBusy(true);
    setError(null);
    const ok = await onSubmit(pin);
    if (!ok) {
      setError('That PIN did not match. Try again.');
      setPin('');
    }
    setBusy(false);
  }

  return (
    <main className="flex min-h-dvh items-center justify-center p-6">
      <form
        className="w-full max-w-sm space-y-4 rounded-card bg-white p-6 text-center shadow-soft dark:bg-ink-900"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <h1 className="text-lg font-semibold">Enter your PIN</h1>
        <p className="text-sm text-ink-500 dark:text-ink-400">
          This app is locked on this device. Your data has not been changed.
        </p>
        <TextField
          label="PIN"
          id="app-lock-pin"
          type="password"
          inputMode="numeric"
          autoComplete="off"
          value={pin}
          onChange={(event) => setPin(event.target.value.replace(/\D/g, '').slice(0, 8))}
          autoFocus
          className="text-left"
        />
        {error ? (
          <p role="alert" className="text-sm text-peach-700 dark:text-peach-300">
            {error}
          </p>
        ) : null}
        <Button type="submit" fullWidth disabled={busy || pin.length < 4}>
          {busy ? 'Checking…' : 'Unlock'}
        </Button>
      </form>
    </main>
  );
}

/**
 * Optional PIN app-lock (spec §3). It is a *convenience* lock for a shared phone
 * — a speed bump, not a cryptographic boundary. The PIN is verified server-side
 * against an Argon2id hash; the unlock state lives in `sessionStorage` so it
 * resets when the tab is closed.
 */
export function AppLockGate({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    if (!enabled) {
      setLocked(false);
      return;
    }
    setLocked(window.sessionStorage.getItem(UNLOCK_KEY) !== '1');
  }, [enabled]);

  const onSubmit = useCallback(async (pin: string) => {
    try {
      const result = await api.put<{ valid: boolean }>('/api/settings/app-lock', { pin });
      if (result.valid) {
        window.sessionStorage.setItem(UNLOCK_KEY, '1');
        setLocked(false);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, []);

  if (!locked) return <>{children}</>;
  return <PinScreen onSubmit={onSubmit} />;
}

/* ────────────────────────────────────────────────── Service worker ───── */

/**
 * Registers the PWA service worker (spec §1: installable, works offline for
 * logging). Registration is skipped in development so hot reload is never
 * fighting a cached response.
 */
export function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return;
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    const timer = window.setTimeout(() => {
      void navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }, 1200);
    return () => window.clearTimeout(timer);
  }, []);
  return null;
}
