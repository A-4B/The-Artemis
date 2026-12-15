'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Banner, Button, Chip, ChipGroup, TextArea, TextField } from '@/components/ui';
import { ApiClientError, api } from '@/lib/client/api';
import { FLOW_LABELS } from '@/lib/labels';
import { FLOW_INTENSITIES, type FlowIntensityValue } from '@/lib/validation';

export interface PeriodEntry {
  id: string;
  startDate: string;
  endDate: string | null;
  flow: FlowIntensityValue | null;
  notes: string | null;
}

type FlowChoice = FlowIntensityValue | 'UNSURE';

/**
 * Log or correct a period (spec §2B). Backdating is expected here, so the date
 * fields deliberately allow any past date — only future dates are rejected.
 */
export function PeriodForm({
  todayKey,
  entry,
  onDone,
}: {
  todayKey: string;
  entry?: PeriodEntry;
  onDone?: () => void;
}) {
  const router = useRouter();
  const [startDate, setStartDate] = useState(entry?.startDate ?? todayKey);
  const [endDate, setEndDate] = useState(entry?.endDate ?? '');
  const [flow, setFlow] = useState<FlowChoice>(entry?.flow ?? 'UNSURE');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(): Promise<void> {
    setError(null);
    setBusy(true);
    const body = {
      startDate,
      endDate: endDate === '' ? null : endDate,
      flow: flow === 'UNSURE' ? null : flow,
      notes: notes.trim() === '' ? null : notes.trim(),
    };
    try {
      if (entry) await api.patch(`/api/cycles/${entry.id}`, body);
      else await api.post('/api/cycles', body);
      router.refresh();
      onDone?.();
      if (!entry) {
        setEndDate('');
        setNotes('');
        setFlow('UNSURE');
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      {entry ? null : (
        <p className="text-sm text-ink-500 dark:text-ink-400">
          Logging the same start date twice updates the entry instead of duplicating it.
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField
          label="First day of your period"
          id="cycle-start"
          type="date"
          max={todayKey}
          value={startDate}
          onChange={(event) => setStartDate(event.target.value)}
          required
        />
        <TextField
          label="Last day (optional)"
          id="cycle-end"
          type="date"
          max={todayKey}
          min={startDate}
          hint="Leave blank if it is still going."
          value={endDate}
          onChange={(event) => setEndDate(event.target.value)}
        />
      </div>

      <ChipGroup label="Flow (optional)">
        {FLOW_INTENSITIES.map((option) => (
          <Chip key={option} selected={flow === option} onClick={() => setFlow(option)}>
            {FLOW_LABELS[option]}
          </Chip>
        ))}
        <Chip selected={flow === 'UNSURE'} onClick={() => setFlow('UNSURE')}>
          Prefer not to say
        </Chip>
      </ChipGroup>

      {entry ? (
        <TextArea
          label="Note (optional)"
          id="cycle-notes"
          maxLength={500}
          value={notes}
          placeholder="Your saved note is kept unless you type a new one."
          onChange={(event) => setNotes(event.target.value)}
        />
      ) : (
        <TextArea
          label="Note (optional)"
          id="cycle-notes"
          maxLength={500}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
        />
      )}

      {error ? <Banner tone="warning">{error}</Banner> : null}

      <div className="flex items-center gap-2">
        <Button type="submit" disabled={busy || startDate === ''}>
          {busy ? 'Saving…' : entry ? 'Save changes' : 'Log period'}
        </Button>
        {onDone ? (
          <Button type="button" variant="ghost" onClick={onDone} disabled={busy}>
            Cancel
          </Button>
        ) : (
          <Link
            href="/dashboard"
            className="text-sm font-medium text-ink-500 underline dark:text-ink-400"
          >
            Back to dashboard
          </Link>
        )}
      </div>
    </form>
  );
}
