'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Banner, Button } from '@/components/ui';
import {
  flushQueue,
  getQueue,
  getServerQueue,
  subscribeQueue,
} from '@/lib/client/offline';

/**
 * Tells the user, plainly, when the app is offline and when a log is waiting to
 * be sent (spec §1). Silence would be worse than a short message: someone might
 * close the app believing their log was saved on the server when it was not.
 */
export function OfflineBanner() {
  const router = useRouter();
  const queued = useSyncExternalStore(subscribeQueue, getQueue, getServerQueue);
  const [online, setOnline] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const update = (): void => setOnline(navigator.onLine);
    update();
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);

  async function sync(): Promise<void> {
    setSyncing(true);
    setNotice(null);
    try {
      const result = await flushQueue();
      if (result.synced > 0) {
        setNotice(
          result.synced === 1
            ? 'Saved 1 entry that was waiting.'
            : `Saved ${result.synced} entries that were waiting.`,
        );
        router.refresh();
      }
      if (result.rejected > 0) {
        setNotice(
          `${result.rejected} saved ${result.rejected === 1 ? 'entry' : 'entries'} could not be sent and ${result.rejected === 1 ? 'was' : 'were'} removed. Please open that day and save it again.`,
        );
      }
    } finally {
      setSyncing(false);
    }
  }

  // Coming back online is the moment to try again, without being asked.
  useEffect(() => {
    if (online && queued.length > 0 && !syncing) void sync();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [online]);

  if (!online && queued.length > 0) {
    return (
      <Banner tone="warning" title="You’re offline">
        {queued.length === 1 ? 'One saved day is' : `${queued.length} saved days are`} waiting on
        this device. Nothing is lost — it will be sent when you have a connection.
      </Banner>
    );
  }

  if (!online) {
    return (
      <Banner tone="warning" title="You’re offline">
        You can still fill in today’s log — it will be saved on this device and sent when you’re
        back online.
      </Banner>
    );
  }

  if (queued.length > 0) {
    return (
      <Banner tone="info" title="Waiting to sync">
        <div className="flex flex-wrap items-center gap-3">
          <span>
            {queued.length === 1
              ? '1 saved day has not been sent yet.'
              : `${queued.length} saved days have not been sent yet.`}
          </span>
          <Button size="sm" variant="secondary" disabled={syncing} onClick={() => void sync()}>
            {syncing ? 'Sending…' : 'Send now'}
          </Button>
        </div>
      </Banner>
    );
  }

  if (notice) {
    return <Banner tone="success">{notice}</Banner>;
  }

  return null;
}
