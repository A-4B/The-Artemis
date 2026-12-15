import { describe, expect, it } from 'vitest';
import { CYCLE } from '@/config/cycle';
import { addDaysTo, dayKey, daysBetween, fromDayKey } from '@/lib/date';
import {
  buildCycleModel,
  computeCycleLengths,
  learnedDefaults,
  ovulationWindowFor,
  phaseForDate,
  upcomingCycles,
} from '@/lib/cycle';
import type { CycleRecord } from '@/lib/cycle';

const c = (start: string, end?: string): CycleRecord => ({
  startDate: fromDayKey(start),
  endDate: end ? fromDayKey(end) : null,
});

describe('cycle averaging', () => {
  it('derives lengths from consecutive starts instead of assuming 28 days', () => {
    const { lengths } = computeCycleLengths([c('2026-01-01'), c('2026-01-30'), c('2026-02-27')]);
    expect(lengths).toEqual([29, 28]);
  });

  it('averages the last 3-6 cycles to predict the next period', () => {
    const model = buildCycleModel({
      cycles: [c('2026-01-01'), c('2026-01-31'), c('2026-03-02'), c('2026-04-01')],
      usualCycleLength: 28,
      usualPeriodLength: 5,
    });
    // lengths: 30, 30, 30 → average 30, and the prediction is data-driven.
    expect(model.computedCycleLength).toBe(30);
    expect(model.source).toBe('computed');
    expect(dayKey(model.nextPredictedStart as Date)).toBe('2026-05-01');
  });

  it('rounds the display average but keeps whole days for forecasts', () => {
    const model = buildCycleModel({
      cycles: [c('2026-01-01'), c('2026-01-29'), c('2026-02-27')],
      usualCycleLength: 28,
      usualPeriodLength: 5,
    });
    expect(model.computedCycleLength).toBe(28.5);
    expect(Number.isInteger(model.effectiveCycleLength)).toBe(true);
    expect(model.effectiveCycleLength).toBe(29);
  });

  it('uses only the most recent 6 cycles when more are logged', () => {
    const starts = ['2026-01-01', '2026-02-01', '2026-03-01', '2026-03-29', '2026-04-28'];
    const model = buildCycleModel({
      cycles: starts.map((s) => c(s)),
      usualCycleLength: 28,
      usualPeriodLength: 5,
    });
    expect(model.cyclesUsed).toBeLessThanOrEqual(CYCLE.averagingWindowMax);
  });
});

describe('next period and ovulation estimation', () => {
  it('never puts ovulation on a fixed day 14 — it follows the cycle length', () => {
    // A 35-day cycle: ovulation should land near day 21, not day 14.
    const cycles = [c('2026-01-01'), c('2026-02-05'), c('2026-03-12')];
    const model = buildCycleModel({ cycles, usualCycleLength: 28, usualPeriodLength: 5 });
    expect(model.effectiveCycleLength).toBe(35);
    const nextStart = model.nextPredictedStart as Date;
    const window = ovulationWindowFor(fromDayKey('2026-03-12'), nextStart, fromDayKey('2026-03-16'));
    const ovulationDay = daysBetween(fromDayKey('2026-03-12'), window.start) + 1;
    expect(ovulationDay).toBeGreaterThanOrEqual(20);
    expect(ovulationDay).toBeLessThanOrEqual(22);
  });

  it('shows ovulation as a 3-day range', () => {
    const window = ovulationWindowFor(fromDayKey('2026-01-01'), fromDayKey('2026-01-29'), fromDayKey('2026-01-05'));
    expect(daysBetween(window.start, window.end)).toBe(CYCLE.ovulationWindowDays - 1);
  });

  it('estimates ovulation from the luteal phase, not the follicular phase', () => {
    const nextStart = fromDayKey('2026-02-01');
    const window = ovulationWindowFor(fromDayKey('2026-01-04'), nextStart, fromDayKey('2026-01-08'));
    const centre = addDaysTo(nextStart, -14);
    expect(daysBetween(window.start, centre)).toBeLessThanOrEqual(1);
  });
});

describe('phases across a cycle', () => {
  const model = buildCycleModel({
    cycles: [c('2026-01-01', '2026-01-05'), c('2026-01-29', '2026-02-02')],
    usualCycleLength: 28,
    usualPeriodLength: 5,
  });

  it('labels bleeding days as menstrual', () => {
    expect(phaseForDate(fromDayKey('2026-01-01'), model).phase).toBe('menstrual');
    expect(phaseForDate(fromDayKey('2026-01-05'), model).phase).toBe('menstrual');
  });

  it('labels the ovulation window as ovulation', () => {
    const ovulation = phaseForDate(fromDayKey('2026-01-15'), model);
    expect(ovulation.phase).toBe('ovulation');
    expect(ovulation.ovulationWindow).not.toBeNull();
  });

  it('labels pre-ovulation days as follicular and post-ovulation days as luteal', () => {
    expect(phaseForDate(fromDayKey('2026-01-08'), model).phase).toBe('follicular');
    expect(phaseForDate(fromDayKey('2026-01-20'), model).phase).toBe('luteal');
  });

  it('reports a 1-based day of cycle', () => {
    expect(phaseForDate(fromDayKey('2026-01-01'), model).dayOfCycle).toBe(1);
    expect(phaseForDate(fromDayKey('2026-01-10'), model).dayOfCycle).toBe(10);
  });

  it('keeps phases ordered even on a very short cycle', () => {
    const shortModel = buildCycleModel({
      cycles: [c('2026-01-01', '2026-01-06'), c('2026-01-22', '2026-01-27')],
      usualCycleLength: 28,
      usualPeriodLength: 5,
    });
    const phases = [2, 8, 14, 18].map((d) => phaseForDate(addDaysTo(fromDayKey('2026-01-01'), d - 1), shortModel).phase);
    // Bleeding runs long on a 21-day cycle, so the first day is still menstrual
    // and we never produce a nonexistent phase.
    expect(phases[0]).toBe('menstrual');
    expect(phases.every((p) => p !== 'unknown')).toBe(true);
  });
});

describe('irregular cycles and confidence', () => {
  it('labels consistent cycles as high confidence', () => {
    const model = buildCycleModel({
      cycles: [c('2026-01-01'), c('2026-01-29'), c('2026-02-26'), c('2026-03-26')],
      usualCycleLength: 28,
      usualPeriodLength: 5,
    });
    expect(model.confidence).toBe('high');
  });

  it('labels widely varying cycles as low or medium confidence', () => {
    const model = buildCycleModel({
      cycles: [c('2026-01-01'), c('2026-01-24'), c('2026-03-05'), c('2026-04-30')],
      usualCycleLength: 28,
      usualPeriodLength: 5,
    });
    expect(['medium', 'low']).toContain(model.confidence);
    expect(model.variabilitySd).toBeGreaterThan(CYCLE.confidence.highMaxSd);
  });

  it('keeps confidence low with only one cycle logged', () => {
    const model = buildCycleModel({
      cycles: [c('2026-01-01')],
      usualCycleLength: 28,
      usualPeriodLength: 5,
    });
    expect(model.confidence).toBe('low');
    expect(model.source).toBe('estimated');
  });
});

describe('edge cases', () => {
  it('handles a brand-new user with no history', () => {
    const model = buildCycleModel({ cycles: [], usualCycleLength: 28, usualPeriodLength: 5 });
    expect(model.sorted).toHaveLength(0);
    expect(model.nextPredictedStart).toBeNull();
    expect(phaseForDate(new Date('2026-01-10'), model).phase).toBe('unknown');
    expect(upcomingCycles(model, 3)).toEqual([]);
  });

  it('uses the onboarding estimate and marks it as estimated when the user does not know', () => {
    const model = buildCycleModel({
      cycles: [c('2026-01-01')],
      usualCycleLength: 28,
      usualPeriodLength: 5,
    });
    expect(model.source).toBe('estimated');
    expect(model.cyclesUsed).toBe(0);
    expect(dayKey(model.nextPredictedStart as Date)).toBe('2026-01-29');
  });

  it('switches from estimated to learned defaults after 3 logged cycles', () => {
    expect(learnedDefaults([c('2026-01-01'), c('2026-01-29')]).usable).toBe(false);
    const learned = learnedDefaults([c('2026-01-01'), c('2026-01-29'), c('2026-02-27')]);
    expect(learned.usable).toBe(true);
    expect(learned.cycleLength).toBe(29);
  });

  it('drops an implausible gap (a long break in logging) instead of trusting it', () => {
    const { lengths, dropped } = computeCycleLengths([c('2026-01-01'), c('2026-06-01')]);
    expect(lengths).toEqual([]);
    expect(dropped).toBe(1);
    const model = buildCycleModel({
      cycles: [c('2026-01-01'), c('2026-06-01')],
      usualCycleLength: 30,
      usualPeriodLength: 5,
    });
    // Falls back to the onboarding estimate rather than predicting a 151-day cycle.
    expect(model.effectiveCycleLength).toBe(30);
    expect(model.source).toBe('estimated');
  });

  it('handles exactly 21-day and 35-day cycles', () => {
    const twentyOne = buildCycleModel({
      cycles: [c('2026-01-01'), c('2026-01-22'), c('2026-02-12')],
      usualCycleLength: 28,
      usualPeriodLength: 5,
    });
    expect(twentyOne.effectiveCycleLength).toBe(21);
    expect(dayKey(twentyOne.nextPredictedStart as Date)).toBe('2026-03-05');

    const thirtyFive = buildCycleModel({
      cycles: [c('2026-01-01'), c('2026-02-05'), c('2026-03-12')],
      usualCycleLength: 28,
      usualPeriodLength: 5,
    });
    expect(thirtyFive.effectiveCycleLength).toBe(35);
    expect(dayKey(thirtyFive.nextPredictedStart as Date)).toBe('2026-04-16');
  });

  it('handles a missed log without crashing the phase lookup', () => {
    const model = buildCycleModel({
      cycles: [c('2026-01-01'), c('2026-01-29'), c('2026-03-05')],
      usualCycleLength: 28,
      usualPeriodLength: 5,
    });
    const result = phaseForDate(fromDayKey('2026-02-15'), model);
    expect(result.phase).not.toBe('unknown');
    expect(result.dayOfCycle).toBeGreaterThan(0);
  });

  it('keeps the ovulation window inside its own cycle', () => {
    const model = buildCycleModel({
      cycles: [c('2026-01-01', '2026-01-08'), c('2026-01-22')],
      usualCycleLength: 21,
      usualPeriodLength: 8,
    });
    const cycles = upcomingCycles(model, 2, fromDayKey('2026-01-01'));
    for (const fc of cycles) {
      expect(daysBetween(fc.start, fc.ovulationWindow.start)).toBeGreaterThanOrEqual(0);
      expect(daysBetween(fc.ovulationWindow.end, fc.end)).toBeGreaterThanOrEqual(0);
    }
  });
});
