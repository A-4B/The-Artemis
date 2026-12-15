'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  Banner,
  Button,
  Card,
  Checkbox,
  Chip,
  ChipGroup,
  Label,
  SectionTitle,
  TextArea,
  TextField,
} from '@/components/ui';
import { ApiClientError, api } from '@/lib/client/api';
import { enqueueDailyLog, isNetworkFailure } from '@/lib/client/offline';
import { formatDayLabel } from '@/lib/format';
import { FLOW_LABELS, MOOD_LABELS, SYMPTOM_LABELS } from '@/lib/labels';
import { FLOW_INTENSITIES, MOODS, SYMPTOMS } from '@/lib/validation';
import type { DailyLogDto } from '@/server/logs';

const ENERGY_CHOICES = [1, 2, 3, 4, 5] as const;

interface FormState {
  mood: DailyLogDto['mood'];
  energy: number | null;
  painLevel: number | null;
  symptoms: DailyLogDto['symptoms'];
  headache: boolean;
  bloating: boolean;
  acne: boolean;
  sleepHours: string;
  waterMl: string;
  flow: DailyLogDto['flow'];
  notes: string;
}

function toForm(log: DailyLogDto | null): FormState {
  return {
    mood: log?.mood ?? null,
    energy: log?.energy ?? null,
    painLevel: log?.painLevel ?? null,
    symptoms: log?.symptoms ?? [],
    headache: log?.headache ?? false,
    bloating: log?.bloating ?? false,
    acne: log?.acne ?? false,
    sleepHours: log?.sleepHours != null ? String(log.sleepHours) : '',
    waterMl: log?.waterMl != null ? String(log.waterMl) : '',
    flow: log?.flow ?? null,
    notes: log?.notes ?? '',
  };
}

const EMPTY: FormState = toForm(null);

/**
 * The daily symptom log (spec §2B). Every day is optional — a user can fill in
 * as much or as little as they like, and can change the date to backfill.
 */
export function DayLogForm({
  todayKey,
  initialDate,
  initialLog,
}: {
  todayKey: string;
  initialDate: string;
  initialLog: DailyLogDto | null;
}) {
  const router = useRouter();
  const [date, setDate] = useState(initialDate);
  const [form, setForm] = useState<FormState>(toForm(initialLog));
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [queued, setQueued] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function update(patch: Partial<FormState>): void {
    setForm((current) => ({ ...current, ...patch }));
    setSaved(false);
    setQueued(false);
  }

  async function loadDate(next: string): Promise<void> {
    setDate(next);
    setSaved(false);
    setQueued(false);
    setError(null);
    if (next > todayKey) return;
    setLoading(true);
    try {
      const result = await api.get<{ log: DailyLogDto | null }>(`/api/logs/${next}`);
      setForm(result.log ? toForm(result.log) : { ...EMPTY });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'We could not load that day.');
    } finally {
      setLoading(false);
    }
  }

  async function save(): Promise<void> {
    setBusy(true);
    setError(null);
    setSaved(false);
    setQueued(false);

    const body = {
      date,
      mood: form.mood,
      energy: form.energy,
      painLevel: form.painLevel,
      symptoms: form.symptoms,
      headache: form.headache,
      bloating: form.bloating,
      acne: form.acne,
      sleepHours: form.sleepHours.trim() === '' ? null : Number(form.sleepHours),
      waterMl: form.waterMl.trim() === '' ? null : Number(form.waterMl),
      flow: form.flow,
      notes: form.notes.trim() === '' ? null : form.notes.trim(),
    };

    try {
      await api.post('/api/logs', body);
      setSaved(true);
      router.refresh();
    } catch (err) {
      // Offline: keep the entry on the device and say so, rather than losing it
      // or implying it reached the server (spec §1).
      if (isNetworkFailure(err)) {
        enqueueDailyLog(date, body);
        setQueued(true);
      } else {
        setError(err instanceof ApiClientError ? err.message : 'Something went wrong. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  async function clearDay(): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      await api.delete(`/api/logs/${date}`);
      setForm({ ...EMPTY });
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  function toggleSymptom(symptom: DailyLogDto['symptoms'][number]): void {
    update({
      symptoms: form.symptoms.includes(symptom)
        ? form.symptoms.filter((value) => value !== symptom)
        : [...form.symptoms, symptom],
    });
  }

  return (
    <div className="space-y-4">
      <Card className="space-y-3">
        <TextField
          label="Which day?"
          id="log-date"
          type="date"
          max={todayKey}
          value={date}
          onChange={(event) => void loadDate(event.target.value)}
          hint="You can backdate any earlier day."
        />
        {loading ? <p className="text-sm text-ink-500 dark:text-ink-400">Loading…</p> : null}
      </Card>

      <Card className="space-y-4">
        <SectionTitle hint={formatDayLabel(date)}>How you felt</SectionTitle>

        <ChipGroup label="Mood">
          <Chip selected={form.mood === null} onClick={() => update({ mood: null })}>
            Not set
          </Chip>
          {MOODS.map((mood) => (
            <Chip key={mood} selected={form.mood === mood} onClick={() => update({ mood })}>
              {MOOD_LABELS[mood]}
            </Chip>
          ))}
        </ChipGroup>

        <ChipGroup label="Energy">
          <Chip selected={form.energy === null} onClick={() => update({ energy: null })}>
            Not set
          </Chip>
          {ENERGY_CHOICES.map((level) => (
            <Chip key={level} selected={form.energy === level} onClick={() => update({ energy: level })}>
              {level}
            </Chip>
          ))}
        </ChipGroup>

        <div>
          <Label htmlFor="log-pain">
            Cramps or pain: {form.painLevel === null ? 'not recorded' : `${form.painLevel}/10`}
          </Label>
          <input
            id="log-pain"
            type="range"
            min={0}
            max={10}
            step={1}
            value={form.painLevel ?? 0}
            onChange={(event) => update({ painLevel: Number(event.target.value) })}
            className="h-2 w-full cursor-pointer appearance-none rounded-full bg-lavender-200 accent-lavender-600 dark:bg-ink-700"
          />
          <div className="mt-1 flex items-center justify-between text-xs text-ink-500 dark:text-ink-400">
            <span>None</span>
            <button
              type="button"
              className="underline"
              onClick={() => update({ painLevel: null })}
            >
              Clear pain level
            </button>
            <span>Severe</span>
          </div>
        </div>

        <ChipGroup label="Anything else?">
          {SYMPTOMS.map((symptom) => (
            <Chip
              key={symptom}
              selected={form.symptoms.includes(symptom)}
              onClick={() => toggleSymptom(symptom)}
            >
              {SYMPTOM_LABELS[symptom]}
            </Chip>
          ))}
        </ChipGroup>

        <fieldset className="space-y-2">
          <legend className="mb-1 block text-sm font-medium text-ink-700 dark:text-ink-50">
            Also apply
          </legend>
          <Checkbox
            id="log-headache"
            checked={form.headache}
            onChange={(event) => update({ headache: event.target.checked })}
            label="Headache"
          />
          <Checkbox
            id="log-bloating"
            checked={form.bloating}
            onChange={(event) => update({ bloating: event.target.checked })}
            label="Bloating"
          />
          <Checkbox
            id="log-acne"
            checked={form.acne}
            onChange={(event) => update({ acne: event.target.checked })}
            label="Skin breakouts"
          />
        </fieldset>
      </Card>

      <Card className="space-y-4">
        <SectionTitle>Sleep, water and flow</SectionTitle>
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField
            label="Sleep (hours)"
            id="log-sleep"
            type="number"
            inputMode="decimal"
            step="0.5"
            min={0}
            max={24}
            value={form.sleepHours}
            onChange={(event) => update({ sleepHours: event.target.value })}
          />
          <TextField
            label="Water (ml)"
            id="log-water"
            type="number"
            inputMode="numeric"
            min={0}
            max={10000}
            value={form.waterMl}
            onChange={(event) => update({ waterMl: event.target.value })}
          />
        </div>
        <ChipGroup label="Bleeding today (optional)">
          <Chip selected={form.flow === null} onClick={() => update({ flow: null })}>
            None
          </Chip>
          {FLOW_INTENSITIES.map((option) => (
            <Chip key={option} selected={form.flow === option} onClick={() => update({ flow: option })}>
              {FLOW_LABELS[option]}
            </Chip>
          ))}
        </ChipGroup>
        <TextArea
          label="Notes (optional, encrypted)"
          id="log-notes"
          maxLength={1000}
          value={form.notes}
          onChange={(event) => update({ notes: event.target.value })}
          hint="Free-text notes are encrypted at rest."
        />
      </Card>

      {error ? <Banner tone="warning">{error}</Banner> : null}
      {queued ? (
        <Banner tone="info" title="Saved on this device">
          You appear to be offline, so {formatDayLabel(date).toLowerCase()} is stored here for now.
          It will be sent automatically once you have a connection.
        </Banner>
      ) : null}
      {saved ? <Banner tone="success">Saved for {formatDayLabel(date)}.</Banner> : null}

      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => void save()} disabled={busy || loading}>
          {busy ? 'Saving…' : 'Save this day'}
        </Button>
        <Button variant="ghost" onClick={() => void clearDay()} disabled={busy || loading}>
          Delete this day’s log
        </Button>
      </div>
    </div>
  );
}
