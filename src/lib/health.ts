import { HEALTH } from '@/config/health';

/**
 * Gentle health-alert rules (spec §2D).
 *
 * ⚠️  These NEVER name a condition. Each rule only produces a soft suggestion to
 * consider talking to a doctor. They are pure functions of the user's own logs,
 * so they can be reasoned about and tested without a database.
 */

export interface HealthAlert {
  id: string;
  title: string;
  body: string;
}

export interface HealthInputs {
  /** Completed cycle lengths, oldest → newest. */
  cycleLengths: number[];
  /** Bleeding durations, only where the user logged both a start and an end. */
  periodLengths: number[];
  /** Days since the most recent logged period start, or null with no history. */
  daysSinceLastPeriod: number | null;
  /** Recent daily pain scores (0–10). */
  recentPainLevels: number[];
  /** Days in the recent window logged as heavy flow. */
  recentHeavyFlowDays: number;
}

const ALERT_COPY = {
  short: {
    id: 'short-cycles',
    title: 'Your cycles have been on the shorter side',
    body: `Your last few cycles were shorter than ${HEALTH.shortCycleDays} days. That is not automatically a problem — stress, travel and many everyday things can shift a cycle — but it is worth mentioning to a doctor if it keeps happening.`,
  },
  long: {
    id: 'long-cycles',
    title: 'Your cycles have been on the longer side',
    body: `Your last few cycles were longer than ${HEALTH.longCycleDays} days. This can happen for all sorts of reasons, and it is worth a chat with a doctor if it continues.`,
  },
  longBleeding: {
    id: 'long-bleeding',
    title: 'A period lasted more than a week',
    body: `One of your logged periods ran longer than ${HEALTH.longBleedingDays} days. If that happens again, it may be worth checking in with a doctor.`,
  },
  heavyFlow: {
    id: 'heavy-flow',
    title: 'Some heavy bleeding days logged',
    body: 'You have logged several days of heavy flow recently. If you are soaking through protection every hour or two, that is a good reason to see a doctor.',
  },
  amenorrhea: {
    id: 'no-recent-period',
    title: 'No period logged for a while',
    body: `It has been over ${HEALTH.amenorrheaDays} days since your last logged period. There are many possible reasons (including pregnancy) and a doctor can help you understand what is going on.`,
  },
  severePain: {
    id: 'severe-pain',
    title: 'Pain that has been hard to manage',
    body: 'You have logged severe pain on several days. Period pain should not stop you living your life — a doctor can help you find something that works.',
  },
} as const;

export function evaluateHealthAlerts(inputs: HealthInputs): HealthAlert[] {
  const alerts: HealthAlert[] = [];
  const { repeatedCycleCount, shortCycleDays, longCycleDays } = HEALTH;
  const recent = inputs.cycleLengths.slice(-repeatedCycleCount);

  if (recent.length === repeatedCycleCount && recent.every((length) => length < shortCycleDays)) {
    alerts.push(ALERT_COPY.short);
  }
  if (recent.length === repeatedCycleCount && recent.every((length) => length > longCycleDays)) {
    alerts.push(ALERT_COPY.long);
  }
  if (inputs.periodLengths.some((length) => length > HEALTH.longBleedingDays)) {
    alerts.push(ALERT_COPY.longBleeding);
  }
  if (inputs.recentHeavyFlowDays >= 4) {
    alerts.push(ALERT_COPY.heavyFlow);
  }
  if (
    inputs.daysSinceLastPeriod !== null &&
    inputs.daysSinceLastPeriod >= HEALTH.amenorrheaDays
  ) {
    alerts.push(ALERT_COPY.amenorrhea);
  }
  if (
    inputs.recentPainLevels.filter((level) => level >= HEALTH.severePainLevel).length >=
    HEALTH.severePainOccurrences
  ) {
    alerts.push(ALERT_COPY.severePain);
  }

  return alerts;
}
