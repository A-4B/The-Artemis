import type { Phase } from '@/config/cycle';
import type { DietScoreResult, ScoreComponent } from './types';

/**
 * Gentle, non-prescriptive phase suggestions (spec §2E). Worded as "may help",
 * never as a claim. These are wellness prompts, not medical advice.
 */
export const PHASE_SUGGESTION: Record<Phase, string> = {
  menstrual:
    'During your period, iron-rich foods with a little vitamin C may help — think palak, rajma, chana or dates with a squeeze of lemon — along with warm, hydrating meals.',
  follicular:
    'In the follicular phase, protein, fresh vegetables and fermented foods like curd or idli may help you make the most of rising energy.',
  ovulation: 'Around ovulation, fibre, fruit and plenty of water may help you feel your best.',
  luteal:
    'In the luteal phase, complex carbs and magnesium-rich foods (nuts, seeds, bananas) may help. Easing off extra salt and caffeine may help if you feel bloated.',
};

/** One kind, specific suggestion per score component. */
const COMPONENT_TIP: Record<string, string> = {
  variety:
    'Adding one food group you have not had yet today — a katori of dal or curd at dinner is an easy one — lifts variety the most.',
  protein: 'A katori of dal, curd, sprouts, paneer or an egg is a simple way to raise protein.',
  vegetablesAndFruit: 'A fruit with your evening snack and one extra sabzi would move this the most.',
  fibreAndWholeGrains: 'Swapping one refined item for a millet, whole-wheat or brown-rice version adds fibre.',
  ironAndCalcium:
    'Ragi, til (sesame), a little jaggery, curd and leafy greens are everyday ways to lift iron and calcium.',
  ultraProcessed:
    'Nothing to fix here — if there was a lot of fried or packaged food today, just balance it rather than cut it out.',
  hydration: 'Keeping a bottle within reach and sipping through the day makes the water goal feel easy.',
};

/** How much room a component has left, relative to its maximum. */
function gap(component: ScoreComponent): number {
  if (component.maxPoints <= 0) return 0;
  return (component.maxPoints - component.points) / component.maxPoints;
}

/**
 * 2–3 specific, kind, actionable tips (spec §2E). We pick the components with the
 * most room for improvement, then add the phase suggestion.
 */
export function tipsFor(result: DietScoreResult, phase?: Phase | 'unknown'): string[] {
  if (result.flags.emptyDay) {
    const base = ['Nothing logged yet — add a meal and your score will start to take shape.'];
    if (phase && phase !== 'unknown') base.push(PHASE_SUGGESTION[phase]);
    return base;
  }

  // Rank every component that has a tip by how much room it has left. We prefer
  // the ones with a clear gap, but always top up to two so a mostly-balanced day
  // still gets specific guidance instead of a single line.
  const ranked = [...result.components]
    .filter((c) => COMPONENT_TIP[c.key])
    .sort((a, b) => gap(b) - gap(a));
  const hasClearGap = ranked.some((c) => gap(c) > 0.15);
  const rankedTips = (hasClearGap ? ranked.slice(0, 2) : []).map((c) => COMPONENT_TIP[c.key]);

  const tips = [...rankedTips];
  if (phase && phase !== 'unknown') tips.push(PHASE_SUGGESTION[phase]);

  if (tips.length === 0) {
    tips.push('This looks like a varied, balanced day. Keep doing what works for you.');
    if (phase && phase !== 'unknown') tips.push(PHASE_SUGGESTION[phase]);
  }
  return tips.slice(0, 3);
}

/**
 * The caring message shown instead of praise when intake has been very low for
 * several days (spec §2E). This must never be replaced with a celebratory tone.
 */
export const LOW_INTAKE_MESSAGE =
  'It looks like you have been eating very little over the last few days. Your body needs enough fuel — please be kind to yourself, and consider talking to a doctor or a dietitian.';

/** Encouraging closing line shown under the breakdown. */
export const ENCOURAGEMENT =
  'Every day is a fresh start. There is no perfect score to chase — only small changes that feel doable.';
