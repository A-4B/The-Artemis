'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useT } from '@/components/providers';
import { cn } from '@/components/ui';
import type { TranslationKey } from '@/lib/i18n';

const ITEMS: { href: string; key: TranslationKey; icon: string }[] = [
  { href: '/dashboard', key: 'nav.dashboard', icon: '◕' },
  { href: '/calendar', key: 'nav.calendar', icon: '▤' },
  { href: '/log', key: 'nav.log', icon: '✎' },
  { href: '/food-log', key: 'nav.food', icon: '◍' },
  { href: '/plan', key: 'nav.plan', icon: '◎' },
  { href: '/insights', key: 'nav.insights', icon: '❋' },
];

/** Thumb-reachable primary navigation for the mobile-first layout. */
export function BottomNav() {
  const pathname = usePathname();
  const t = useT();

  return (
    <nav
      aria-label="Primary"
      className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-lavender-100 bg-white/95 backdrop-blur print:hidden dark:border-ink-700 dark:bg-ink-900/95"
    >
      <ul className="mx-auto flex max-w-2xl items-stretch justify-between px-2">
        {ITEMS.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex flex-col items-center gap-0.5 px-1 py-2 text-[11px] font-medium',
                  active ? 'text-lavender-700 dark:text-lavender-200' : 'text-ink-500 dark:text-ink-400',
                )}
              >
                <span aria-hidden className="text-lg leading-none">
                  {item.icon}
                </span>
                {t(item.key)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
