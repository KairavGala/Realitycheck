import { describe, it, expect } from 'vitest';
import { generateSensitivityAnalysis } from './sensitivityAnalysis';
import { runSimulation } from '@/engine';

describe('Deterministic Sensitivity Analysis (Module M9 Audit)', () => {
  it('1. correctly evaluates compound-growth sensitivity and ranks highest-leverage variables', () => {
    const inputs = {
      initialAmount: 10000,
      monthlyContribution: 2000,
      annualGrowthRate: 8,
      duration: 10,
    };

    const run = runSimulation('compound-growth', inputs);
    expect(run.success).toBe(true);
    expect(run.result).toBeDefined();

    const sensitivity = generateSensitivityAnalysis('compound-growth', inputs, run.result!);

    expect(sensitivity.modelId).toBe('compound-growth');
    expect(sensitivity.primaryMetricId).toBe('finalValue');
    expect(sensitivity.baselineMetricValue).toBeGreaterThan(0);
    expect(sensitivity.isZeroBaseline).toBe(false);
    expect(sensitivity.variables.length).toBe(4);

    // Ranks should be 1, 2, 3, 4
    const ranks = sensitivity.variables.map((v) => v.rank);
    expect(ranks).toEqual([1, 2, 3, 4]);

    // High, Medium, Low tiers should be assigned
    expect(sensitivity.variables[0].impactTier).toBe('High');

    // Each variable should have valid low and high variants
    for (const v of sensitivity.variables) {
      expect(v.lowVariant.inputValue).toBeDefined();
      expect(v.highVariant.inputValue).toBeDefined();
      expect(v.lowVariant.outcomeValue).toBeGreaterThan(0);
      expect(v.highVariant.outcomeValue).toBeGreaterThan(0);
      expect(v.maxAbsoluteDelta).toBeGreaterThan(0);
      expect(typeof v.lowVariant.percentChange).toBe('number');
      expect(typeof v.highVariant.percentChange).toBe('number');
    }
  });

  it('2. correctly evaluates study-productivity sensitivity with discrete day & week boundaries', () => {
    const inputs = {
      dailyStudyHours: 4,
      studyDaysPerWeek: 6,
      consistencyRate: 80,
      durationWeeks: 12,
    };

    const run = runSimulation('study-productivity', inputs);
    expect(run.success).toBe(true);
    expect(run.result).toBeDefined();

    const sensitivity = generateSensitivityAnalysis('study-productivity', inputs, run.result!);

    expect(sensitivity.modelId).toBe('study-productivity');
    expect(sensitivity.primaryMetricId).toBe('expectedCompletedHours');
    expect(sensitivity.variables.length).toBe(4);

    const studyDays = sensitivity.variables.find((v) => v.variableId === 'studyDaysPerWeek');
    expect(studyDays).toBeDefined();
    // 6 - 1 = 5, 6 + 1 = 7 (both within 1..7 integer range)
    expect(studyDays!.lowVariant.inputValue).toBe(5);
    expect(studyDays!.highVariant.inputValue).toBe(7);

    // Consistency rate 80: low 70, high 90
    const consistency = sensitivity.variables.find((v) => v.variableId === 'consistencyRate');
    expect(consistency).toBeDefined();
    expect(consistency!.lowVariant.inputValue).toBe(70);
    expect(consistency!.highVariant.inputValue).toBe(90);
  });

  it('3. correctly evaluates business-pricing sensitivity and handles potential negative operating profits', () => {
    // Loss case: price 200, vc 150 (margin 50), customers 50 = revenue 10,000, vc 7,500, fixed 15,000 => profit = -12,500
    const inputs = {
      sellingPrice: 200,
      customersPerMonth: 50,
      variableCostPerUnit: 150,
      fixedMonthlyCosts: 15000,
      demandAdjustmentPercent: 0,
    };

    const run = runSimulation('business-pricing', inputs);
    expect(run.success).toBe(true);
    expect(run.result).toBeDefined();
    expect(run.result!.metrics.find((m) => m.id === 'profit')?.value).toBeLessThan(0);

    const sensitivity = generateSensitivityAnalysis('business-pricing', inputs, run.result!);

    expect(sensitivity.modelId).toBe('business-pricing');
    expect(sensitivity.primaryMetricId).toBe('profit');
    expect(sensitivity.isZeroBaseline).toBe(false);
    expect(sensitivity.variables.length).toBe(5);

    // Price increase should produce positive outcome delta
    const priceVar = sensitivity.variables.find((v) => v.variableId === 'sellingPrice');
    expect(priceVar).toBeDefined();
    expect(priceVar!.highVariant.outcomeValue).toBeGreaterThan(sensitivity.baselineMetricValue);

    // Variables must be ranked by absolute delta, not zeroed out by negative baseline
    for (let i = 0; i < sensitivity.variables.length - 1; i++) {
      expect(sensitivity.variables[i].maxAbsoluteDelta).toBeGreaterThanOrEqual(
        sensitivity.variables[i + 1].maxAbsoluteDelta
      );
    }
  });

  it('4. safely handles zero baseline outcome without division-by-zero crashes or meaningless zero-ranking', () => {
    // Exactly at break-even:
    // (500 - 200) * 50 = 15,000 revenue - 15,000 fixed costs = 0 profit
    const inputs = {
      sellingPrice: 500,
      customersPerMonth: 50,
      variableCostPerUnit: 200,
      fixedMonthlyCosts: 15000,
      demandAdjustmentPercent: 0,
    };

    const run = runSimulation('business-pricing', inputs);
    expect(run.success).toBe(true);
    const profitMetric = run.result!.metrics.find((m) => m.id === 'profit');
    expect(profitMetric?.value).toBe(0);

    const sensitivity = generateSensitivityAnalysis('business-pricing', inputs, run.result!);
    expect(sensitivity.baselineMetricValue).toBe(0);
    expect(sensitivity.isZeroBaseline).toBe(true);

    // Ranking MUST reflect actual absolute delta swing, not fall back to 0
    expect(sensitivity.variables[0].maxAbsoluteDelta).toBeGreaterThan(0);
    for (let i = 0; i < sensitivity.variables.length - 1; i++) {
      expect(sensitivity.variables[i].maxAbsoluteDelta).toBeGreaterThanOrEqual(
        sensitivity.variables[i + 1].maxAbsoluteDelta
      );
    }

    // Percent changes should default safely to 0 instead of NaN or Infinity
    for (const v of sensitivity.variables) {
      expect(Number.isFinite(v.lowVariant.percentChange)).toBe(true);
      expect(Number.isFinite(v.highVariant.percentChange)).toBe(true);
      expect(Number.isFinite(v.maxAbsolutePercentChange)).toBe(true);
    }
  });

  it('5. clamps perturbations strictly to model bounds (e.g. consistencyRate at 100%, studyDays at 7)', () => {
    const inputs = {
      dailyStudyHours: 4,
      studyDaysPerWeek: 7, // Max
      consistencyRate: 100, // Max
      durationWeeks: 12,
    };

    const run = runSimulation('study-productivity', inputs);
    const sensitivity = generateSensitivityAnalysis('study-productivity', inputs, run.result!);

    const daysVar = sensitivity.variables.find((v) => v.variableId === 'studyDaysPerWeek');
    expect(daysVar!.highVariant.inputValue).toBe(7); // Clamped to max 7

    const consistencyVar = sensitivity.variables.find((v) => v.variableId === 'consistencyRate');
    expect(consistencyVar!.highVariant.inputValue).toBe(100); // Clamped to max 100
  });

  it('6. guarantees that baseline input object is never mutated', () => {
    const originalInputs = {
      initialAmount: 10000,
      monthlyContribution: 2000,
      annualGrowthRate: 8,
      duration: 10,
    };

    const frozenInputs = Object.freeze({ ...originalInputs });
    const run = runSimulation('compound-growth', frozenInputs as any);

    // Should not throw or modify frozen object
    expect(() => {
      generateSensitivityAnalysis('compound-growth', frozenInputs as any, run.result!);
    }).not.toThrow();

    expect(frozenInputs).toEqual(originalInputs);
  });
});
