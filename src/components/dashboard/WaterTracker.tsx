'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button, ProgressBar } from '@/components/ui';
import { api } from '@/lib/client/api';
import { formatWater } from '@/lib/format';

/** The dashboard water tracker (spec §2F). Every tap nudges the stored value. */
export function WaterTracker({
  date,
  initialMl,
  targetMl,
}: {
  date: string;
  initialMl: number | null;
  targetMl: number;
}) {
  const router = useRouter();
  const [waterMl, setWaterMl] = useState(initialMl ?? 0);
  const [busy, setBusy] = useState(false);

  async function adjust(deltaMl: number): Promise<void> {
    const previous = waterMl;
    setWaterMl(Math.max(0, previous + deltaMl)); // optimistic
    setBusy(true);
    try {
      const result = await api.post<{ waterMl: number }>('/api/logs/water', { date, deltaMl });
      setWaterMl(result.waterMl);
      router.refresh(); // the hydration component of the diet score follows the log
    } catch {
      setWaterMl(previous);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between">
        <p className="text-sm font-medium">Water</p>
        <p className="text-sm text-ink-500 dark:text-ink-400">
          {formatWater(waterMl)} of {formatWater(targetMl)}
        </p>
      </div>
      <ProgressBar value={waterMl} max={targetMl} label="Water intake" tone="sage" />
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" disabled={busy} onClick={() => void adjust(250)}>
          + 250 ml
        </Button>
        <Button size="sm" variant="secondary" disabled={busy} onClick={() => void adjust(500)}>
          + 500 ml
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={busy || waterMl === 0}
          onClick={() => void adjust(-250)}
        >
          Undo 250 ml
        </Button>
      </div>
    </div>
  );
}
