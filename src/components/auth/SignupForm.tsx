'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Banner, Button, Checkbox, TextField } from '@/components/ui';
import { ApiClientError, api } from '@/lib/client/api';
import { APP } from '@/config/app';

export function SignupForm() {
  const router = useRouter();
  const [form, setForm] = useState({ nickname: '', age: '', email: '', password: '' });
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function update(field: keyof typeof form, value: string): void {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await api.post('/api/auth/signup', {
        nickname: form.nickname.trim(),
        age: Number(form.age),
        email: form.email.trim(),
        password: form.password,
        consent,
      });
      router.push('/onboarding');
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function google(): Promise<void> {
    setNotice(null);
    try {
      await api.get('/api/auth/google');
    } catch (err) {
      setNotice(err instanceof ApiClientError ? err.message : 'Google sign-in is unavailable.');
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-4" noValidate>
      <div className="space-y-3">
        <TextField
          label="Name or nickname"
          id="signup-nickname"
          autoComplete="nickname"
          required
          maxLength={40}
          value={form.nickname}
          onChange={(event) => update('nickname', event.target.value)}
        />
        <TextField
          label="Age"
          id="signup-age"
          type="number"
          inputMode="numeric"
          min={APP.minAge}
          max={120}
          required
          hint={`You need to be at least ${APP.minAge} to use CycleSense.`}
          value={form.age}
          onChange={(event) => update('age', event.target.value)}
        />
        <TextField
          label="Email"
          id="signup-email"
          type="email"
          autoComplete="email"
          required
          value={form.email}
          onChange={(event) => update('email', event.target.value)}
        />
        <TextField
          label="Password"
          id="signup-password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          hint="At least 8 characters."
          value={form.password}
          onChange={(event) => update('password', event.target.value)}
        />
      </div>

      <Checkbox
        id="signup-consent"
        checked={consent}
        onChange={(event) => setConsent(event.target.checked)}
        label={
          <>
            I understand how my data is stored and agree to the{' '}
            <Link href="/privacy" className="underline">
              privacy notice
            </Link>
            .
          </>
        }
      />

      {error ? <Banner tone="warning">{error}</Banner> : null}
      {notice ? <Banner tone="info">{notice}</Banner> : null}

      <Button type="submit" size="lg" fullWidth disabled={busy || !consent}>
        {busy ? 'Creating your account…' : 'Create account'}
      </Button>

      <Button type="button" variant="secondary" fullWidth onClick={() => void google()}>
        Continue with Google
      </Button>

      <p className="text-center text-sm text-ink-500 dark:text-ink-400">
        Already have an account?{' '}
        <Link href="/login" className="font-medium text-lavender-700 underline dark:text-lavender-200">
          Sign in
        </Link>
      </p>
    </form>
  );
}
