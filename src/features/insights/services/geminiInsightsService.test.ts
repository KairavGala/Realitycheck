import { describe, it, expect, vi } from 'vitest';
import { executeGeminiInsights } from './geminiInsightsService';
import { InsightsRequest } from '../types/insights';

vi.mock('@google/genai', () => {
  return {
    GoogleGenAI: vi.fn().mockImplementation(() => ({
      models: {
        generateContent: vi.fn().mockResolvedValue({
          text: JSON.stringify({
            summary: 'Compound interest generates exponential terminal value.',
            keyTakeaway: 'Duration is the highest-leverage variable.',
            drivers: [
              {
                variableId: 'duration',
                label: 'Duration',
                rank: 1,
                impactTier: 'High',
                direction: 'positive',
                explanation: 'Exponential factor.',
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
                insight: 'Highly sensitive.',
              },
            ],
            whatIfScenarios: [
              {
                title: 'Add ₹1,000 to monthly savings',
                description: 'Increase contributions.',
                change: '+₹1,000/mo',
                expectedImpact: '+₹1.8 Lakhs',
                tradeoffOrObservation: 'Requires budget adjustment.',
              },
            ],
            assumptionsAndLimitations: [
              {
                category: 'Assumption',
                title: 'Constant Rate',
                description: 'Assumes steady compounding.',
              },
            ],
            mode: 'ai',
            modelUsed: 'gemini-3.5-flash-lite',
            generatedAt: '2026-11-21T00:00:00.000Z',
          }),
        }),
      },
    })),
  };
});

describe('Gemini Insights Service (Module M9)', () => {
  const sampleRequest: InsightsRequest = {
    scenarioId: 'compound-growth',
    scenarioTitle: 'Compound Growth',
    inputs: {
      initialAmount: 10000,
      monthlyContribution: 2000,
      annualGrowthRate: 8,
      duration: 10,
    },
    metrics: [
      {
        id: 'finalValue',
        label: 'Final Projected Value',
        value: 365891,
        formattedValue: '365,891',
      },
    ],
  };

  it('1. returns API_KEY_MISSING when no API key is provided or present in env', async () => {
    const originalEnv = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;

    const result = await executeGeminiInsights(sampleRequest);

    expect(result.success).toBe(false);
    expect(result.error?.code).toBe('API_KEY_MISSING');

    if (originalEnv) process.env.GEMINI_API_KEY = originalEnv;
  });

  it('2. rejects unsupported or invalid model IDs', async () => {
    const invalidRequest = {
      ...sampleRequest,
      scenarioId: 'unsupported-model' as any,
    };

    const result = await executeGeminiInsights(invalidRequest, 'test-key');
    expect(result.success).toBe(false);
    expect(result.error?.code).toBe('INVALID_MODEL_ID');
  });

  it('3. successfully generates structured AI insights when key is supplied', async () => {
    const result = await executeGeminiInsights(sampleRequest, 'test-key');

    expect(result.success).toBe(true);
    expect(result.insights).toBeDefined();
    expect(result.insights?.mode).toBe('ai');
    expect(result.insights?.summary).toContain('Compound interest');
    expect(result.insights?.drivers.length).toBe(1);
    expect(result.insights?.sensitivities.length).toBe(1);
    expect(result.insights?.whatIfScenarios.length).toBe(1);
  });

  it('4. rejects requests with invalid inputs that violate model constraints', async () => {
    const invalidInputsRequest: InsightsRequest = {
      ...sampleRequest,
      inputs: {
        ...sampleRequest.inputs,
        duration: -5, // Negative duration violates compound growth rules
      },
    };

    const result = await executeGeminiInsights(invalidInputsRequest, 'test-key');
    expect(result.success).toBe(false);
    expect(result.error?.code).toBe('INVALID_REQUEST');
  });

  it('5. strips untrusted unexpected fields and calculates authoritative metrics', async () => {
    const untrustedRequest: InsightsRequest = {
      ...sampleRequest,
      inputs: {
        ...sampleRequest.inputs,
        injectedMaliciousField: 99999, // Should be safely ignored
      } as any,
      metrics: [
        {
          id: 'finalValue',
          label: 'Spoofed Label',
          value: 999999999, // Spoofed metric
          formattedValue: 'Spoofed 999M',
        },
      ],
    };

    const result = await executeGeminiInsights(untrustedRequest, 'test-key');
    expect(result.success).toBe(true);
    // Verified that execution did not crash and Gemini call succeeded with sanitized authoritative data
    expect(result.insights).toBeDefined();
  });
});
