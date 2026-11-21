import { describe, it, expect, vi, afterEach } from 'vitest';
import { executeGeminiInterpretation } from './geminiService';
import { GoogleGenAI } from '@google/genai';

vi.mock('@google/genai', () => {
  return {
    GoogleGenAI: vi.fn(),
  };
});

afterEach(() => {
  vi.clearAllMocks();
});

describe('geminiService & Endpoint Security Audit', () => {
  it('1. rejects empty or whitespace-only prompt before making any external calls', async () => {
    const res1 = await executeGeminiInterpretation({ prompt: '' }, 'fake-key');
    expect(res1.success).toBe(false);
    expect(res1.error?.code).toBe('EMPTY_PROMPT');

    const res2 = await executeGeminiInterpretation({ prompt: '   \n\t  ' }, 'fake-key');
    expect(res2.success).toBe(false);
    expect(res2.error?.code).toBe('EMPTY_PROMPT');
  });

  it('2. rejects prompts exceeding 2,000 characters before calling Gemini', async () => {
    const longPrompt = 'a'.repeat(2001);
    const res = await executeGeminiInterpretation({ prompt: longPrompt }, 'fake-key');
    expect(res.success).toBe(false);
    expect(res.error?.code).toBe('PROMPT_TOO_LONG');
  });

  it('3. rejects unexpected or unsupported model IDs', async () => {
    const res = await executeGeminiInterpretation(
      { prompt: 'Invest 5000 monthly', preferredModelId: 'crypto-arbitrage' as any },
      'fake-key'
    );
    expect(res.success).toBe(false);
    expect(res.error?.code).toBe('INVALID_MODEL_ID');
    expect(res.error?.message).toContain('crypto-arbitrage');
  });

  it('4. returns API_KEY_MISSING with clear instructions when no key is configured', async () => {
    const res = await executeGeminiInterpretation({ prompt: 'Invest 5000 monthly' }, undefined);
    expect(res.success).toBe(false);
    expect(res.error?.code).toBe('API_KEY_MISSING');
    expect(res.error?.message).toContain('Please set GEMINI_API_KEY');
  });

  it('5. successfully validates structured AI response and returns interpretation', async () => {
    const mockGenerateContent = vi.fn().mockResolvedValue({
      text: JSON.stringify({
        selectedModelId: 'compound-growth',
        confidence: 0.95,
        interpretationSummary: 'Wealth accumulation over 10 years.',
        extractedInputs: {
          initialAmount: { value: 50000, source: 'provided', label: 'Initial Amount' },
          monthlyContribution: { value: 5000, source: 'provided', label: 'Monthly Contribution' },
          annualGrowthRate: { value: 8, source: 'provided', label: 'Annual Growth Rate' },
          duration: { value: 10, source: 'provided', label: 'Duration' },
        },
        missingInputs: [],
        ambiguousFields: [],
        assumptions: ['Monthly contributions'],
      }),
    });

    (GoogleGenAI as any).mockImplementation(() => ({
      models: { generateContent: mockGenerateContent },
    }));

    const res = await executeGeminiInterpretation(
      { prompt: 'Invest 50k initial and 5k monthly for 10 years at 8%' },
      'test-api-key'
    );

    expect(res.success).toBe(true);
    expect(res.interpretation?.selectedModelId).toBe('compound-growth');
    expect(res.interpretation?.confidence).toBe(0.95);
    expect(res.interpretation?.extractedInputs.initialAmount.value).toBe(50000);
  });

  it('6. prevents unexpected or hallucinated input fields from entering application state', async () => {
    const mockGenerateContent = vi.fn().mockResolvedValue({
      text: JSON.stringify({
        selectedModelId: 'compound-growth',
        confidence: 0.9,
        interpretationSummary: 'Model with foreign fields',
        extractedInputs: {
          initialAmount: { value: 20000, source: 'provided', label: 'Initial Amount' },
          monthlyContribution: { value: 1000, source: 'provided', label: 'Monthly Contribution' },
          annualGrowthRate: { value: 7, source: 'provided', label: 'Annual Growth Rate' },
          duration: { value: 5, source: 'provided', label: 'Duration' },
          // Hallucinated / unauthorized fields:
          bitcoinBalance: { value: 3.5, source: 'provided', label: 'Bitcoin' },
          secretInternalApiKey: { value: 12345, source: 'provided', label: 'Secret' },
        },
        missingInputs: [],
        ambiguousFields: [],
        assumptions: [],
      }),
    });

    (GoogleGenAI as any).mockImplementation(() => ({
      models: { generateContent: mockGenerateContent },
    }));

    const res = await executeGeminiInterpretation(
      { prompt: 'Compound growth prompt' },
      'test-api-key'
    );

    expect(res.success).toBe(true);
    // Verified: Hallucinated fields are strictly stripped
    expect(res.interpretation?.extractedInputs.bitcoinBalance).toBeUndefined();
    expect(res.interpretation?.extractedInputs.secretInternalApiKey).toBeUndefined();
    // Only registered variables exist
    expect(Object.keys(res.interpretation?.extractedInputs || {})).toEqual([
      'initialAmount',
      'monthlyContribution',
      'annualGrowthRate',
      'duration',
    ]);
  });

  it('7. safely populates missing model variables with authoritative defaults if AI omitted them', async () => {
    const mockGenerateContent = vi.fn().mockResolvedValue({
      text: JSON.stringify({
        selectedModelId: 'study-productivity',
        confidence: 0.8,
        interpretationSummary: 'Study model with missing fields',
        extractedInputs: {
          dailyStudyHours: { value: 4, source: 'provided', label: 'Daily Study Hours' },
          // studyDaysPerWeek, consistencyRate, durationWeeks omitted by AI
        },
        missingInputs: [],
        ambiguousFields: [],
        assumptions: [],
      }),
    });

    (GoogleGenAI as any).mockImplementation(() => ({
      models: { generateContent: mockGenerateContent },
    }));

    const res = await executeGeminiInterpretation(
      { prompt: 'Study 4 hours daily' },
      'test-api-key'
    );

    expect(res.success).toBe(true);
    const inputs = res.interpretation?.extractedInputs;
    expect(inputs?.dailyStudyHours.value).toBe(4);
    expect(inputs?.dailyStudyHours.source).toBe('provided');
    // Authoritative defaults filled in:
    expect(inputs?.studyDaysPerWeek.value).toBe(6);
    expect(inputs?.studyDaysPerWeek.source).toBe('default');
    expect(inputs?.consistencyRate.value).toBe(80);
    expect(inputs?.durationWeeks.value).toBe(12);
  });

  it('8. handles malformed non-JSON responses from Gemini safely', async () => {
    const mockGenerateContent = vi.fn().mockResolvedValue({
      text: 'I cannot provide JSON for this request: error occurred',
    });

    (GoogleGenAI as any).mockImplementation(() => ({
      models: { generateContent: mockGenerateContent },
    }));

    const res = await executeGeminiInterpretation(
      { prompt: 'Some prompt' },
      'test-api-key'
    );

    expect(res.success).toBe(false);
    expect(res.error?.code).toBe('SCHEMA_VALIDATION_ERROR');
    expect(res.error?.message).toContain('malformed non-JSON');
  });

  it('9. handles API rate limits, timeouts, and network failures with sanitized messages', async () => {
    // 429 Quota
    (GoogleGenAI as any).mockImplementation(() => ({
      models: {
        generateContent: vi.fn().mockRejectedValue(new Error('Resource has been exhausted (e.g. check quota / 429)')),
      },
    }));

    const rateRes = await executeGeminiInterpretation({ prompt: 'Some prompt' }, 'test-api-key');
    expect(rateRes.success).toBe(false);
    expect(rateRes.error?.code).toBe('RATE_LIMITED');
    expect(rateRes.error?.message).toContain('rate limit exceeded');

    // Timeout
    (GoogleGenAI as any).mockImplementation(() => ({
      models: {
        generateContent: vi.fn().mockRejectedValue(new Error('Connection timed out after 10000ms')),
      },
    }));

    const timeRes = await executeGeminiInterpretation({ prompt: 'Some prompt' }, 'test-api-key');
    expect(timeRes.success).toBe(false);
    expect(timeRes.error?.code).toBe('TIMEOUT');
    expect(timeRes.error?.message).toContain('timed out');
  });
});
