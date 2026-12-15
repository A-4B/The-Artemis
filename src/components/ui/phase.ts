import type { PhaseOrUnknown } from '@/lib/cycle';

/**
 * One place that maps a cycle phase to its colour treatment, so the calendar,
 * dashboard, phase cards and insights all agree (spec §2C colour-coded calendar).
 */
export interface PhaseTheme {
  label: string;
  /** Solid dot / swatch. */
  dot: string;
  /** Soft pill / card background. */
  pill: string;
  /** Calendar cell background. */
  cell: string;
  /** Calendar cell text. */
  cellText: string;
}

export const PHASE_THEME: Record<PhaseOrUnknown, PhaseTheme> = {
  menstrual: {
    label: 'Menstrual',
    dot: 'bg-peach-400',
    pill: 'bg-peach-100 text-peach-900 dark:bg-peach-900/50 dark:text-peach-50',
    cell: 'bg-peach-200 dark:bg-peach-900/60',
    cellText: 'text-peach-900 dark:text-peach-50',
  },
  follicular: {
    label: 'Follicular',
    dot: 'bg-sage-400',
    pill: 'bg-sage-100 text-sage-900 dark:bg-sage-900/50 dark:text-sage-50',
    cell: 'bg-sage-200 dark:bg-sage-900/60',
    cellText: 'text-sage-900 dark:text-sage-50',
  },
  ovulation: {
    label: 'Ovulation',
    dot: 'bg-lavender-500',
    pill: 'bg-lavender-200 text-lavender-900 dark:bg-lavender-900 dark:text-lavender-50',
    cell: 'bg-lavender-300 dark:bg-lavender-800',
    cellText: 'text-lavender-900 dark:text-lavender-50',
  },
  luteal: {
    label: 'Luteal',
    dot: 'bg-lavender-300',
    pill: 'bg-lavender-100 text-lavender-800 dark:bg-lavender-900/60 dark:text-lavender-100',
    cell: 'bg-lavender-100 dark:bg-lavender-900/70',
    cellText: 'text-lavender-900 dark:text-lavender-50',
  },
  unknown: {
    label: 'Not enough data yet',
    dot: 'bg-ink-400',
    pill: 'bg-ink-50 text-ink-500 dark:bg-ink-700 dark:text-ink-50',
    cell: 'bg-ink-50 dark:bg-ink-700',
    cellText: 'text-ink-500 dark:text-ink-50',
  },
};

export const PHASE_ORDER: PhaseOrUnknown[] = ['menstrual', 'follicular', 'ovulation', 'luteal'];

export function phaseTheme(phase: PhaseOrUnknown): PhaseTheme {
  return PHASE_THEME[phase] ?? PHASE_THEME.unknown;
}
