import { describe, it, expect } from 'vitest';
import { generateOfflineInsights } from './offlineInsightsGenerator';
import { runSimulation } from '@/engine';
import { SimulationInsightsSchema } from '../types/insights';

describe('Offline Insights Generator (Module M9)', () => {
  it('1. generates valid schema-compliant insights for Compound Growth', () => {
    const inputs = {
      initialAmount: 10000,
      monthlyContribution: 2000,
      annualGrowthRate: 8,
      duration: 10,
    };
    const run = runSimulation('compound-growth', inputs);
    expect(run.success).toBe(true);

    const insights = generateOfflineInsights('compound-growth', inputs, run.result!);

    expect(insights.mode).toBe('offline');
    expect(insights.modelUsed).toBe('deterministic-rules');
    expect(insights.summary.length).toBeGreaterThan(10);
    expect(insights.keyTakeaway.length).toBeGreaterThan(10);
    expect(insights.drivers.length).toBe(4);
    expect(insights.sensitivities.length).toBe(4);
    expect(insights.whatIfScenarios.length).toBeGreaterThanOrEqual(3);
    expect(insights.assumptionsAndLimitations.length).toBeGreaterThanOrEqual(3);

    // Validate with Zod
    const validation = SimulationInsightsSchema.safeParse(insights);
    expect(validation.success).toBe(true);
  });

  it('2. generates valid schema-compliant insights for Study & Productivity', () => {
    const inputs = {
      dailyStudyHours: 4,
      studyDaysPerWeek: 6,
      consistencyRate: 80,
      durationWeeks: 12,
    };
    const run = runSimulation('study-productivity', inputs);
    expect(run.success).toBe(true);

    const insights = generateOfflineInsights('study-productivity', inputs, run.result!);

    expect(insights.mode).toBe('offline');
    expect(insights.drivers.length).toBe(4);
    expect(insights.summary).toContain('hours');

    const validation = SimulationInsightsSchema.safeParse(insights);
    expect(validation.success).toBe(true);
  });

  it('3. generates valid schema-compliant insights for Business Pricing with negative and positive profits', () => {
    // Loss case
    const lossInputs = {
      sellingPrice: 100,
      customersPerMonth: 50,
      variableCostPerUnit: 80,
      fixedMonthlyCosts: 10000,
      demandAdjustmentPercent: 0,
    };
    const lossRun = runSimulation('business-pricing', lossInputs);
    expect(lossRun.success).toBe(true);

    const lossInsights = generateOfflineInsights('business-pricing', lossInputs, lossRun.result!);
    expect(lossInsights.summary).toContain('loss');

    // Profit case
    const profitInputs = {
      sellingPrice: 500,
      customersPerMonth: 100,
      variableCostPerUnit: 200,
      fixedMonthlyCosts: 15000,
      demandAdjustmentPercent: 0,
    };
    const profitRun = runSimulation('business-pricing', profitInputs);
    expect(profitRun.success).toBe(true);

    const profitInsights = generateOfflineInsights('business-pricing', profitInputs, profitRun.result!);
    expect(profitInsights.summary).toContain('profit');

    const validation = SimulationInsightsSchema.safeParse(profitInsights);
    expect(validation.success).toBe(true);
  });
});
