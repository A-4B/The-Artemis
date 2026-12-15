'use client';

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { PhasePatternRow } from '@/server/logs';
import { phaseTheme } from '@/components/ui/phase';
import { AXIS_PROPS, ChartFrame, TOOLTIP_STYLE } from './ChartFrame';

/**
 * Symptom patterns by phase (spec §2F): the average pain score the user has
 * logged in each phase. This is a description of *their own* logs, not a
 * finding — the surrounding copy says so.
 */
export function SymptomPatternChart({ rows }: { rows: PhasePatternRow[] }) {
  const logged = rows.filter((row) => row.daysLogged > 0);
  const data = logged.map((row) => ({
    phase: phaseTheme(row.phase).label,
    pain: row.averagePain,
    days: row.daysLogged,
  }));

  const summary =
    data.length === 0
      ? 'No daily logs in the last 90 days, so there is nothing to compare yet.'
      : data
          .map((row) => `${row.phase}: average pain ${row.pain} out of 10 over ${row.days} logged day(s)`)
          .join('; ');

  return (
    <ChartFrame title="Pain by phase" hint="Your logs, last 90 days" summary={summary}>
      {data.length === 0 ? (
        <div className="flex h-full items-center justify-center px-4 text-center text-sm text-ink-500 dark:text-ink-400">
          Log a few days and your patterns will appear here.
        </div>
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -22 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#ece7ff" vertical={false} />
            <XAxis dataKey="phase" {...AXIS_PROPS} />
            <YAxis domain={[0, 10]} {...AXIS_PROPS} width={40} />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Bar dataKey="pain" name="Average pain (0–10)" fill="#fb9a63" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </ChartFrame>
  );
}
