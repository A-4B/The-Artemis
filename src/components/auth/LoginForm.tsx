'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Banner, Button, TextField } from '@/components/ui';
import { ApiClientError, api } from '@/lib/client/api';

interface LoginResponse {
  user: { onboardingComplete: boolean };
}

export function LoginForm() {
  const router = useRouter();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const result = await api.post<LoginResponse>('/api/auth/login', {
        email: form.email.trim(),
        password: form.password,
      });
      router.push(result.user.onboardingComplete ? '/dashboard' : '/onboarding');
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
      <TextField
        label="Email"
        id="login-email"
        type="email"
        autoComplete="email"
        required
        value={form.email}
        onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}
      />
      <TextField
        label="Password"
        id="login-password"
        type="password"
        autoComplete="current-password"
        required
        value={form.password}
        onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))}
      />

      {error ? <Banner tone="warning">{error}</Banner> : null}
      {notice ? <Banner tone="info">{notice}</Banner> : null}

      <Button type="submit" size="lg" fullWidth disabled={busy}>
        {busy ? 'Signing in…' : 'Sign in'}
      </Button>

      <Button type="button" variant="secondary" fullWidth onClick={() => void google()}>
        Continue with Google
      </Button>

      <p className="text-center text-sm text-ink-500 dark:text-ink-400">
        New here?{' '}
        <Link href="/signup" className="font-medium text-lavender-700 underline dark:text-lavender-200">
          Create an account
        </Link>
      </p>
    </form>
  );
}
