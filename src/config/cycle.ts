/**
 * Cycle-prediction configuration.
 *
 * Deliberately NOT a hardcoded 28-day cycle and NOT "ovulation on day 14"
 * (spec §2C). Everything here is a *range* or a tunable, and the prediction code
 * derives values from the user's own logs wherever possible.
 */

export const CYCLE = {
  /** Luteal phase is commonly ~12–16 days; ovulation is estimated backwards. */
  lutealMinDays: 12,
  lutealMaxDays: 16,
  /** Width of the estimated ovulation window, centred on the estimate. */
  ovulationWindowDays: 3,

  /** How many recent COMPLETED cycles feed the next-period average (spec §2C: 3–6). */
  averagingWindowMin: 3,
  averagingWindowMax: 6,

  /** Physical bounds for a plausible cycle length, used only to reject typos. */
  plausibleCycleMin: 15,
  plausibleCycleMax: 90,
  plausiblePeriodMin: 1,
  plausiblePeriodMax: 15,

  /** Cycle length sampling for the calendar look-ahead. */
  forecastCycles: 12,

  /** After this many logged cycles, estimated onboarding defaults are replaced. */
  cyclesBeforeLearnedDefaults: 3,

  /** Regularity is judged by standard deviation of recent cycle lengths (in days). */
  confidence: {
    /** sd <= this → the cycles are considered consistent. */
    highMaxSd: 2,
    /** sd <= this → medium; above it → low. */
    mediumMaxSd: 5,
    /** Also require at least this many completed cycles for a "high" label. */
    highMinCycles: 3,
    mediumMinCycles: 2,
  },
} as const;

/** Phase identity used across the calendar, dashboard and tips. */
export const PHASES = ['menstrual', 'follicular', 'ovulation', 'luteal'] as const;
export type Phase = (typeof PHASES)[number];

export type ConfidenceLevel = 'low' | 'medium' | 'high';

/** Plain-language, non-clinical phase explanations (spec §2C). */
export const PHASE_INFO: Record<
  Phase,
  { label: string; whatHappens: string; whatManyFeel: string; accent: string }
> = {
  menstrual: {
    label: 'Menstrual',
    whatHappens:
      'The lining built up last cycle is shedding. Hormone levels are at their lowest, which is why this is often a lower-energy stretch.',
    whatManyFeel:
      'Some people feel tired or crampy, and many reach for warm, comforting food. Rest and iron-rich meals may help.',
    accent: 'peach',
  },
  follicular: {
    label: 'Follicular',
    whatHappens:
      'The body is preparing an egg to be released and rebuilding the lining. Energy often starts to climb.',
    whatManyFeel:
      'A lot of people notice steadier mood and more energy here. Protein and fresh vegetables may help you make the most of it.',
    accent: 'sage',
  },
  ovulation: {
    label: 'Ovulation',
    whatHappens:
      'An egg is estimated to be released somewhere in this window. This is only an estimate — it is not a reliable basis for contraception.',
    whatManyFeel:
      'Energy is often at its peak for many people. Some notice a twinge or clearer skin; others notice nothing at all.',
    accent: 'lavender',
  },
  luteal: {
    label: 'Luteal',
    whatHappens:
      'The body is preparing for a possible pregnancy. If it does not happen, hormones begin to dip, and the next period is on the way.',
    whatManyFeel:
      'Cravings, bloating or a shorter fuse are common. Complex carbs and magnesium-rich foods may feel supportive.',
    accent: 'lavender',
  },
};
