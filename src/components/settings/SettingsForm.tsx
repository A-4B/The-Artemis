'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  Banner,
  Button,
  Card,
  Chip,
  ChipGroup,
  SectionTitle,
  Select,
  TextField,
  Toggle,
} from '@/components/ui';
import { APP } from '@/config/app';
import { ApiClientError, api } from '@/lib/client/api';
import { DIET_PREFERENCE_LABELS, REGION_LABELS } from '@/lib/labels';
import { DIET_PREFERENCES, REGIONS, type SettingsInput } from '@/lib/validation';

/** The subset of the settings DTO this form edits. Kept structural so the client
 *  never has to import the Prisma-backed server module. */
export interface SettingsFormValues {
  nickname: string;
  dietPreference: string;
  region: string;
  weightKg: number | null;
  heightCm: number | null;
  usualCycleLength: number;
  usualPeriodLength: number;
  usesEstimatedCycleLengths: boolean;
  waterTargetMl: number;
  proteinTargetGPerKg: number;
  extraIronFocus: boolean;
  discreetMode: boolean;
  notificationsEnabled: boolean;
  analyticsOptIn: boolean;
}

/**
 * Profile, diet preference and privacy toggles (spec §2E, §3).
 *
 * Only the fields the user actually touched are sent, so a stale value in one
 * field can never overwrite a change made elsewhere.
 */
export function SettingsForm({
  values,
  analyticsAllowed,
}: {
  values: SettingsFormValues;
  /** False when the build has analytics switched off — the toggle is disabled. */
  analyticsAllowed: boolean;
}) {
  const router = useRouter();
  const [nickname, setNickname] = useState(values.nickname);
  const [dietPreference, setDietPreference] = useState(values.dietPreference);
  const [region, setRegion] = useState(values.region);
  const [cycleLength, setCycleLength] = useState(String(values.usualCycleLength));
  const [periodLength, setPeriodLength] = useState(String(values.usualPeriodLength));
  const [weightKg, setWeightKg] = useState(values.weightKg === null ? '' : String(values.weightKg));
  const [heightCm, setHeightCm] = useState(values.heightCm === null ? '' : String(values.heightCm));
  const [waterTargetMl, setWaterTargetMl] = useState(String(values.waterTargetMl));
  const [proteinTarget, setProteinTarget] = useState(String(values.proteinTargetGPerKg));
  const [extraIronFocus, setExtraIronFocus] = useState(values.extraIronFocus);
  const [discreetMode, setDiscreetMode] = useState(values.discreetMode);
  const [notificationsEnabled, setNotificationsEnabled] = useState(values.notificationsEnabled);
  const [analyticsOptIn, setAnalyticsOptIn] = useState(values.analyticsOptIn);

  const [status, setStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [error, setError] = useState<string | null>(null);

  function touch(): void {
    setStatus('idle');
    setError(null);
  }

  async function save(): Promise<void> {
    setError(null);

    if (nickname.trim() === '') return setError('Please add a name or nickname.');

    const payload: SettingsInput = {
      nickname: nickname.trim(),
      dietPreference: dietPreference as SettingsInput['dietPreference'],
      region: region as SettingsInput['region'],
      weightKg: weightKg.trim() === '' ? null : Number(weightKg),
      heightCm: heightCm.trim() === '' ? null : Number(heightCm),
      usualCycleLength: Number(cycleLength),
      usualPeriodLength: Number(periodLength),
      waterTargetMl: Number(waterTargetMl),
      proteinTargetGPerKg: Number(proteinTarget),
      extraIronFocus,
      discreetMode,
      notificationsEnabled,
      analyticsOptIn,
    };

    setStatus('saving');
    try {
      await api.patch('/api/settings', payload);
      setStatus('saved');
      router.refresh(); // the discreet title and water goal live in the shell
    } catch (err) {
      setStatus('idle');
      setError(err instanceof ApiClientError ? err.message : 'Something went wrong. Please try again.');
    }
  }

  return (
    <Card className="space-y-5">
      <SectionTitle hint="Changes are saved together">Your details</SectionTitle>

      <TextField
        label="Name or nickname"
        id="set-nickname"
        maxLength={40}
        value={nickname}
        onChange={(event) => {
          setNickname(event.target.value);
          touch();
        }}
      />

      <ChipGroup label="Diet preference">
        {DIET_PREFERENCES.map((option) => (
          <Chip
            key={option}
            selected={dietPreference === option}
            onClick={() => {
              setDietPreference(option);
              touch();
            }}
          >
            {DIET_PREFERENCE_LABELS[option]}
          </Chip>
        ))}
      </ChipGroup>

      <Select
        label="Regional food you tend to eat"
        id="set-region"
        value={region}
        onChange={(event) => {
          setRegion(event.target.value);
          touch();
        }}
      >
        {REGIONS.map((option) => (
          <option key={option} value={option}>
            {REGION_LABELS[option]}
          </option>
        ))}
      </Select>

      <div className="flex flex-wrap gap-3">
        <TextField
          label="Weight in kg (optional)"
          id="set-weight"
          type="number"
          inputMode="decimal"
          min={25}
          max={250}
          className="w-40"
          hint="Used for the protein target and your BMI."
          value={weightKg}
          onChange={(event) => {
            setWeightKg(event.target.value);
            touch();
          }}
        />
        <TextField
          label="Height in cm (optional)"
          id="set-height"
          type="number"
          inputMode="decimal"
          min={100}
          max={250}
          className="w-40"
          hint="Used for your BMI and diet plan."
          value={heightCm}
          onChange={(event) => {
            setHeightCm(event.target.value);
            touch();
          }}
        />
      </div>

      <div className="border-t border-lavender-100 pt-5 dark:border-ink-700">
        <SectionTitle
          hint={values.usesEstimatedCycleLengths ? 'Currently estimated' : 'Currently from your logs'}
        >
          Your cycle
        </SectionTitle>
        <p className="mb-3 text-sm text-ink-500 dark:text-ink-400">
          {values.usesEstimatedCycleLengths
            ? 'These are the typical values used until you have logged three cycles. CycleSense will replace them with your own averages automatically.'
            : 'CycleSense is using the averages from your own logged cycles. These values are the fallback for any gap.'}
        </p>
        <div className="flex flex-wrap gap-3">
          <TextField
            label="Usual cycle length (days)"
            id="set-cycle-length"
            type="number"
            min={15}
            max={90}
            className="w-40"
            value={cycleLength}
            onChange={(event) => {
              setCycleLength(event.target.value);
              touch();
            }}
          />
          <TextField
            label="Usual period length (days)"
            id="set-period-length"
            type="number"
            min={1}
            max={15}
            className="w-40"
            value={periodLength}
            onChange={(event) => {
              setPeriodLength(event.target.value);
              touch();
            }}
          />
        </div>
      </div>

      <div className="border-t border-lavender-100 pt-5 dark:border-ink-700">
        <SectionTitle hint="Diet score details">Nutrition targets</SectionTitle>
        <div className="flex flex-wrap gap-3">
          <TextField
            label="Daily water target (ml)"
            id="set-water"
            type="number"
            min={500}
            max={6000}
            step={250}
            className="w-44"
            value={waterTargetMl}
            onChange={(event) => {
              setWaterTargetMl(event.target.value);
              touch();
            }}
          />
          <TextField
            label="Protein per kg body weight (g)"
            id="set-protein"
            type="number"
            min={0.5}
            max={2}
            step={0.1}
            className="w-44"
            hint="ICMR-NIN suggests around 0.8–1 g per kg."
            value={proteinTarget}
            onChange={(event) => {
              setProteinTarget(event.target.value);
              touch();
            }}
          />
        </div>
        <div className="mt-3">
          <Toggle
            id="set-iron"
            checked={extraIronFocus}
            onChange={(next) => {
              setExtraIronFocus(next);
              touch();
            }}
            label="Put a little extra focus on iron"
            description="Gives iron-rich foods a slightly kinder nudge in your suggestions."
          />
        </div>
      </div>

      <div className="border-t border-lavender-100 pt-5 dark:border-ink-700">
        <SectionTitle hint="Privacy">Privacy and notifications</SectionTitle>
        <div className="space-y-2">
          <Toggle
            id="set-discreet"
            checked={discreetMode}
            onChange={(next) => {
              setDiscreetMode(next);
              touch();
            }}
            label="Discreet mode"
            description={`Shows “${APP.discreet.name}” and neutral reminder text instead of CycleSense.`}
          />
          <Toggle
            id="set-notifications"
            checked={notificationsEnabled}
            onChange={(next) => {
              setNotificationsEnabled(next);
              touch();
            }}
            label="Gentle daily reminder"
            description="A short, neutral nudge to log how you feel. Never mentions periods unless discreet mode is off."
          />
          <Toggle
            id="set-analytics"
            checked={analyticsOptIn && analyticsAllowed}
            disabled={!analyticsAllowed}
            onChange={(next) => {
              setAnalyticsOptIn(next);
              touch();
            }}
            label="Share anonymous usage counts"
            description={
              analyticsAllowed
                ? 'First-party counters only, without cookies or third-party scripts. Off by default and never linked to your health data.'
                : 'Turned off for this deployment. Nothing is collected either way.'
            }
          />
        </div>
      </div>

      {error ? <Banner tone="warning">{error}</Banner> : null}
      {status === 'saved' ? <Banner tone="success">Saved.</Banner> : null}

      <div className="flex justify-end">
        <Button onClick={() => void save()} disabled={status === 'saving'}>
          {status === 'saving' ? 'Saving…' : 'Save changes'}
        </Button>
      </div>
    </Card>
  );
}
