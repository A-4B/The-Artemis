/** Shared domain types for the cycle engine. Pure — no framework imports. */

export type FlowIntensity = 'SPOTTING' | 'LIGHT' | 'MEDIUM' | 'HEAVY';

export interface CycleRecord {
  /** First day of bleeding. */
  startDate: Date;
  /** Last day of bleeding, if the user logged it. */
  endDate?: Date | null;
  flow?: FlowIntensity | null;
}

export type ConfidenceLevel = 'low' | 'medium' | 'high';

export type PhaseName = 'menstrual' | 'follicular' | 'ovulation' | 'luteal';

/** `unknown` is returned when there is genuinely not enough information yet. */
export type PhaseOrUnknown = PhaseName | 'unknown';

export interface CycleModel {
  /** Cycle logs sorted ascending, de-duplicated by day. */
  sorted: CycleRecord[];
  /** Lengths between consecutive period starts (n - 1 values). */
  lengths: number[];
  /** Bleeding durations where both start and end were logged. */
  periodLengths: number[];
  /** Average of `lengths` within the averaging window, or null. */
  computedCycleLength: number | null;
  computedPeriodLength: number | null;
  /** Standard deviation of the averaged cycle lengths, or null. */
  variabilitySd: number | null;
  /** "computed" once real cycles exist, otherwise the onboarding estimate. */
  source: 'computed' | 'estimated';
  /** The cycle length actually used for forecasts. */
  effectiveCycleLength: number;
  /** The period length actually used for forecasts. */
  effectivePeriodLength: number;
  /** How many completed cycles fed the average. */
  cyclesUsed: number;
  confidence: ConfidenceLevel;
  lastStart: Date | null;
  nextPredictedStart: Date | null;
}

export interface PhaseResult {
  phase: PhaseOrUnknown;
  /** 1-based day within the current cycle, or null when unknown. */
  dayOfCycle: number | null;
  cycleStart: Date | null;
  cycleEnd: Date | null;
  /** Estimated ovulation window for the cycle the date belongs to. */
  ovulationWindow: { start: Date; end: Date } | null;
  /** Cycle length used to compute the phases for this cycle. */
  cycleLengthUsed: number | null;
  /** True when the cycle length came from a prediction rather than a logged next period. */
  isPredictedCycle: boolean;
}

export interface ForecastCycle {
  start: Date;
  end: Date;
  periodEnd: Date;
  ovulationWindow: { start: Date; end: Date };
  isPredicted: boolean;
}
