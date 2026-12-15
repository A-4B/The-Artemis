/**
 * Thresholds for the "consider talking to a doctor" soft banner (spec §2D).
 *
 * These are *not* diagnostic criteria and the app must never name a condition
 * (no PCOS/PCOD, no endometriosis). Each rule produces a gentle suggestion only.
 *
 * Sources for the general guidance: WHO / ACOG public patient information on
 * what is commonly considered a typical range. Thresholds are also exposed in
 * one place so they can be reviewed or adjusted without touching UI code.
 */

export const HEALTH = {
  /** Cycles repeatedly shorter than this → suggest a check-in. */
  shortCycleDays: 21,
  /** Cycles repeatedly longer than this → suggest a check-in. */
  longCycleDays: 35,
  /** How many recent cycles must cross the bound before we speak up. */
  repeatedCycleCount: 2,

  /** Bleeding that lasts longer than this. */
  longBleedingDays: 7,

  /** Self-reported saturation: soaking through in 1–2 hours counts as very heavy. */
  heavyFlowHoursPerPad: 2,

  /** No period for this many days (and not pregnant) → suggest a check-in. */
  amenorrheaDays: 90,

  /** Pain score (0–10) at or above this, repeated, that disrupts daily life. */
  severePainLevel: 8,
  severePainOccurrences: 3,
} as const;

/** The single disclaimer attached to every insight surface. */
export const INSIGHT_NOTE =
  'These are general patterns, not a diagnosis. Only a doctor can assess your health.';
