import Link from 'next/link';
import { Banner, Button, Card, SectionTitle } from '@/components/ui';
import { APP } from '@/config/app';

export const metadata = { title: 'Offline' };

/**
 * Served by the service worker when a page cannot be reached and was never
 * cached. Kept deliberately plain: it must be valid inside a precached cache
 * with no server available.
 */
export default function OfflinePage() {
  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">You’re offline</h1>
        <p className="text-sm text-ink-500 dark:text-ink-400">
          {APP.name} could not reach the server, so this page is showing from your device.
        </p>
      </header>

      <Banner tone="info" title="Your logs are safe">
        Anything you saved while offline is kept on this device and sent on its own once you have a
        connection again.
      </Banner>

      <Card className="space-y-3">
        <SectionTitle>What you can do</SectionTitle>
        <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed">
          <li>Check that mobile data or Wi-Fi is switched on, then try again.</li>
          <li>Pages you visited recently may still open, because they are cached on this device.</li>
          <li>Nothing has been lost or changed while you were offline.</li>
        </ul>
        <div className="flex flex-wrap gap-3 pt-1">
          <Link href="/dashboard">
            <Button>Try the dashboard</Button>
          </Link>
          <Link href="/log">
            <Button variant="secondary">Open today’s log</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
