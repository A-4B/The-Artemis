'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Banner, Button, Card, Checkbox, Chip, ChipGroup, Select, TextField } from '@/components/ui';
import { APP } from '@/config/app';
import { ApiClientError, api } from '@/lib/client/api';
import { DIET_PREFERENCE_LABELS, REGION_LABELS } from '@/lib/labels';
import { DIET_PREFERENCES, REGIONS } from '@/lib/validation';

const STEPS = ['About you', 'Your cycle', 'Food preferences', 'Privacy'] as const;

export function OnboardingWizard({
  todayKey,
  defaults,
}: {
  todayKey: string;
  defaults: { nickname: string; age: string };
}) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [nickname, setNickname] = useState(defaults.nickname);
  const [age, setAge] = useState(defaults.age);
  const [lastPeriodStart, setLastPeriodStart] = useState(todayKey);
  const [periodUnknown, setPeriodUnknown] = useState(false);
  const [periodLength, setPeriodLength] = useState('5');
  const [cycleUnknown, setCycleUnknown] = useState(false);
  const [cycleLength, setCycleLength] = useState('28');
  const [dietPreference, setDietPreference] = useState<string>('VEGETARIAN');
  const [region, setRegion] = useState<string>('NORTH');
  const [weightKg, setWeightKg] = useState('');
  const [consent, setConsent] = useState(false);

  function next(): void {
    setError(null);
    if (step === 0) {
      if (nickname.trim() === '') return setError('Please add a name or nickname.');
      if (!Number.isFinite(Number(age)) || Number(age) < APP.minAge) {
        return setError(`You need to be at least ${APP.minAge} to use CycleSense.`);
      }
    }
    if (step === 1 && !lastPeriodStart) return setError('Please choose the first day of your last period.');
    setStep((current) => Math.min(current + 1, STEPS.length - 1));
  }

  async function finish(): Promise<void> {
    setError(null);
    if (!consent) return setError('Please agree to the privacy notice to continue.');
    setBusy(true);
    try {
      await api.post('/api/onboarding', {
        nickname: nickname.trim(),
        age: Number(age),
        lastPeriodStart,
        periodLength: periodUnknown ? null : Number(periodLength),
        cycleLength: cycleUnknown ? null : Number(cycleLength),
        consent: true,
        dietPreference,
        region,
        weightKg: weightKg.trim() === '' ? null : Number(weightKg),
      });
      router.push('/dashboard');
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <ol className="flex items-center gap-2 text-xs" aria-label="Onboarding progress">
        {STEPS.map((label, index) => (
          <li key={label} className="flex items-center gap-2">
            <span
              aria-current={index === step ? 'step' : undefined}
              className={
                index <= step
                  ? 'flex h-6 w-6 items-center justify-center rounded-full bg-lavender-500 text-white'
                  : 'flex h-6 w-6 items-center justify-center rounded-full bg-lavender-100 text-lavender-700 dark:bg-ink-700 dark:text-ink-50'
              }
            >
              {index + 1}
            </span>
            <span className="hidden sm:inline">{label}</span>
            {index < STEPS.length - 1 ? <span aria-hidden className="text-ink-400">—</span> : null}
          </li>
        ))}
      </ol>

      <Card className="space-y-4">
        {step === 0 ? (
          <>
            <h2 className="text-lg font-semibold">About you</h2>
            <TextField
              label="Name or nickname"
              id="onb-nickname"
              maxLength={40}
              value={nickname}
              onChange={(event) => setNickname(event.target.value)}
            />
            <TextField
              label="Age"
              id="onb-age"
              type="number"
              inputMode="numeric"
              min={APP.minAge}
              max={120}
              hint={`CycleSense is for people aged ${APP.minAge} and over.`}
              value={age}
              onChange={(event) => setAge(event.target.value)}
            />
          </>
        ) : null}

        {step === 1 ? (
          <>
            <h2 className="text-lg font-semibold">Your cycle</h2>
            <p className="text-sm text-ink-500 dark:text-ink-400">
              This is only a starting point. After you log three cycles, CycleSense uses your own
              averages instead.
            </p>
            <TextField
              label="First day of your last period"
              id="onb-last-period"
              type="date"
              max={todayKey}
              value={lastPeriodStart}
              onChange={(event) => setLastPeriodStart(event.target.value)}
            />
            <div className="flex flex-wrap items-end gap-3">
              <TextField
                label="Usual period length (days)"
                id="onb-period-length"
                type="number"
                min={1}
                max={15}
                disabled={periodUnknown}
                className="w-40"
                value={periodUnknown ? '' : periodLength}
                onChange={(event) => setPeriodLength(event.target.value)}
              />
              <Checkbox
                id="onb-period-unknown"
                checked={periodUnknown}
                onChange={(event) => setPeriodUnknown(event.target.checked)}
                label="I don’t know"
              />
            </div>
            <div className="flex flex-wrap items-end gap-3">
              <TextField
                label="Usual cycle length (days)"
                id="onb-cycle-length"
                type="number"
                min={15}
                max={90}
                disabled={cycleUnknown}
                className="w-40"
                value={cycleUnknown ? '' : cycleLength}
                onChange={(event) => setCycleLength(event.target.value)}
              />
              <Checkbox
                id="onb-cycle-unknown"
                checked={cycleUnknown}
                onChange={(event) => setCycleUnknown(event.target.checked)}
                label="I don’t know"
              />
            </div>
            {periodUnknown || cycleUnknown ? (
              <Banner tone="info">
                No problem. We’ll use typical values (28-day cycle, 5-day period) and clearly mark
                them as <strong>estimated</strong> until your own cycles are logged.
              </Banner>
            ) : null}
          </>
        ) : null}

        {step === 2 ? (
          <>
            <h2 className="text-lg font-semibold">Food preferences</h2>
            <p className="text-sm text-ink-500 dark:text-ink-400">
              Used to filter the food list and to score variety fairly. You can change this later.
            </p>
            <ChipGroup label="Diet preference">
              {DIET_PREFERENCES.map((option) => (
                <Chip
                  key={option}
                  selected={dietPreference === option}
                  onClick={() => setDietPreference(option)}
                >
                  {DIET_PREFERENCE_LABELS[option]}
                </Chip>
              ))}
            </ChipGroup>
            <Select
              label="Regional food you tend to eat"
              id="onb-region"
              value={region}
              onChange={(event) => setRegion(event.target.value)}
            >
              {REGIONS.map((option) => (
                <option key={option} value={option}>
                  {REGION_LABELS[option]}
                </option>
              ))}
            </Select>
            <TextField
              label="Weight in kg (optional)"
              id="onb-weight"
              type="number"
              inputMode="decimal"
              min={25}
              max={250}
              hint="Only used to personalise the protein part of the diet score. Skip it if you’d rather not say."
              value={weightKg}
              onChange={(event) => setWeightKg(event.target.value)}
            />
          </>
        ) : null}

        {step === 3 ? (
          <>
            <h2 className="text-lg font-semibold">Your privacy, in plain words</h2>
            <div className="space-y-2 text-sm leading-relaxed text-ink-700 dark:text-ink-50">
              <p>We store your cycle dates, daily logs and meal entries so the app can show your phases and diet score.</p>
              <ul className="list-disc space-y-1 pl-5">
                <li>We never sell or share your data.</li>
                <li>There are no ad or tracking scripts anywhere in CycleSense.</li>
                <li>Free-text notes are encrypted at rest.</li>
                <li>You can download or permanently delete everything from Settings, at any time.</li>
              </ul>
            </div>
            <Checkbox
              id="onb-consent"
              checked={consent}
              onChange={(event) => setConsent(event.target.checked)}
              label="I understand and agree to the privacy notice."
            />
          </>
        ) : null}

        {error ? <Banner tone="warning">{error}</Banner> : null}

        <div className="flex items-center justify-between gap-3 pt-1">
          <Button
            variant="ghost"
            onClick={() => setStep((current) => Math.max(current - 1, 0))}
            disabled={step === 0 || busy}
          >
            Back
          </Button>
          {step < STEPS.length - 1 ? (
            <Button onClick={next}>Next</Button>
          ) : (
            <Button onClick={() => void finish()} disabled={busy || !consent}>
              {busy ? 'Saving…' : 'Finish setup'}
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
