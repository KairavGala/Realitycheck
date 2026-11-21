import { describe, it, expect } from 'vitest';
import {
  ScenarioInterpretationSchema,
  SupportedModelIdEnum,
  InputSourceEnum,
} from './interpretation';

describe('ScenarioInterpretationSchema', () => {
  it('validates a correct ScenarioInterpretation payload', () => {
    const validPayload = {
      selectedModelId: 'compound-growth',
      confidence: 0.95,
      interpretationSummary: 'Wealth accumulation over 10 years with ₹50,000 initial and ₹5,000 monthly.',
      extractedInputs: {
        initialAmount: {
          value: 50000,
          source: 'provided',
          label: 'Initial Amount',
          unit: 'INR',
        },
        monthlyContribution: {
          value: 5000,
          source: 'provided',
          label: 'Monthly Contribution',
          unit: 'INR/mo',
        },
        annualGrowthRate: {
          value: 8,
          source: 'provided',
          label: 'Annual Growth Rate',
          unit: '%',
        },
        duration: {
          value: 10,
          source: 'provided',
          label: 'Duration',
          unit: 'years',
        },
      },
      missingInputs: [],
      ambiguousFields: [],
      assumptions: ['Assumes constant annual compounding interest rate of 8%.'],
    };

    const result = ScenarioInterpretationSchema.safeParse(validPayload);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.selectedModelId).toBe('compound-growth');
      expect(result.data.confidence).toBe(0.95);
      expect(result.data.extractedInputs.initialAmount.value).toBe(50000);
      expect(result.data.extractedInputs.initialAmount.source).toBe('provided');
    }
  });

  it('rejects an unsupported model ID', () => {
    const invalidPayload = {
      selectedModelId: 'crypto-arbitrage', // Not among supported models
      confidence: 0.8,
      interpretationSummary: 'Unsupported model',
      extractedInputs: {},
      missingInputs: [],
      ambiguousFields: [],
      assumptions: [],
    };

    const result = ScenarioInterpretationSchema.safeParse(invalidPayload);
    expect(result.success).toBe(false);
  });

  it('rejects an invalid input source', () => {
    const invalidPayload = {
      selectedModelId: 'study-productivity',
      confidence: 0.9,
      interpretationSummary: 'Study plan',
      extractedInputs: {
        dailyStudyHours: {
          value: 4,
          source: 'hallucinated', // Invalid enum
        },
      },
      missingInputs: [],
      ambiguousFields: [],
      assumptions: [],
    };

    const result = ScenarioInterpretationSchema.safeParse(invalidPayload);
    expect(result.success).toBe(false);
  });

  it('validates clarification payloads with missing and ambiguous fields', () => {
    const payload = {
      selectedModelId: 'business-pricing',
      confidence: 0.75,
      interpretationSummary: 'Business pricing model with missing fixed expenses.',
      extractedInputs: {
        sellingPrice: {
          value: 200,
          source: 'provided',
          label: 'Selling Price',
        },
        customersPerMonth: {
          value: 50,
          source: 'default',
          label: 'Customers per Month',
        },
      },
      missingInputs: [
        {
          fieldId: 'fixedMonthlyCosts',
          label: 'Fixed Monthly Costs',
          assignedDefault: 20000,
          reason: 'No monthly rent or overhead mentioned in the prompt.',
        },
      ],
      ambiguousFields: [
        {
          fieldId: 'variableCostPerUnit',
          extractedValue: 50,
          question: 'Does this cost include shipping or just raw materials?',
        },
      ],
      assumptions: ['Standard 30-day operating month.'],
    };

    const result = ScenarioInterpretationSchema.safeParse(payload);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.missingInputs).toHaveLength(1);
      expect(result.data.missingInputs[0].fieldId).toBe('fixedMonthlyCosts');
      expect(result.data.ambiguousFields).toHaveLength(1);
    }
  });

  it('validates enum helpers directly', () => {
    expect(SupportedModelIdEnum.safeParse('compound-growth').success).toBe(true);
    expect(SupportedModelIdEnum.safeParse('study-productivity').success).toBe(true);
    expect(SupportedModelIdEnum.safeParse('business-pricing').success).toBe(true);
    expect(SupportedModelIdEnum.safeParse('invalid-model').success).toBe(false);

    expect(InputSourceEnum.safeParse('provided').success).toBe(true);
    expect(InputSourceEnum.safeParse('default').success).toBe(true);
    expect(InputSourceEnum.safeParse('clarification').success).toBe(true);
    expect(InputSourceEnum.safeParse('guessed').success).toBe(false);
  });
});
