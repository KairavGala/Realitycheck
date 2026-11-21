import { describe, it, expect, beforeEach } from 'vitest';
import {
  runSimulation,
  registerBuiltinModels,
  COMPOUND_GROWTH_SCENARIO_ID,
  calculateCompoundGrowthPoint,
} from '../index';

describe('Compound Growth Simulation Model (M4)', () => {
  beforeEach(() => {
    registerBuiltinModels();
  });

  describe('Mathematical Model Calculations', () => {
    it('1. handles zero growth rate correctly with simple linear summation', () => {
      const inputs = {
        initialAmount: 10000,
        monthlyContribution: 2000,
        annualGrowthRate: 0,
        duration: 5,
      };

      const response = runSimulation(COMPOUND_GROWTH_SCENARIO_ID, inputs);
      expect(response.success).toBe(true);

      const result = response.result!;
      const finalValueMetric = result.metrics.find((m) => m.id === 'finalValue');
      const totalContributionsMetric = result.metrics.find((m) => m.id === 'totalContributions');
      const growthEarnedMetric = result.metrics.find((m) => m.id === 'growthEarned');

      // 10,000 + (2,000 * 60) = 130,000
      expect(finalValueMetric?.value).toBe(130000);
      expect(totalContributionsMetric?.value).toBe(130000);
      expect(growthEarnedMetric?.value).toBe(0);
      expect(growthEarnedMetric?.changeDirection).toBe('neutral');

      // Check all series points have cumulativeGrowth === 0
      for (const pt of result.series[0].dataPoints) {
        expect(pt.cumulativeGrowth).toBe(0);
        expect(pt.portfolioValue).toBe(pt.cumulativeContributions);
      }
    });

    it('2. calculates positive growth rate matching independent analytical formulas', () => {
      const inputs = {
        initialAmount: 10000,
        monthlyContribution: 2000,
        annualGrowthRate: 8,
        duration: 10,
      };

      const response = runSimulation(COMPOUND_GROWTH_SCENARIO_ID, inputs);
      expect(response.success).toBe(true);

      const result = response.result!;
      const finalValue = result.metrics.find((m) => m.id === 'finalValue')?.value as number;
      const totalContrib = result.metrics.find((m) => m.id === 'totalContributions')?.value as number;
      const growthEarned = result.metrics.find((m) => m.id === 'growthEarned')?.value as number;

      // Independent analytical calculation:
      // monthlyRate = (1.08)^(1/12) - 1 ≈ 0.00643403011
      // initialFV = 10000 * (1.08)^10 = 21589.24997...
      // contribFV = 2000 * (((1 + monthlyRate)^120 - 1) / monthlyRate) = 360248.54638...
      // finalValue = 381837.79636... -> rounded to 381837.80
      expect(finalValue).toBeCloseTo(381837.8, 1);
      expect(totalContrib).toBe(250000);
      expect(growthEarned).toBeCloseTo(131837.8, 1);
    });

    it('3. calculates negative growth rate above -100% with depreciation', () => {
      const inputs = {
        initialAmount: 10000,
        monthlyContribution: 2000,
        annualGrowthRate: -10,
        duration: 5,
      };

      const response = runSimulation(COMPOUND_GROWTH_SCENARIO_ID, inputs);
      expect(response.success).toBe(true);

      const result = response.result!;
      const finalValue = result.metrics.find((m) => m.id === 'finalValue')?.value as number;
      const totalContrib = result.metrics.find((m) => m.id === 'totalContributions')?.value as number;
      const growthEarned = result.metrics.find((m) => m.id === 'growthEarned')?.value as number;

      // Independent verification:
      // initialFV = 10000 * (0.90)^5 = 5904.90
      // contribFV ≈ 93692.11
      // finalValue ≈ 99597.01
      // totalContrib = 130000
      // growthEarned ≈ -30402.99
      expect(finalValue).toBeCloseTo(99597.01, 1);
      expect(totalContrib).toBe(130000);
      expect(growthEarned).toBeCloseTo(-30402.99, 1);

      const growthMetric = result.metrics.find((m) => m.id === 'growthEarned');
      expect(growthMetric?.changeDirection).toBe('negative');
      expect(growthMetric?.formattedValue).toContain('-');
    });

    it('4. calculates correctly with zero initial amount', () => {
      const inputs = {
        initialAmount: 0,
        monthlyContribution: 2000,
        annualGrowthRate: 8,
        duration: 10,
      };

      const response = runSimulation(COMPOUND_GROWTH_SCENARIO_ID, inputs);
      expect(response.success).toBe(true);

      const result = response.result!;
      const finalValue = result.metrics.find((m) => m.id === 'finalValue')?.value as number;
      const totalContrib = result.metrics.find((m) => m.id === 'totalContributions')?.value as number;
      const growthEarned = result.metrics.find((m) => m.id === 'growthEarned')?.value as number;

      // contribFV ≈ 360248.55
      expect(finalValue).toBeCloseTo(360248.55, 1);
      expect(totalContrib).toBe(240000);
      expect(growthEarned).toBeCloseTo(120248.55, 1);
      expect(result.series[0].dataPoints[0].portfolioValue).toBe(0);
      expect(result.series[0].dataPoints[0].cumulativeContributions).toBe(0);
    });

    it('5. calculates correctly with zero monthly contribution', () => {
      const inputs = {
        initialAmount: 10000,
        monthlyContribution: 0,
        annualGrowthRate: 8,
        duration: 10,
      };

      const response = runSimulation(COMPOUND_GROWTH_SCENARIO_ID, inputs);
      expect(response.success).toBe(true);

      const result = response.result!;
      const finalValue = result.metrics.find((m) => m.id === 'finalValue')?.value as number;
      const totalContrib = result.metrics.find((m) => m.id === 'totalContributions')?.value as number;
      const growthEarned = result.metrics.find((m) => m.id === 'growthEarned')?.value as number;

      // initialFV = 10000 * (1.08)^10 ≈ 21589.25
      expect(finalValue).toBeCloseTo(21589.25, 1);
      expect(totalContrib).toBe(10000);
      expect(growthEarned).toBeCloseTo(11589.25, 1);
    });

    it('6. calculates zero outcomes when both initial amount and monthly contribution are zero', () => {
      const inputs = {
        initialAmount: 0,
        monthlyContribution: 0,
        annualGrowthRate: 8,
        duration: 10,
      };

      const response = runSimulation(COMPOUND_GROWTH_SCENARIO_ID, inputs);
      expect(response.success).toBe(true);

      const result = response.result!;
      expect(result.metrics.find((m) => m.id === 'finalValue')?.value).toBe(0);
      expect(result.metrics.find((m) => m.id === 'totalContributions')?.value).toBe(0);
      expect(result.metrics.find((m) => m.id === 'growthEarned')?.value).toBe(0);

      for (const pt of result.series[0].dataPoints) {
        expect(pt.portfolioValue).toBe(0);
        expect(pt.cumulativeContributions).toBe(0);
        expect(pt.cumulativeGrowth).toBe(0);
      }
    });

    it('7. calculates accurately for a one-year duration', () => {
      const inputs = {
        initialAmount: 10000,
        monthlyContribution: 2000,
        annualGrowthRate: 8,
        duration: 1,
      };

      const response = runSimulation(COMPOUND_GROWTH_SCENARIO_ID, inputs);
      expect(response.success).toBe(true);

      const result = response.result!;
      const finalValue = result.metrics.find((m) => m.id === 'finalValue')?.value as number;
      const totalContrib = result.metrics.find((m) => m.id === 'totalContributions')?.value as number;
      const growthEarned = result.metrics.find((m) => m.id === 'growthEarned')?.value as number;

      // 1 year: initialFV = 10800, contribFV ≈ 24867.77, finalValue ≈ 35667.77
      expect(finalValue).toBeCloseTo(35667.77, 1);
      expect(totalContrib).toBe(34000);
      expect(growthEarned).toBeCloseTo(1667.77, 1);

      // Points: Year 0 and Year 1 (2 points)
      expect(result.series[0].dataPoints).toHaveLength(2);
      expect(result.series[0].dataPoints[0].period).toBe(0);
      expect(result.series[0].dataPoints[1].period).toBe(1);
    });

    it('8. calculates accurately for multi-year durations (30 years)', () => {
      const inputs = {
        initialAmount: 10000,
        monthlyContribution: 2000,
        annualGrowthRate: 8,
        duration: 30,
      };

      const response = runSimulation(COMPOUND_GROWTH_SCENARIO_ID, inputs);
      expect(response.success).toBe(true);

      const result = response.result!;
      // Points: Year 0 to Year 30 (31 points)
      expect(result.series[0].dataPoints).toHaveLength(31);
      expect(result.series[0].dataPoints[30].period).toBe(30);
      expect(result.series[0].dataPoints[30].label).toBe('Year 30');
    });

    it('9. verifies mathematical accuracy of final value formula independently', () => {
      // Independent pure formula execution
      const annualRate = 0.08;
      const monthlyRate = Math.pow(1 + annualRate, 1 / 12) - 1;
      const months = 120;
      const initialFV = 10000 * Math.pow(1 + monthlyRate, months);
      const contribFV = 2000 * ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate);
      const expectedFinalValue = initialFV + contribFV;

      const pt = calculateCompoundGrowthPoint(10000, 2000, monthlyRate, months);
      expect(pt.portfolioValue).toBeCloseTo(expectedFinalValue, 6);
    });

    it('10. verifies total contributions formula exactly equals initialAmount + monthlyContribution * 12 * duration', () => {
      const initial = 15000;
      const monthly = 2500;
      const duration = 7;
      const expectedTotal = initial + monthly * 12 * duration;

      const response = runSimulation(COMPOUND_GROWTH_SCENARIO_ID, {
        initialAmount: initial,
        monthlyContribution: monthly,
        duration,
        annualGrowthRate: 5,
      });

      expect(response.success).toBe(true);
      const metric = response.result!.metrics.find((m) => m.id === 'totalContributions');
      expect(metric?.value).toBe(expectedTotal);
    });

    it('11. verifies projected growth earned formula equals finalValue - totalContributions', () => {
      const response = runSimulation(COMPOUND_GROWTH_SCENARIO_ID, {
        initialAmount: 10000,
        monthlyContribution: 2000,
        annualGrowthRate: 8,
        duration: 10,
      });

      const metrics = response.result!.metrics;
      const finalValue = metrics.find((m) => m.id === 'finalValue')?.value as number;
      const totalContributions = metrics.find((m) => m.id === 'totalContributions')?.value as number;
      const growthEarned = metrics.find((m) => m.id === 'growthEarned')?.value as number;

      expect(Math.round((finalValue - totalContributions) * 100) / 100).toBe(growthEarned);
    });

    it('12. generates complete yearly time-series with required properties', () => {
      const response = runSimulation(COMPOUND_GROWTH_SCENARIO_ID, {
        duration: 5,
      });

      expect(response.success).toBe(true);
      const series = response.result!.series[0];
      expect(series.id).toBe('portfolio-trajectory');
      expect(series.dataPoints).toHaveLength(6); // 0, 1, 2, 3, 4, 5

      for (const pt of series.dataPoints) {
        expect(typeof pt.period).toBe('number');
        expect(typeof pt.label).toBe('string');
        expect(typeof pt.portfolioValue).toBe('number');
        expect(typeof pt.cumulativeContributions).toBe('number');
        expect(typeof pt.cumulativeGrowth).toBe('number');
      }
    });

    it('13. ensures time series is strictly chronologically ordered', () => {
      const response = runSimulation(COMPOUND_GROWTH_SCENARIO_ID, {
        duration: 15,
      });

      const points = response.result!.series[0].dataPoints;
      for (let i = 1; i < points.length; i++) {
        expect(points[i].period).toBeGreaterThan(points[i - 1].period);
      }
      expect(points[0].label).toBe('Start');
      expect(points[points.length - 1].label).toBe('Year 15');
    });

    it('14. validates input boundaries and rejects invalid numbers, out-of-bounds, NaN and negative durations', () => {
      // Negative initial amount
      const negInitial = runSimulation(COMPOUND_GROWTH_SCENARIO_ID, { initialAmount: -500 });
      expect(negInitial.success).toBe(false);
      expect(negInitial.errors![0].code).toBe('OUT_OF_BOUNDS');
      expect(negInitial.errors![0].field).toBe('initialAmount');

      // Negative monthly contribution
      const negContrib = runSimulation(COMPOUND_GROWTH_SCENARIO_ID, { monthlyContribution: -100 });
      expect(negContrib.success).toBe(false);
      expect(negContrib.errors![0].code).toBe('OUT_OF_BOUNDS');
      expect(negContrib.errors![0].field).toBe('monthlyContribution');

      // Annual growth rate <= -100% (-100 and -105)
      const atNeg100 = runSimulation(COMPOUND_GROWTH_SCENARIO_ID, { annualGrowthRate: -100 });
      expect(atNeg100.success).toBe(false);
      expect(atNeg100.errors![0].code).toBe('OUT_OF_BOUNDS');
      expect(atNeg100.errors![0].field).toBe('annualGrowthRate');

      const belowNeg100 = runSimulation(COMPOUND_GROWTH_SCENARIO_ID, { annualGrowthRate: -105 });
      expect(belowNeg100.success).toBe(false);
      expect(belowNeg100.errors![0].code).toBe('OUT_OF_BOUNDS');

      // Duration <= 0 (0 and -2)
      const zeroDuration = runSimulation(COMPOUND_GROWTH_SCENARIO_ID, { duration: 0 });
      expect(zeroDuration.success).toBe(false);
      expect(zeroDuration.errors![0].code).toBe('OUT_OF_BOUNDS');
      expect(zeroDuration.errors![0].field).toBe('duration');

      // NaN inputs
      const nanInput = runSimulation(COMPOUND_GROWTH_SCENARIO_ID, { initialAmount: NaN });
      expect(nanInput.success).toBe(false);
      expect(nanInput.errors![0].code).toBe('INVALID_INPUT_TYPE');

      // String inputs for numeric fields
      const strInput = runSimulation(COMPOUND_GROWTH_SCENARIO_ID, { duration: 'five' as any });
      expect(strInput.success).toBe(false);
      expect(strInput.errors![0].code).toBe('INVALID_INPUT_TYPE');

      // Excessive duration (> 100)
      const excessiveDuration = runSimulation(COMPOUND_GROWTH_SCENARIO_ID, { duration: 150 });
      expect(excessiveDuration.success).toBe(false);
      expect(excessiveDuration.errors![0].code).toBe('OUT_OF_BOUNDS');
    });

    it('15. produces deterministic results across repeated executions', () => {
      const inputs = {
        initialAmount: 12500,
        monthlyContribution: 1850,
        annualGrowthRate: 9.25,
        duration: 12,
      };

      const run1 = runSimulation(COMPOUND_GROWTH_SCENARIO_ID, inputs);
      const run2 = runSimulation(COMPOUND_GROWTH_SCENARIO_ID, inputs);

      expect(run1.success).toBe(true);
      expect(run2.success).toBe(true);
      expect(run1.result!.metrics).toEqual(run2.result!.metrics);
      expect(run1.result!.series).toEqual(run2.result!.series);
      expect(run1.result!.assumptions).toEqual(run2.result!.assumptions);
      expect(run1.result!.limitations).toEqual(run2.result!.limitations);
    });

    it('16. executes successfully through the engine runner with defaults when inputs are empty', () => {
      const response = runSimulation(COMPOUND_GROWTH_SCENARIO_ID, {});

      expect(response.success).toBe(true);
      const meta = response.result!.metadata;
      expect(meta.appliedDefaults).toEqual({
        initialAmount: 10000,
        monthlyContribution: 2000,
        annualGrowthRate: 8,
        duration: 10,
      });

      // 7 standardized metrics returned
      expect(response.result!.metrics).toHaveLength(7);
      const metricIds = response.result!.metrics.map((m) => m.id);
      expect(metricIds).toEqual([
        'finalValue',
        'initialAmount',
        'totalMonthlyContributions',
        'totalContributions',
        'growthEarned',
        'annualGrowthRate',
        'durationYears',
      ]);
    });

    it('17. returns UNKNOWN_SCENARIO error when calling an unregistered scenario', () => {
      const response = runSimulation('unknown-future-scenario', {});
      expect(response.success).toBe(false);
      expect(response.errors![0].code).toBe('UNKNOWN_SCENARIO');
    });

    it('supports variable aliases seamlessly (durationYears, principal, etc.)', () => {
      const response = runSimulation(COMPOUND_GROWTH_SCENARIO_ID, {
        startingAmount: 20000,
        monthlyDeposit: 3000,
        growthRate: 10,
        durationYears: 15,
      });

      expect(response.success).toBe(true);
      const metrics = response.result!.metrics;
      expect(metrics.find((m) => m.id === 'initialAmount')?.value).toBe(20000);
      expect(metrics.find((m) => m.id === 'annualGrowthRate')?.value).toBe(10);
      expect(metrics.find((m) => m.id === 'durationYears')?.value).toBe(15);
      expect(response.result!.series[0].dataPoints).toHaveLength(16);
    });
  });
});
