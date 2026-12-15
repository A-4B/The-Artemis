'use client';

import { useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SCORING_MAX } from '@/config/scoring';
import { Chip } from '@/components/ui';
import { AXIS_PROPS, ChartFrame, TOOLTIP_STYLE } from './ChartFrame';

export interface DietTrendPoint {
  /** Day key, `YYYY-MM-DD`. */
  date: string;
  total: number;
  calories: number;
}

const WINDOWS = [7, 30, 90] as const;

function shortLabel(dayKey: string): string {
  const [, month, day] = dayKey.split('-');
  return `${Number(day)}/${Number(month)}`;
}

/**
 * The diet-score trend (spec §2F). Days with nothing logged are simply absent
 * from the series rather than plotted as zero — an unlogged day is not a bad
 * day, and the chart must never suggest otherwise.
 */
export function DietTrendChart({ points, window }: { points: DietTrendPoint[]; window?: number }) {
  const [days, setDays] = useState<number>(window ?? 30);
  const slice = points.slice(-days);
  const scored = slice.filter((point) => point.calories > 0);

  const average =
    scored.length === 0
      ? null
      : Math.round((scored.reduce((sum, point) => sum + point.total, 0) / scored.length) * 10) / 10;

  const data = slice.map((point) => ({ ...point, label: shortLabel(point.date) }));

  return (
    <ChartFrame
      title="Diet score trend"
      hint={
        <span className="inline-flex gap-1">
          {WINDOWS.map((option) => (
            <Chip key={option} selected={days === option} onClick={() => setDays(option)}>
              {option}d
            </Chip>
          ))}
        </span>
      }
      summary={
        average === null
          ? `No scored days in the last ${days} days.`
          : `Average score ${average} out of ${SCORING_MAX} across ${scored.length} logged day(s) in the last ${days} days.`
      }
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -22 }}>
          <defs>
            <linearGradient id="dietTrendFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#9d82ea" stopOpacity={0.5} />
              <stop offset="100%" stopColor="#9d82ea" stopOpacity={0.05} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#ece7ff" vertical={false} />
          <XAxis dataKey="label" {...AXIS_PROPS} interval="preserveStartEnd" minTickGap={24} />
          <YAxis domain={[0, SCORING_MAX]} {...AXIS_PROPS} width={40} />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Area
            type="monotone"
            dataKey="total"
            name={`Score out of ${SCORING_MAX}`}
            stroke="#7f63d6"
            strokeWidth={2}
            fill="url(#dietTrendFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}
