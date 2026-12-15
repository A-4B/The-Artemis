/**
 * App-wide constants. Single source of truth for names, defaults and locales.
 * Deliberately has no I/O so it can be imported from tests and the client.
 */

export const APP = {
  /** Neutral internal name. */
  name: 'CycleSense',
  tagline: 'Gentle cycle tracking and a kind look at your daily diet.',
  /** Discreet mode swaps both name and notification copy (spec §3). */
  discreet: {
    name: 'Daily Notes',
    tagline: 'A simple daily journal.',
    notificationTitle: 'Daily Notes',
    notificationBody: 'Time for your daily check-in.',
  },
  policyVersion: '2026-11-1',
  /** Minimum age enforced at signup (spec §2A: 13+ only). */
  minAge: 13,
} as const;

export const DEFAULTS = {
  /** Used when the user answers "I don't know" during onboarding. */
  estimatedCycleLength: 28,
  estimatedPeriodLength: 5,
  /** Hydration target is adjustable per user (spec §2E). */
  waterTargetMl: 2500,
  /** ICMR-NIN suggests ~0.8–1 g protein per kg body weight. */
  proteinTargetGPerKg: 0.8,
} as const;

export const LOCALES = ['en', 'hi', 'bn'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';

export const ALERT_DISCLAIMER =
  'Predictions are estimates. This app is not a contraceptive or a medical device.';

export const SCORE_DISCLAIMER =
  'This score is a general wellness estimate based on the ICMR-NIN Dietary Guidelines for Indians. It is not medical or nutritional advice.';
