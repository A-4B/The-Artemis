'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Banner, Button, Card, SectionTitle, TextField } from '@/components/ui';
import { ApiClientError, api } from '@/lib/client/api';

/**
 * DPDP Act 2023 data rights (spec §3): "Download my data" (JSON/CSV) and
 * "Delete my account and all data".
 *
 * The downloads are plain links so the browser handles them natively — nothing
 * is buffered in memory and the file lands on the device directly.
 */
export function PrivacyActions() {
  const router = useRouter();
  const [confirmText, setConfirmText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const armed = confirmText.trim() === 'DELETE';

  async function deleteEverything(): Promise<void> {
    if (!armed) return;
    setError(null);
    setBusy(true);
    try {
      await api.post('/api/account/delete', { confirm: 'DELETE' });
      router.replace('/');
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Something went wrong. Please try again.');
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card className="space-y-3">
        <SectionTitle>Download my data</SectionTitle>
        <p className="text-sm leading-relaxed text-ink-500 dark:text-ink-400">
          A complete copy of everything CycleSense holds about you — cycle dates, daily logs, meals
          and the score history. Free-text notes are decrypted for you in the file, because it is
          your data and only you are reading it.
        </p>
        <div className="flex flex-wrap gap-3">
          <a href="/api/account/export?format=json" download>
            <Button variant="secondary">Download JSON</Button>
          </a>
          <a href="/api/account/export?format=csv" download>
            <Button variant="secondary">Download CSV</Button>
          </a>
        </div>
      </Card>

      <Card className="space-y-3 border-peach-200 dark:border-peach-800">
        <SectionTitle>Delete my account and all data</SectionTitle>
        <p className="text-sm leading-relaxed text-ink-500 dark:text-ink-400">
          This permanently erases your account, your logs, your meals and your score history. It
          cannot be undone, and there is no backup we can restore from. Consider downloading your
          data first.
        </p>
        <TextField
          label="Type DELETE to confirm"
          id="delete-confirm"
          autoComplete="off"
          placeholder="DELETE"
          value={confirmText}
          onChange={(event) => {
            setConfirmText(event.target.value);
            setError(null);
          }}
        />
        {error ? <Banner tone="warning">{error}</Banner> : null}
        <div className="flex justify-end">
          <Button variant="danger" disabled={!armed || busy} onClick={() => void deleteEverything()}>
            {busy ? 'Deleting…' : 'Delete everything'}
          </Button>
        </div>
      </Card>
    </div>
  );
}
