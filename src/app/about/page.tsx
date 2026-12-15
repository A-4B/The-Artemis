import Link from 'next/link';
import { Banner, Card, SectionTitle } from '@/components/ui';
import { ALERT_DISCLAIMER, APP, SCORE_DISCLAIMER } from '@/config/app';
import { FOOD_COUNT, FOOD_SOURCE } from '@/data/indian-foods';

export const metadata = { title: 'About & disclaimer' };

const PRINCIPLES = [
  {
    title: 'Kind by default',
    body: 'Nothing here counts calories for you, calls a food “bad”, or praises eating less. The diet score is a gentle nudge, and every suggestion is worded as something that may help.',
  },
  {
    title: 'Honest about uncertainty',
    body: 'Predictions come with a confidence label, the phase explanation says what is typical rather than what will happen, and every estimate is marked as an estimate.',
  },
  {
    title: 'No conditions named',
    body: 'If a pattern is worth a check-in, we say so plainly and suggest talking to a doctor. We never name PCOS, PCOD, endometriosis or anything else — only a clinician can do that.',
  },
  {
    title: 'Your data stays yours',
    body: 'No ads, no third-party tracking scripts, no selling or sharing. Export or delete everything at any time, and lock the app behind a PIN.',
  },
];

export default function AboutPage() {
  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">About {APP.name}</h1>
        <p className="text-sm leading-relaxed text-ink-500 dark:text-ink-400">{APP.tagline}</p>
      </header>

      <Card className="space-y-3">
        <SectionTitle>What it is</SectionTitle>
        <p className="text-sm leading-relaxed">
          {APP.name} is a small, private companion for tracking your period, noticing patterns across
          your cycle, and getting a transparent diet score built around everyday Indian food. It is
          designed for a phone first: quick to log, easy to read, and gentle in tone.
        </p>
        <p className="text-sm leading-relaxed">
          Cycle phases are estimated from your own logged cycles. We deliberately do not assume a
          28-day cycle, and we do not declare that ovulation happens on day 14 — ovulation is
          estimated as roughly 14 days before your next predicted period, and always shown as a
          range.
        </p>
      </Card>

      <Card className="space-y-3">
        <SectionTitle>What it is not</SectionTitle>
        <Banner tone="info">{ALERT_DISCLAIMER}</Banner>
        <p className="text-sm leading-relaxed">
          It is not a diagnosis, a treatment, a fertility test, or a contraceptive. It cannot tell
          you whether you are pregnant or unwell, and it will never claim to. If something worries
          you — pain that interferes with your day, bleeding that seems unusually heavy or long, or
          a period that stops coming — please talk to a doctor or a trusted health worker.
        </p>
      </Card>

      <Card className="space-y-3">
        <SectionTitle>How the diet score works</SectionTitle>
        <p className="text-sm leading-relaxed">
          Every meal you log is matched against a database of {FOOD_COUNT}+ Indian foods with
          approximate nutrient values. Seven parts are added up and weighted — variety, protein,
          vegetables and fruit, fibre and whole grains, iron and calcium, ultra-processed food, and
          hydration — and the result is shown out of 10.
        </p>
        <p className="text-sm leading-relaxed">
          You can see the working at any time on the diet score page: each part explains itself, and
          you get two or three specific, kind suggestions rather than a verdict.
        </p>
        <Banner tone="info">{SCORE_DISCLAIMER}</Banner>
      </Card>

      <Card className="space-y-3">
        <SectionTitle>Where the numbers come from</SectionTitle>
        <p className="text-sm leading-relaxed">{FOOD_SOURCE}</p>
        <p className="text-sm leading-relaxed text-ink-500 dark:text-ink-400">
          Nutrient values are approximate by nature — varieties, cooking methods and portion sizes
          all move them. They are good enough for a wellness pattern, and not precise enough for
          clinical use. That is exactly how the score should be read.
        </p>
      </Card>

      <Card className="space-y-3">
        <SectionTitle>How we try to behave</SectionTitle>
        <ul className="space-y-3">
          {PRINCIPLES.map((item) => (
            <li key={item.title}>
              <p className="text-sm font-medium">{item.title}</p>
              <p className="text-sm leading-relaxed text-ink-500 dark:text-ink-400">{item.body}</p>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="space-y-2 text-sm">
        <SectionTitle>Who can use it</SectionTitle>
        <p className="leading-relaxed">
          {APP.name} is for people aged {APP.minAge} and over. The language is written to fit anyone
          who menstruates — it never assumes you are married, in a relationship, or sexually active.
        </p>
      </Card>

      <p className="text-sm">
        <Link className="font-medium text-lavender-700 underline dark:text-lavender-200" href="/privacy">
          Read the privacy policy
        </Link>
      </p>
    </div>
  );
}
