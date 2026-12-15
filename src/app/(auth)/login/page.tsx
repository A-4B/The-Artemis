import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/auth/LoginForm';
import { Card } from '@/components/ui';
import { optionalPageSession } from '@/server/pages';

export const metadata = { title: 'Sign in' };

export default async function LoginPage() {
  const session = await optionalPageSession();
  if (session) redirect(session.settings.onboardingComplete ? '/dashboard' : '/onboarding');

  return (
    <div className="mx-auto max-w-md space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
        <p className="text-sm text-ink-500 dark:text-ink-400">
          Sign in to see your phases, logs and diet score.
        </p>
      </header>
      <Card>
        <LoginForm />
      </Card>
    </div>
  );
}
