import { redirect } from 'next/navigation';
import { SignupForm } from '@/components/auth/SignupForm';
import { Card } from '@/components/ui';
import { optionalPageSession } from '@/server/pages';

export const metadata = { title: 'Create your account' };

export default async function SignupPage() {
  const session = await optionalPageSession();
  if (session) redirect(session.settings.onboardingComplete ? '/dashboard' : '/onboarding');

  return (
    <div className="mx-auto max-w-md space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Create your account</h1>
        <p className="text-sm text-ink-500 dark:text-ink-400">
          It takes a minute, and you can delete everything later in one tap.
        </p>
      </header>
      <Card>
        <SignupForm />
      </Card>
    </div>
  );
}
