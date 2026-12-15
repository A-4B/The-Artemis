'use client';

import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { HEALTH } from '@/config/health';
import { AXIS_PROPS, ChartFrame, TOOLTIP_STYLE } from './ChartFrame';

export interface CycleLengthPoint {
  /** Short label for the cycle's start date, e.g. "12 Mar". */
  label: string;
  days: number;
}

/**
 * Cycle-length history (spec §2F). The shaded band marks the commonly-cited
 * "typical" range so an unusual cycle is visible at a glance — without implying
 * that anything outside it is a problem.
 */
export function CycleLengthChart({ points }: { points: CycleLengthPoint[] }) {
  if (points.length === 0) {
    return (
      <ChartFrame
        title="Cycle length history"
        summary="No completed cycles logged yet."
        hint="Built from your own logs"
      >
        <div />
      </ChartFrame>
    );
  }

  const values = points.map((p) => p.days);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const padding = 3;

  const summary = points
    .map((point) => `${point.label}: ${point.days} days`)
    .join('; ');

  return (
    <ChartFrame
      title="Cycle length history"
      hint="Built from your own logs"
      summary={`Cycle lengths, oldest to newest — ${summary}.`}
    >
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#ece7ff" vertical={false} />
          <ReferenceArea
            y1={HEALTH.shortCycleDays}
            y2={HEALTH.longCycleDays}
            fill="#f6f4ff"
            ifOverflow="extendDomain"
          />
          <XAxis dataKey="label" {...AXIS_PROPS} />
          <YAxis domain={[min - padding, max + padding]} {...AXIS_PROPS} unit="d" width={40} />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Line
            type="monotone"
            dataKey="days"
            name="Cycle length (days)"
            stroke="#7f63d6"
            strokeWidth={2}
            dot={{ r: 3, fill: '#7f63d6' }}
            activeDot={{ r: 5 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}
