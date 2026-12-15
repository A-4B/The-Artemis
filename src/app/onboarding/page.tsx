import { redirect } from 'next/navigation';
import { OnboardingWizard } from '@/components/onboarding/OnboardingWizard';
import { dayKey } from '@/lib/date';
import { requirePageSession } from '@/server/pages';

export const metadata = { title: 'Set up your account' };

export default async function OnboardingPage() {
  const session = await requirePageSession();
  if (session.settings.onboardingComplete) redirect('/dashboard');

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Let’s set things up</h1>
        <p className="text-sm text-ink-500 dark:text-ink-400">
          Four short steps. Nothing here is permanent — you can change all of it later.
        </p>
      </header>
      <OnboardingWizard
        todayKey={dayKey(new Date())}
        defaults={{ nickname: session.settings.nickname, age: String(session.settings.age) }}
      />
    </div>
  );
}
