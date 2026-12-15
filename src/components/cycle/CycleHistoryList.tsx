'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Banner, Button, Card } from '@/components/ui';
import { ApiClientError, api } from '@/lib/client/api';
import { formatDayLabel } from '@/lib/format';
import { FLOW_LABELS } from '@/lib/labels';
import { PeriodForm, type PeriodEntry } from './PeriodForm';

export interface HistoryRow extends PeriodEntry {
  cycleLength: number | null;
  periodLength: number | null;
}

/**
 * The logged period history with inline edit and delete (spec §2B). Editing
 * happens in place so the user never loses sight of what they are changing.
 */
export function CycleHistoryList({ items, todayKey }: { items: HistoryRow[]; todayKey: string }) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function remove(id: string): Promise<void> {
    setDeletingId(id);
    setError(null);
    try {
      await api.delete(`/api/cycles/${id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setDeletingId(null);
    }
  }

  if (items.length === 0) {
    return (
      <Card>
        <p className="text-sm text-ink-500 dark:text-ink-400">
          Nothing logged yet. Periods you add will be listed here, newest last.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {error ? <Banner tone="warning">{error}</Banner> : null}
      <ul className="space-y-3">
        {items.map((item) =>
          editingId === item.id ? (
            <Card as="li" key={item.id}>
              <PeriodForm todayKey={todayKey} entry={item} onDone={() => setEditingId(null)} />
            </Card>
          ) : (
            <Card as="li" key={item.id} className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-0.5 text-sm">
                <p className="font-medium">
                  {formatDayLabel(item.startDate)}
                  {item.endDate ? ` – ${formatDayLabel(item.endDate)}` : ' (ongoing)'}
                </p>
                <p className="text-ink-500 dark:text-ink-400">
                  {item.periodLength ? `${item.periodLength} day period` : 'Period length not set'}
                  {item.flow ? ` · ${FLOW_LABELS[item.flow]}` : ''}
                  {item.cycleLength ? ` · ${item.cycleLength} day cycle` : ''}
                </p>
                {item.notes ? (
                  <p className="text-ink-500 dark:text-ink-400 italic">{item.notes}</p>
                ) : null}
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" onClick={() => setEditingId(item.id)}>
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={deletingId === item.id}
                  onClick={() => void remove(item.id)}
                >
                  {deletingId === item.id ? '…' : 'Delete'}
                </Button>
              </div>
            </Card>
          ),
        )}
      </ul>
    </div>
  );
}
