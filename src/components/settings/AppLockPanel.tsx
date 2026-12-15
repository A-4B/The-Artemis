'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Banner, Button, Card, SectionTitle, TextField } from '@/components/ui';
import { ApiClientError, api } from '@/lib/client/api';

const PIN_PATTERN = /^\d{4,8}$/;

/**
 * Optional PIN app-lock (spec §3).
 *
 * This is a *convenience* lock for a shared phone, not a cryptographic
 * boundary — the copy says so, because pretending otherwise would be unkind to
 * someone relying on it. The PIN is hashed server-side (Argon2id) and the
 * unlock state lives in `sessionStorage`, so it resets when the tab closes.
 */
export function AppLockPanel({ enabled }: { enabled: boolean }) {
  const router = useRouter();
  const [pin, setPin] = useState('');
  const [mode, setMode] = useState<'idle' | 'busy'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  function reset(): void {
    setPin('');
    setError(null);
  }

  async function enable(): Promise<void> {
    setError(null);
    setSaved(null);
    if (!PIN_PATTERN.test(pin)) return setError('Use 4 to 8 digits.');
    setMode('busy');
    try {
      await api.post('/api/settings/app-lock', { pin });
      setSaved(enabled ? 'PIN updated.' : 'App lock turned on.');
      reset();
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setMode('idle');
    }
  }

  async function disable(): Promise<void> {
    setError(null);
    setSaved(null);
    setMode('busy');
    try {
      await api.delete('/api/settings/app-lock');
      setSaved('App lock turned off.');
      reset();
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setMode('idle');
    }
  }

  return (
    <Card className="space-y-4">
      <SectionTitle hint={enabled ? 'On' : 'Off'}>App lock</SectionTitle>
      <p className="text-sm leading-relaxed text-ink-500 dark:text-ink-400">
        Adds a 4–8 digit PIN before the app opens on this device. It is a speed bump for a shared
        phone — a kind of curtain, not a locked door. Your data is protected by your account
        password and encryption, not by this PIN alone.
      </p>

      <div className="flex flex-wrap items-end gap-3">
        <TextField
          label={enabled ? 'New PIN' : 'Choose a PIN'}
          id="set-pin"
          type="password"
          inputMode="numeric"
          autoComplete="off"
          maxLength={8}
          className="w-40"
          hint="4 to 8 digits"
          value={pin}
          onChange={(event) => {
            setPin(event.target.value.replace(/\D/g, '').slice(0, 8));
            setError(null);
            setSaved(null);
          }}
        />
        <Button onClick={() => void enable()} disabled={mode === 'busy' || pin.length < 4}>
          {enabled ? 'Update PIN' : 'Turn on app lock'}
        </Button>
        {enabled ? (
          <Button variant="ghost" onClick={() => void disable()} disabled={mode === 'busy'}>
            Turn off
          </Button>
        ) : null}
      </div>

      {error ? <Banner tone="warning">{error}</Banner> : null}
      {saved ? <Banner tone="success">{saved}</Banner> : null}
    </Card>
  );
}
