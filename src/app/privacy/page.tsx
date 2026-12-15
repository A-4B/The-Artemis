import Link from 'next/link';
import { Banner, Card, SectionTitle } from '@/components/ui';
import { ALERT_DISCLAIMER, APP, SCORE_DISCLAIMER } from '@/config/app';
import { INSIGHT_NOTE } from '@/config/health';

export const metadata = { title: 'Privacy and your data' };

const COLLECT = [
  {
    title: 'Your account',
    body: 'Email address, a hashed password (Argon2id — we never see or store it in plain text), the name or nickname you chose, your age, and when you signed up.',
  },
  {
    title: 'Your cycle records',
    body: 'Period start and end dates, flow, and any note you write. Notes are encrypted before they are stored.',
  },
  {
    title: 'Your daily logs',
    body: 'Mood, energy, pain level, symptoms, sleep hours and water intake, plus any note you write. Notes are encrypted before they are stored.',
  },
  {
    title: 'Your meals and scores',
    body: 'The foods you log, the serving size, the day, and the diet score computed for each day. Any custom food you add belongs to you.',
  },
  {
    title: 'Your preferences',
    body: 'Diet preference, regional cuisine, language, your cycle lengths, your optional body weight, hydration and protein targets, and notification, discreet-mode and analytics choices.',
  },
  {
    title: 'Your consent history',
    body: 'An append-only record of what you agreed to and when, so the history survives a later change of mind.',
  },
];

export default function PrivacyPage() {
  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Privacy and your data</h1>
        <p className="text-sm leading-relaxed text-ink-500 dark:text-ink-400">
          Written in plain language, on purpose. Policy version {APP.policyVersion}.
        </p>
      </header>

      <Banner tone="info" title="The short version">
        CycleSense holds only what you type in, uses it only to show you your own phases and score,
        and never sells or shares it. You can take it all away or delete it, permanently, from
        Settings.
      </Banner>

      <Card className="space-y-3">
        <SectionTitle>What we hold</SectionTitle>
        <ul className="space-y-3">
          {COLLECT.map((item) => (
            <li key={item.title}>
              <p className="text-sm font-medium">{item.title}</p>
              <p className="text-sm leading-relaxed text-ink-500 dark:text-ink-400">{item.body}</p>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="space-y-3">
        <SectionTitle>What we deliberately do not do</SectionTitle>
        <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed">
          <li>No ads, and no ad networks. There is no advertising code in the app at all.</li>
          <li>No third-party analytics or tracking scripts, and no tracking pixels.</li>
          <li>No selling, renting or sharing your data with anyone.</li>
          <li>No location, no contacts, no camera or microphone access, no device fingerprinting.</li>
          <li>No social sign-in that quietly pulls in more than an email address. Google sign-in, when a deployment enables it, only asks for your email.</li>
        </ul>
      </Card>

      <Card className="space-y-3">
        <SectionTitle>How your data is protected</SectionTitle>
        <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed">
          <li>
            Traffic is HTTPS-only. Session traffic is carried by a cookie your browser never
            exposes to scripts, and mutating requests must pass a CSRF check.
          </li>
          <li>
            Free-text notes on cycle records and daily logs are encrypted at rest with AES-256-GCM,
            so a leaked database dump does not expose what you wrote.
          </li>
          <li>Passwords and the optional app-lock PIN are hashed with Argon2id, never stored as text.</li>
          <li>
            Requests are rate-limited, and every value that reaches the server is validated before
            it is used.
          </li>
          <li>
            The app-lock PIN is a convenience lock for a shared phone. It is a speed bump, not a
            cryptographic boundary, and it is described that way in Settings.
          </li>
        </ul>
      </Card>

      <Card className="space-y-3">
        <SectionTitle>Cookies</SectionTitle>
        <p className="text-sm leading-relaxed">
          Two cookies, both necessary for the app to work, and nothing else:
        </p>
        <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed">
          <li>
            <strong>Session cookie</strong> — keeps you signed in for up to 30 days. It cannot be
            read by scripts on the page.
          </li>
          <li>
            <strong>CSRF cookie</strong> — a small token that the app echoes back on actions like
            saving a log, which is how forged requests from another site are rejected.
          </li>
        </ul>
        <p className="text-sm leading-relaxed text-ink-500 dark:text-ink-400">
          If it is ever turned on, the optional analytics counter is still cookieless: it posts an
          event name and stores nothing about you — no identifier, no IP address.
        </p>
      </Card>

      <Card className="space-y-3">
        <SectionTitle>Anonymous usage counts (off by default)</SectionTitle>
        <p className="text-sm leading-relaxed">
          A deployment may switch on a very small first-party counter — things like “a daily log was
          saved”. It records only that an event happened, with no account, no identifier and no IP
          address, and only if you have opted in yourself in Settings. Even then it is off unless
          the deployment enables it, so nothing is collected when either switch is off.
        </p>
      </Card>

      <Card className="space-y-3">
        <SectionTitle>How long we keep it</SectionTitle>
        <p className="text-sm leading-relaxed">
          For as long as you keep your account. Your records are not age-based or quietly expired in
          the background. Sessions expire on their own after 30 days and are cleared out, but your
          logged data stays until you delete it.
        </p>
      </Card>

      <Card className="space-y-3">
        <SectionTitle>Your rights, in one tap</SectionTitle>
        <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed">
          <li>
            <strong>Download everything</strong> as JSON or CSV from Settings. Notes are decrypted
            for you, because it is your file.
          </li>
          <li>
            <strong>Delete everything</strong> from Settings. One tap erases your account, your
            logs, your meals, your scores and your consent history. There is no soft delete and no
            backup we could restore from.
          </li>
          <li>
            <strong>Change your consent</strong> at any time in Settings. Turning analytics off
            records the withdrawal rather than erasing the history of what you agreed to.
          </li>
        </ul>
        <p className="text-sm">
          <Link className="font-medium text-lavender-700 underline dark:text-lavender-200" href="/settings">
            Open Settings
          </Link>
        </p>
      </Card>

      <Card className="space-y-3">
        <SectionTitle>Who can use CycleSense</SectionTitle>
        <p className="text-sm leading-relaxed">
          Accounts are for people aged {APP.minAge} and over. If you are younger than that, please
          speak to a trusted adult or a health worker instead.
        </p>
      </Card>

      <Card className="space-y-3">
        <SectionTitle>Health disclaimer</SectionTitle>
        <Banner tone="info">{ALERT_DISCLAIMER}</Banner>
        <Banner tone="info">{SCORE_DISCLAIMER}</Banner>
        <p className="text-sm leading-relaxed">{INSIGHT_NOTE}</p>
      </Card>

      <Card className="space-y-2">
        <SectionTitle>Questions or concerns</SectionTitle>
        <p className="text-sm leading-relaxed">
          This policy describes how the software behaves. Before a real deployment is offered to the
          public, the organisation running it must publish its own contact details and its
          grievance officer, as required under India’s Digital Personal Data Protection Act, 2023 —
          and those details will appear here once they are set.
        </p>
        <p className="text-sm leading-relaxed text-ink-500 dark:text-ink-400">
          This page explains the app’s behaviour; it is not legal advice.
        </p>
      </Card>
    </div>
  );
}
