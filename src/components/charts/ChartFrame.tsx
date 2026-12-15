'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Card, SectionTitle } from '@/components/ui';

/**
 * Shared chrome for the dashboard charts.
 *
 * Recharts measures the DOM to size itself, so the chart is only rendered after
 * mount. The server-rendered fallback is a fixed-height placeholder, which keeps
 * the layout stable and avoids a hydration mismatch. The chart canvas itself is
 * `aria-hidden` because every chart is paired with a plain-text `summary` that
 * carries the same information for screen readers.
 */
export function ChartFrame({
  title,
  hint,
  summary,
  height = 224,
  children,
}: {
  title: ReactNode;
  hint?: ReactNode;
  summary: string;
  height?: number;
  children: ReactNode;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <Card>
      <SectionTitle hint={hint}>{title}</SectionTitle>
      <p className="sr-only">{summary}</p>
      <div style={{ height }} className="w-full">
        {mounted ? (
          <div aria-hidden className="h-full w-full">
            {children}
          </div>
        ) : null}
      </div>
    </Card>
  );
}

/** Consistent axis + tooltip styling so all three charts look like a set. */
export const AXIS_PROPS = {
  stroke: '#8b8b98',
  fontSize: 11,
  tickLine: false,
  axisLine: false,
} as const;

export const TOOLTIP_STYLE = {
  borderRadius: 12,
  border: '1px solid #d9d0ff',
  fontSize: 12,
  padding: '6px 10px',
} as const;
