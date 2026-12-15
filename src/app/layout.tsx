import type { Metadata, Viewport } from 'next';
import { headers } from 'next/headers';
import type { ReactNode } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import {
  AppLockGate,
  LocaleProvider,
  ServiceWorkerRegistrar,
  ThemeProvider,
} from '@/components/providers';
import { APP, type Locale } from '@/config/app';
import { getSession } from '@/lib/auth';
import './globals.css';

export const metadata: Metadata = {
  title: { default: `${APP.name} — ${APP.tagline}`, template: `%s · ${APP.name}` },
  description: APP.tagline,
  applicationName: APP.name,
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, title: APP.name, statusBarStyle: 'default' },
  icons: {
    icon: [{ url: '/icons/icon.svg', type: 'image/svg+xml' }],
    apple: [{ url: '/icons/icon.svg' }],
  },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#faf8ff' },
    { media: '(prefers-color-scheme: dark)', color: '#181621' },
  ],
};

/**
 * Applies the saved theme before first paint so there is no light-mode flash.
 * Inline and tiny on purpose — it must run before any React hydration.
 */
const THEME_BOOTSTRAP = `(function(){try{var m=localStorage.getItem('cs-theme');var d=m==='dark'||((!m||m==='system')&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);}catch(e){}})();`;

export default async function RootLayout({ children }: { children: ReactNode }) {
  // A missing session (or a database that is not reachable yet) must never stop
  // the app from rendering — the shell simply renders signed out.
  let session = null;
  try {
    session = await getSession();
  } catch {
    session = null;
  }

  // The CSP in `middleware.ts` uses `'strict-dynamic'`, which makes an inline
  // script without this nonce fail to run. Next applies the nonce to its own
  // script tags from the request's CSP header; this one is ours to stamp.
  const nonce = (await headers()).get('x-nonce') ?? undefined;

  const settings = session?.settings ?? null;
  const signedIn = Boolean(session);
  const locked = Boolean(signedIn && settings?.appLockEnabled);
  const title = settings?.discreetMode ? APP.discreet.name : APP.name;
  const locale = (settings?.language as Locale | undefined) ?? 'en';

  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP }} />
      </head>
      <body>
        <ThemeProvider>
          <LocaleProvider initialLocale={locale} persist={signedIn}>
            <AppLockGate enabled={locked}>
              <AppShell title={title} signedIn={signedIn}>
                {children}
              </AppShell>
            </AppLockGate>
          </LocaleProvider>
        </ThemeProvider>
        <ServiceWorkerRegistrar />
      </body>
    </html>
  );
}
