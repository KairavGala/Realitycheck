import { describe, it, expect } from 'vitest';
import { SimulationInsightsSchema, InsightsRequestSchema } from './insights';

describe('Insights Schema Validation (Module M9)', () => {
  it('validates a correct SimulationInsights payload', () => {
    const validPayload = {
      summary: 'Strong compound trajectory.',
      keyTakeaway: 'Time in market provides 70% of total returns.',
      drivers: [
        {
          variableId: 'duration',
          label: 'Duration',
          rank: 1,
          impactTier: 'High' as const,
          direction: 'positive' as const,
          explanation: 'Exponential multiplier.',
        },
      ],
      sensitivities: [
        {
          variableId: 'annualGrowthRate',
          label: 'Annual Growth Rate',
          baselineValue: 8,
          lowVariant: {
            inputValue: 6,
            inputDeltaFormatted: '-2%',
            outcomeValue: 300000,
            outcomeDeltaFormatted: '-₹50,000',
            percentChange: -14.2,
          },
          highVariant: {
            inputValue: 10,
            inputDeltaFormatted: '+2%',
            outcomeValue: 420000,
            outcomeDeltaFormatted: '+₹70,000',
            percentChange: 20.1,
          },
          insight: 'Highly sensitive to rate shifts.',
        },
      ],
      whatIfScenarios: [
        {
          title: 'Increase monthly contribution by ₹1,000',
          description: 'Step up monthly savings.',
          change: '+₹1,000/mo',
          expectedImpact: '+₹1.8 Lakhs',
          tradeoffOrObservation: 'Requires budgeting discipline.',
        },
      ],
      assumptionsAndLimitations: [
        {
          category: 'Assumption' as const,
          title: 'Fixed Annual Rate',
          description: 'Assumes steady compounding without market drawdowns.',
        },
      ],
      mode: 'offline' as const,
      modelUsed: 'deterministic-rules',
      generatedAt: new Date().toISOString(),
    };

    const res = SimulationInsightsSchema.safeParse(validPayload);
    expect(res.success).toBe(true);
  });

  it('rejects an invalid request without required fields', () => {
    const invalid = {
      scenarioId: 'unknown-model',
    };

    const res = InsightsRequestSchema.safeParse(invalid);
    expect(res.success).toBe(false);
  });
});
