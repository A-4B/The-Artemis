/**
 * ⚠️  EVERY diet-score rule lives here (spec §2E: "make weights configurable in
 * one config file"). Changing a number in this file changes the score, so this
 * is the single place to review when adjusting the model.
 *
 * The score is deliberately simple, rule-based and explainable. It is NOT a
 * nutritional assessment and it must never be used to encourage restriction:
 *  - there are no calorie targets and no weight-loss goals,
 *  - there is no "bad food" concept — only a gentle nudge to eat a bit more
 *    variety when most of the day came from fried or packaged snacks,
 *  - extreme low intake is handled by a caring guard that *reduces* the
 *    delight of a "good" score rather than rewarding it.
 *
 * Budget (out of 10):
 *   variety 2.5 + protein 2 + vegetables&fruit 2 + fibre/whole grains 1.5
 *   + iron/calcium 1 + ultra-processed (0.5 … -0.5) + hydration (±0.5)
 * The final total is clamped to [0, 10].
 */

export type ScoringConfig = {
  /** Hard ceiling, also used by the UI ring. */
  maxTotal: number;

  variety: {
    maxPoints: number;
    /** Food groups that count toward variety. */
    groups: string[];
    /** Groups that only apply to some diet preferences (spec: "if applicable"). */
    conditionalGroups: string[];
  };

  protein: {
    maxPoints: number;
    /** Grams of protein per kg of body weight. ICMR-NIN suggests roughly 0.8–1. */
    gPerKg: number;
    /** Used when the user has not told us their weight. */
    referenceWeightKg: number;
  };

  vegetablesAndFruit: {
    maxPoints: number;
    /** Portion target for the day. */
    portionsTarget: number;
    /** Points reserved for including at least one leafy green. */
    leafyBonusPoints: number;
  };

  fibreAndWholeGrains: {
    maxPoints: number;
    fibreTargetG: number;
    /** Share of cereal servings that should be whole grain / millet for full marks. */
    wholeGrainShareTarget: number;
  };

  ironAndCalcium: {
    maxPoints: number;
    /** Servings of iron-rich food considered a good day. */
    ironServingsTarget: number;
    /** Servings of calcium-rich food considered a good day. */
    calciumServingsTarget: number;
  };

  ultraProcessed: {
    /** Best case (few or none). */
    maxPoints: number;
    /** Worst case, i.e. how far it can drag the total down. */
    minPoints: number;
    /** Servings that are forgiven before any deduction. */
    freeServings: number;
    /** Deduction per extra serving. */
    pointsPerExtraServing: number;
  };

  hydration: {
    /** How much hydration can move the total, up or down. */
    maxAdjustment: number;
    /** Ratio of intake/target at which the adjustment is exactly zero. */
    neutralRatio: number;
  };

  /** Clamp for the final score so it always reads as "x out of 10". */
  clampMin: number;

  /** Rolling window used by the 7-day score. */
  rollingWindowDays: number;

  /**
   * Gentle low-intake guard (spec §2E). If the user's average energy intake
   * across the window falls below `kcalThreshold` we stop celebrating the score.
   */
  lowIntake: {
    kcalThreshold: number;
    minDays: number;
  };
};

export const SCORING_CONFIG: ScoringConfig = {
  maxTotal: 10,

  variety: {
    maxPoints: 2.5,
    groups: [
      'CEREALS_MILLETS',
      'PULSES_LEGUMES',
      'VEGETABLES',
      'LEAFY_GREENS',
      'FRUITS',
      'DAIRY_CURD',
      'NUTS_SEEDS',
    ],
    conditionalGroups: ['EGGS_MEAT_FISH'],
  },

  protein: {
    maxPoints: 2,
    gPerKg: 0.8,
    referenceWeightKg: 55, // ICMR-NIN 2020 reference body weight for an adult Indian woman.
  },

  vegetablesAndFruit: {
    maxPoints: 2,
    portionsTarget: 5,
    leafyBonusPoints: 0.5,
  },

  fibreAndWholeGrains: {
    maxPoints: 1.5,
    fibreTargetG: 25,
    wholeGrainShareTarget: 0.5,
  },

  ironAndCalcium: {
    maxPoints: 1,
    ironServingsTarget: 3,
    calciumServingsTarget: 2,
  },

  ultraProcessed: {
    maxPoints: 0.5,
    minPoints: -0.5,
    freeServings: 1,
    pointsPerExtraServing: 0.2,
  },

  hydration: {
    maxAdjustment: 0.5,
    neutralRatio: 0.75,
  },

  clampMin: 0,
  rollingWindowDays: 7,

  lowIntake: {
    kcalThreshold: 1000,
    minDays: 3,
  },
};

/** Convenience: the maximum reachable total, used for "x/10" displays. */
export const SCORING_MAX = SCORING_CONFIG.maxTotal;
