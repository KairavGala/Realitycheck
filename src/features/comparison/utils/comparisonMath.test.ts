import { describe, it, expect } from 'vitest';
import {
  prepareComparisonKPIs,
  prepareChartData,
  generateComparisonSummary,
} from './comparisonMath';
import { ComparisonConfig } from '../types/comparison';
import { SimulationResult } from '@/types/simulation';

function createMockResult(
  metrics: Record<string, number | string>,
  seriesPoints?: Array<{ period: number; [key: string]: any }>
): SimulationResult {
  return {
    scenarioId: 'test-scenario',
    status: 'success',
    metrics: Object.entries(metrics).map(([id, value]) => ({
      id,
      label: id,
      value,
      formattedValue: String(value),
    })),
    series: seriesPoints
      ? [
          {
            id: 'primary',
            label: 'Primary Series',
            dataPoints: seriesPoints.map((pt) => ({
              label: `Period ${pt.period}`,
              ...pt,
            })),
          },
        ]
      : [],
    metadata: {
      scenarioId: 'test-scenario',
      modelId: 'test-model',
      engineVersion: '1.0.0',
      executedAt: new Date().toISOString(),
      executionDurationMs: 5,
      appliedDefaults: {},
      rawInputs: {},
    },
    assumptions: [],
    limitations: [],
  };
}

describe('comparisonMath', () => {
  describe('prepareComparisonKPIs', () => {
    it('returns empty array when no configs have results', () => {
      const configs: ComparisonConfig[] = [
        { id: 'c1', name: 'Baseline', color: '#648CFF', inputs: {}, errors: {}, isStale: false, result: null },
        { id: 'c2', name: 'Alternative A', color: '#35C99A', inputs: {}, errors: {}, isStale: false, result: null },
      ];
      expect(prepareComparisonKPIs('compound-growth', configs)).toEqual([]);
    });

    it('computes KPIs, deltas, and best values for Compound Growth without rewarding capital invested', () => {
      const configs: ComparisonConfig[] = [
        {
          id: 'c1',
          name: 'Baseline',
          color: '#648CFF',
          inputs: {},
          errors: {},
          isStale: false,
          result: createMockResult({
            finalValue: 500000,
            totalContributions: 300000,
            growthEarned: 200000,
          }),
        },
        {
          id: 'c2',
          name: 'Aggressive',
          color: '#35C99A',
          inputs: {},
          errors: {},
          isStale: false,
          result: createMockResult({
            finalValue: 750000,
            totalContributions: 350000,
            growthEarned: 400000,
          }),
        },
      ];

      const kpis = prepareComparisonKPIs('compound-growth', configs);
      expect(kpis.length).toBe(4);

      const finalValueRow = kpis.find((r) => r.id === 'finalValue')!;
      expect(finalValueRow.values['c1'].rawValue).toBe(500000);
      expect(finalValueRow.values['c1'].isBest).toBe(false);
      expect(finalValueRow.values['c1'].deltaFromBaseline).toBeUndefined();

      expect(finalValueRow.values['c2'].rawValue).toBe(750000);
      expect(finalValueRow.values['c2'].isBest).toBe(true);
      expect(finalValueRow.values['c2'].deltaFromBaseline?.absoluteDelta).toBe(250000);
      expect(finalValueRow.values['c2'].deltaFromBaseline?.percentDelta).toBe(50);
      expect(finalValueRow.values['c2'].deltaFromBaseline?.isFavorable).toBe(true);

      // Verify total contributions (capital invested) does NOT receive a misleading best badge
      const totalContribRow = kpis.find((r) => r.id === 'totalContributions')!;
      expect(totalContribRow.values['c1'].isBest).toBe(false);
      expect(totalContribRow.values['c2'].isBest).toBe(false);

      // Check growthPercentage derived metric
      const growthPctRow = kpis.find((r) => r.id === 'growthPercentage')!;
      expect(growthPctRow.values['c1'].formattedValue).toContain('66.7%');
      expect(growthPctRow.values['c2'].formattedValue).toContain('114.3%');
      expect(growthPctRow.values['c2'].isBest).toBe(true);
    });

    it('correctly ranks missed study hours in the lower-is-better direction', () => {
      const configs: ComparisonConfig[] = [
        {
          id: 'c1',
          name: 'Baseline',
          color: '#648CFF',
          inputs: {},
          errors: {},
          isStale: false,
          result: createMockResult({
            expectedCompletedHours: 200,
            totalPlannedHours: 250,
            missedHours: 50,
            expectedWeeklyHours: 16.7,
            plannedWeeklyHours: 20.8,
            expectedCompletedStudyDays: 60,
          }),
        },
        {
          id: 'c2',
          name: 'Intense',
          color: '#35C99A',
          inputs: {},
          errors: {},
          isStale: false,
          result: createMockResult({
            expectedCompletedHours: 280,
            totalPlannedHours: 350,
            missedHours: 70,
            expectedWeeklyHours: 23.3,
            plannedWeeklyHours: 29.2,
            expectedCompletedStudyDays: 70,
          }),
        },
      ];

      const kpis = prepareComparisonKPIs('study-productivity', configs);

      // Expected completed hours: higher is better -> c2 is best
      const hoursRow = kpis.find((r) => r.id === 'expectedCompletedHours')!;
      expect(hoursRow.values['c1'].rawValue).toBe(200);
      expect(hoursRow.values['c2'].rawValue).toBe(280);
      expect(hoursRow.values['c2'].isBest).toBe(true);
      expect(hoursRow.values['c2'].deltaFromBaseline?.isFavorable).toBe(true);

      // Missed hours: lower is better -> c1 (50 hrs) is best!
      const missedRow = kpis.find((r) => r.id === 'missedHours')!;
      expect(missedRow.values['c1'].isBest).toBe(true);
      expect(missedRow.values['c2'].isBest).toBe(false);
      // Higher missed hours (+20) is unfavorable
      expect(missedRow.values['c2'].deltaFromBaseline?.isFavorable).toBe(false);

      // Total planned hours & weekly hours: neutral desirability (no Best badges)
      const plannedRow = kpis.find((r) => r.id === 'totalPlannedHours')!;
      expect(plannedRow.values['c1'].isBest).toBe(false);
      expect(plannedRow.values['c2'].isBest).toBe(false);
    });

    it('distinguishes business profit from revenue and ranks break-even correctly', () => {
      const configs: ComparisonConfig[] = [
        {
          id: 'c1',
          name: 'Lean & Profitable',
          color: '#648CFF',
          inputs: {},
          errors: {},
          isStale: false,
          result: createMockResult({
            revenue: 50000,
            totalCosts: 25000,
            profit: 25000,
            contributionMarginPercent: 60,
            breakEvenCustomers: 30,
          }),
        },
        {
          id: 'c2',
          name: 'High Revenue but Unprofitable',
          color: '#35C99A',
          inputs: {},
          errors: {},
          isStale: false,
          result: createMockResult({
            revenue: 120000,
            totalCosts: 130000,
            profit: -10000,
            contributionMarginPercent: 20,
            breakEvenCustomers: 200,
          }),
        },
      ];

      const kpis = prepareComparisonKPIs('business-pricing', configs);

      // Revenue: neutral desirability -> neither gets 'Best' (prevents rewarding vanity revenue)
      const revRow = kpis.find((r) => r.id === 'revenue')!;
      expect(revRow.values['c1'].isBest).toBe(false);
      expect(revRow.values['c2'].isBest).toBe(false);

      // Profit: higher is better -> c1 is best
      const profitRow = kpis.find((r) => r.id === 'profit')!;
      expect(profitRow.values['c1'].isBest).toBe(true);
      expect(profitRow.values['c2'].isBest).toBe(false);

      // Break-even volume: lower is better -> c1 (30 units) is best
      const beRow = kpis.find((r) => r.id === 'breakEvenCustomers')!;
      expect(beRow.values['c1'].isBest).toBe(true);
      expect(beRow.values['c2'].isBest).toBe(false);
    });

    it('correctly handles unachievable break-even in Business Pricing', () => {
      const configs: ComparisonConfig[] = [
        {
          id: 'c1',
          name: 'Baseline',
          color: '#648CFF',
          inputs: {},
          errors: {},
          isStale: false,
          result: createMockResult({
            revenue: 50000,
            totalCosts: 30000,
            profit: 20000,
            contributionMarginPercent: 50,
            breakEvenCustomers: 100,
          }),
        },
        {
          id: 'c2',
          name: 'Loss Making',
          color: '#35C99A',
          inputs: {},
          errors: {},
          isStale: false,
          result: createMockResult({
            revenue: 20000,
            totalCosts: 25000,
            profit: -5000,
            contributionMarginPercent: -10,
            breakEvenCustomers: 'Not Achievable',
          }),
        },
      ];

      const kpis = prepareComparisonKPIs('business-pricing', configs);
      const beRow = kpis.find((r) => r.id === 'breakEvenCustomers')!;
      expect(beRow.values['c1'].isBest).toBe(true);
      expect(beRow.values['c2'].formattedValue).toBe('Not Achievable');
      expect(beRow.values['c2'].isBest).toBe(false);
    });
  });

  describe('prepareChartData', () => {
    it('aligns multi-series time-series data with differing durations (Compound Growth)', () => {
      const configs: ComparisonConfig[] = [
        {
          id: 'c1',
          name: '10-Year Plan',
          color: '#648CFF',
          inputs: {},
          errors: {},
          isStale: false,
          result: createMockResult(
            { finalValue: 200000 },
            [
              { period: 0, portfolioValue: 10000 },
              { period: 5, portfolioValue: 60000 },
              { period: 10, portfolioValue: 200000 },
            ]
          ),
        },
        {
          id: 'c2',
          name: '15-Year Plan',
          color: '#35C99A',
          inputs: {},
          errors: {},
          isStale: false,
          result: createMockResult(
            { finalValue: 400000 },
            [
              { period: 0, portfolioValue: 10000 },
              { period: 5, portfolioValue: 70000 },
              { period: 10, portfolioValue: 220000 },
              { period: 15, portfolioValue: 400000 },
            ]
          ),
        },
      ];

      const { timeSeriesData, businessPricingData } = prepareChartData('compound-growth', configs);
      expect(businessPricingData.length).toBe(0);
      expect(timeSeriesData.length).toBe(4);

      // Period 15: only c2 should be present
      expect(timeSeriesData[3].period).toBe(15);
      expect(timeSeriesData[3]['c1']).toBeUndefined();
      expect(timeSeriesData[3]['c2']).toBe(400000);
    });

    it('generates grouped bar data for Business Pricing', () => {
      const configs: ComparisonConfig[] = [
        {
          id: 'c1',
          name: 'Standard',
          color: '#648CFF',
          inputs: {},
          errors: {},
          isStale: false,
          result: createMockResult({
            revenue: 60000,
            variableCosts: 20000,
            fixedMonthlyCosts: 15000,
            totalCosts: 35000,
            profit: 25000,
          }),
        },
        {
          id: 'c2',
          name: 'Premium',
          color: '#35C99A',
          inputs: {},
          errors: {},
          isStale: false,
          result: createMockResult({
            revenue: 90000,
            variableCosts: 30000,
            fixedMonthlyCosts: 20000,
            totalCosts: 50000,
            profit: 40000,
          }),
        },
      ];

      const { timeSeriesData, businessPricingData } = prepareChartData('business-pricing', configs);
      expect(timeSeriesData.length).toBe(0);
      expect(businessPricingData.length).toBe(2);
      expect(businessPricingData[1].profit).toBe(40000);
    });
  });

  describe('generateComparisonSummary', () => {
    it('returns null if fewer than 2 configurations have executed results', () => {
      const configs: ComparisonConfig[] = [
        {
          id: 'c1',
          name: 'Baseline',
          color: '#648CFF',
          inputs: {},
          errors: {},
          isStale: false,
          result: createMockResult({ finalValue: 100000 }),
        },
        {
          id: 'c2',
          name: 'Alternative A',
          color: '#35C99A',
          inputs: {},
          errors: {},
          isStale: false,
          result: null,
        },
      ];

      expect(generateComparisonSummary('compound-growth', configs)).toBeNull();
    });

    it('generates summary for Compound Growth with safe zero-baseline percentage handling', () => {
      const configs: ComparisonConfig[] = [
        {
          id: 'c1',
          name: 'Baseline Zero',
          color: '#648CFF',
          inputs: {},
          errors: {},
          isStale: false,
          result: createMockResult({ finalValue: 0, totalContributions: 0 }),
        },
        {
          id: 'c2',
          name: 'Growing',
          color: '#35C99A',
          inputs: {},
          errors: {},
          isStale: false,
          result: createMockResult({ finalValue: 50000, totalContributions: 40000 }),
        },
      ];

      const summary = generateComparisonSummary('compound-growth', configs);
      expect(summary).not.toBeNull();
      // Must not generate NaN% or Infinity%
      expect(summary?.metricComparison).not.toContain('NaN%');
      expect(summary?.metricComparison).not.toContain('Infinity%');
      expect(summary?.tradeoffAnalysis).toContain('requires depositing');
    });

    it('generates summary for Study & Productivity highlighting adherence improvements', () => {
      const configs: ComparisonConfig[] = [
        {
          id: 'c1',
          name: 'Inconsistent Baseline',
          color: '#648CFF',
          inputs: { dailyStudyHours: 4, studyDaysPerWeek: 5 },
          errors: {},
          isStale: false,
          result: createMockResult({ expectedCompletedHours: 150, missedHours: 50 }),
        },
        {
          id: 'c2',
          name: 'Disciplined',
          color: '#35C99A',
          inputs: { dailyStudyHours: 4, studyDaysPerWeek: 5 },
          errors: {},
          isStale: false,
          result: createMockResult({ expectedCompletedHours: 180, missedHours: 20 }),
        },
      ];

      const summary = generateComparisonSummary('study-productivity', configs);
      expect(summary?.topPerformerName).toBe('Disciplined');
      expect(summary?.tradeoffAnalysis).toContain('fewer missed hours than Baseline');
    });

    it('handles all-loss scenarios in Business Pricing transparently', () => {
      const configs: ComparisonConfig[] = [
        {
          id: 'c1',
          name: 'High Loss',
          color: '#648CFF',
          inputs: { sellingPrice: 100 },
          errors: {},
          isStale: false,
          result: createMockResult({ profit: -20000, breakEvenCustomers: 100 }),
        },
        {
          id: 'c2',
          name: 'Lower Loss',
          color: '#35C99A',
          inputs: { sellingPrice: 150 },
          errors: {},
          isStale: false,
          result: createMockResult({ profit: -5000, breakEvenCustomers: 50 }),
        },
      ];

      const summary = generateComparisonSummary('business-pricing', configs);
      expect(summary?.topPerformerName).toBe('Lower Loss');
      // Should correctly describe minimizing net loss rather than generating profit
      expect(summary?.headline).toContain('incurs the lowest monthly net operating loss');
      expect(summary?.riskNotice).toContain('Caution: One or more configurations operate at a monthly net operating loss');
    });

    it('combines loss and unachievable break-even warnings when both are present', () => {
      const configs: ComparisonConfig[] = [
        {
          id: 'c1',
          name: 'Baseline',
          color: '#648CFF',
          inputs: { sellingPrice: 500 },
          errors: {},
          isStale: false,
          result: createMockResult({ profit: 10000, breakEvenCustomers: 50 }),
        },
        {
          id: 'c2',
          name: 'Negative Contribution Deficit',
          color: '#35C99A',
          inputs: { sellingPrice: 100 },
          errors: {},
          isStale: false,
          result: createMockResult({ profit: -15000, breakEvenCustomers: 'Not Achievable' }),
        },
      ];

      const summary = generateComparisonSummary('business-pricing', configs);
      expect(summary?.riskNotice).toContain('operate at a net operating loss, and have unit variable costs equal to or exceeding selling price');
    });
  });
});
