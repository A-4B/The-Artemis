import { CYCLE } from '@/config/cycle';
import type { ConfidenceLevel } from './types';

/**
 * Confidence label derived from how many cycles we have and how consistent they
 * are. Spread matters more than count: three wildly different cycles are still
 * "low" (spec §2C: "confidence label based on cycle regularity").
 *
 * Kept dependency-free so it can be reasoned about (and tested) on its own.
 */
export function confidenceFrom(lengths: number[], sd: number | null): ConfidenceLevel {
  const { highMaxSd, mediumMaxSd, highMinCycles, mediumMinCycles } = CYCLE.confidence;
  if (lengths.length >= highMinCycles && sd !== null && sd <= highMaxSd) return 'high';
  if (lengths.length >= mediumMinCycles && sd !== null && sd <= mediumMaxSd) return 'medium';
  if (lengths.length >= mediumMinCycles) return 'medium';
  return 'low';
}
