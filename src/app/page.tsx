import Link from 'next/link';
import { Banner, Button, Card } from '@/components/ui';
import { ALERT_DISCLAIMER, APP } from '@/config/app';
import { optionalPageSession } from '@/server/pages';

export const metadata = { title: 'Gentle cycle tracking and a kind diet score' };

const FEATURES = [
  {
    title: 'Know where you are in your cycle',
    body: 'Clear, plain-language explanations of each phase, with predictions built from your own logs — not a fixed 28-day assumption.',
  },
  {
    title: 'A diet score that shows its working',
    body: 'A transparent score out of 10 for everyday Indian food, with kind, specific suggestions and no shaming or calorie targets.',
  },
  {
    title: 'Private by design',
    body: 'Your data stays yours. No ads, no tracking scripts, an optional PIN lock, and export or delete whenever you want.',
  },
];

export default async function LandingPage() {
  const session = await optionalPageSession();
  const primaryHref = session
    ? session.settings.onboardingComplete
      ? '/dashboard'
      : '/onboarding'
    : '/signup';
  const primaryLabel = session ? 'Continue to your dashboard' : 'Get started';

  return (
    <div className="space-y-8">
      <section className="animate-fade-in space-y-4 pt-2">
        <p className="inline-flex rounded-full bg-lavender-100 px-3 py-1 text-xs font-medium text-lavender-800 dark:bg-lavender-900 dark:text-lavender-100">
          A wellness companion, not a medical device
        </p>
        <h1 className="text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
          Understand your cycle. Eat a little better. Feel supported.
        </h1>
        <p className="text-base leading-relaxed text-ink-500 dark:text-ink-400">
          {APP.tagline} CycleSense is a private, gentle space to track your period, notice patterns,
          and get a kind, transparent diet score built around everyday Indian food.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link href={primaryHref} className="sm:w-auto">
            <Button size="lg" fullWidth>
              {primaryLabel}
            </Button>
          </Link>
          {session ? null : (
            <Link href="/login" className="sm:w-auto">
              <Button size="lg" variant="secondary" fullWidth>
                I already have an account
              </Button>
            </Link>
          )}
        </div>
      </section>

      <section className="grid gap-3" aria-label="What CycleSense does">
        {FEATURES.map((feature) => (
          <Card key={feature.title}>
            <h2 className="font-semibold">{feature.title}</h2>
            <p className="mt-1 text-sm leading-relaxed text-ink-500 dark:text-ink-400">{feature.body}</p>
          </Card>
        ))}
      </section>

      <Banner tone="info" title="Before you start">
        {ALERT_DISCLAIMER} It does not provide contraception advice and it cannot diagnose any
        condition. For anything that worries you, please talk to a doctor.
      </Banner>

      <section className="flex flex-wrap gap-4 text-sm">
        <Link className="font-medium text-lavender-700 underline dark:text-lavender-200" href="/about">
          About CycleSense
        </Link>
        <Link className="font-medium text-lavender-700 underline dark:text-lavender-200" href="/privacy">
          Privacy and your data
        </Link>
      </section>
    </div>
  );
}
