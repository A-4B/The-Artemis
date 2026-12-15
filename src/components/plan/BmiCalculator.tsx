'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Badge, Banner, Button, Card, SectionTitle, TextField } from '@/components/ui';
import { BMI, BMI_DISCLAIMER } from '@/config/plan';
import { bmiFor } from '@/lib/bmi';
import { ApiClientError, api } from '@/lib/client/api';
import { BMI_CATEGORY_LABELS } from '@/lib/labels';

/**
 * The BMI calculator (spec §6). Height, weight and age are entered here; the
 * reading updates live from the same pure function the server uses, and saving
 * persists height/weight/age so the plan below re-renders tailored to them.
 *
 * Age is only needed to decide whether the *adult* BMI categories apply — a
 * BMI-for-age chart is required under 18, so we say so instead of guessing.
 */
export function BmiCalculator({
  initialHeightCm,
  initialWeightKg,
  age: initialAge,
}: {
  initialHeightCm: number | null;
  initialWeightKg: number | null;
  age: number;
}) {
  const router = useRouter();
  const [height, setHeight] = useState(initialHeightCm === null ? '' : String(initialHeightCm));
  const [weight, setWeight] = useState(initialWeightKg === null ? '' : String(initialWeightKg));
  const [age, setAge] = useState(String(initialAge));

  const [status, setStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [error, setError] = useState<string | null>(null);

  const heightNum = Number(height);
  const weightNum = Number(weight);
  const ageNum = Number(age);

  const heightOk =
    height.trim() !== '' && Number.isFinite(heightNum) && heightNum >= BMI.minHeightCm && heightNum <= BMI.maxHeightCm;
  const weightOk =
    weight.trim() !== '' && Number.isFinite(weightNum) && weightNum >= BMI.minWeightKg && weightNum <= BMI.maxWeightKg;
  const ageOk = age.trim() !== '' && Number.isInteger(ageNum) && ageNum >= 13 && ageNum <= 120;
  const valid = heightOk && weightOk && ageOk;

  const reading = valid ? bmiFor({ heightCm: heightNum, weightKg: weightNum, age: ageNum }) : null;

  function touch(): void {
    setStatus('idle');
    setError(null);
  }

  async function save(): Promise<void> {
    if (!valid) {
      return setError('Please enter a height, weight and age within the ranges shown.');
    }
    setStatus('saving');
    setError(null);
    try {
      await api.patch('/api/settings', { heightCm: heightNum, weightKg: weightNum, age: ageNum });
      setStatus('saved');
      router.refresh(); // re-renders the focus, targets and example day below
    } catch (err) {
      setStatus('idle');
      setError(err instanceof ApiClientError ? err.message : 'Something went wrong. Please try again.');
    }
  }

  return (
    <Card className="space-y-4">
      <SectionTitle hint="Nothing is shared">BMI calculator</SectionTitle>

      <div className="flex flex-wrap gap-3">
        <TextField
          label="Height (cm)"
          id="bmi-height"
          type="number"
          inputMode="decimal"
          min={BMI.minHeightCm}
          max={BMI.maxHeightCm}
          className="w-32"
          value={height}
          onChange={(event) => {
            setHeight(event.target.value);
            touch();
          }}
        />
        <TextField
          label="Weight (kg)"
          id="bmi-weight"
          type="number"
          inputMode="decimal"
          min={BMI.minWeightKg}
          max={BMI.maxWeightKg}
          className="w-32"
          value={weight}
          onChange={(event) => {
            setWeight(event.target.value);
            touch();
          }}
        />
        <TextField
          label="Age (years)"
          id="bmi-age"
          type="number"
          inputMode="numeric"
          min={13}
          max={120}
          className="w-32"
          hint="Used only to check if adult ranges apply."
          value={age}
          onChange={(event) => {
            setAge(event.target.value);
            touch();
          }}
        />
      </div>

      {reading ? (
        <div className="space-y-2 rounded-2xl bg-lavender-50 p-4 dark:bg-ink-700/50">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-3xl font-semibold tabular-nums tracking-tight">{reading.bmi}</span>
            <Badge tone={reading.category === 'normal' ? 'sage' : 'lavender'}>
              {BMI_CATEGORY_LABELS[reading.category]}
            </Badge>
          </div>
          {reading.adult ? (
            <p className="text-sm text-ink-500 dark:text-ink-400">
              A rough healthy weight for your height is about {reading.healthyMinKg}–{reading.healthyMaxKg} kg. This
              is context, not a target.
            </p>
          ) : (
            <p className="text-sm text-ink-500 dark:text-ink-400">
              You are under 18, so adult BMI ranges do not apply — healthy ranges for growing bodies depend on age and
              sex. The number above is shown for interest only; a doctor can read it properly.
            </p>
          )}
        </div>
      ) : (
        <p className="text-sm text-ink-500 dark:text-ink-400">
          Enter your height and weight to see your BMI and a plan shaped around it.
        </p>
      )}

      {error ? <Banner tone="warning">{error}</Banner> : null}
      {status === 'saved' ? <Banner tone="success">Saved. Your plan below is now tailored to this.</Banner> : null}

      <div className="flex items-center justify-between gap-3">
        <p className="text-xs leading-relaxed text-ink-500 dark:text-ink-400">{BMI_DISCLAIMER}</p>
        <Button onClick={() => void save()} disabled={status === 'saving' || !valid}>
          {status === 'saving' ? 'Saving…' : 'Save & personalise'}
        </Button>
      </div>
    </Card>
  );
}
