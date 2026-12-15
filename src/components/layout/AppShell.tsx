import type { ReactNode } from 'react';
import { BottomNav } from './BottomNav';
import { OfflineBanner } from './OfflineBanner';
import { TopBar } from './TopBar';

/**
 * The app chrome: a sticky top bar, a comfortable reading column and (when
 * signed in) thumb-reachable bottom navigation. Kept as a plain server
 * component so pages can render it around their own content.
 */
export function AppShell({
  title,
  signedIn,
  children,
}: {
  title: string;
  signedIn: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-lavender-600 focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>
      <TopBar title={title} signedIn={signedIn} />
      <main
        id="main"
        className={signedIn ? 'mx-auto w-full max-w-2xl flex-1 px-4 pb-28 pt-4' : 'mx-auto w-full max-w-2xl flex-1 px-4 pb-12 pt-6'}
      >
        {signedIn ? (
          <div className="mb-4 print:hidden">
            <OfflineBanner />
          </div>
        ) : null}
        {children}
      </main>
      {signedIn ? <BottomNav /> : null}
    </div>
  );
}
