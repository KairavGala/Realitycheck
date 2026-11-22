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
    expect(GoogleGenAI).toHaveBeenCalledWith({
      apiKey: 'test-api-key',
      httpOptions: { timeout: 10000 },
    });
    expect(mockGenerateContent).toHaveBeenCalledWith(
      expect.objectContaining({ model: 'gemini-3.5-flash-lite' })
    );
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
    expect(timeRes.error?.code).toBe('API_UNAVAILABLE');
    expect(timeRes.error?.message).toContain('timed out');
  });

  it('10. respects GEMINI_MODEL environment variable override', async () => {
    const originalEnv = process.env.GEMINI_MODEL;
    process.env.GEMINI_MODEL = 'custom-gemini-model';
    try {
      const mockGenerateContent = vi.fn().mockResolvedValue({
        text: JSON.stringify({
          selectedModelId: 'compound-growth',
          confidence: 0.9,
          interpretationSummary: 'Custom model test',
          extractedInputs: {},
          missingInputs: [],
          ambiguousFields: [],
          assumptions: [],
        }),
      });

      (GoogleGenAI as any).mockImplementation(() => ({
        models: { generateContent: mockGenerateContent },
      }));

      await executeGeminiInterpretation(
        { prompt: 'Test prompt' },
        'test-api-key'
      );

      expect(mockGenerateContent).toHaveBeenCalledWith(
        expect.objectContaining({ model: 'custom-gemini-model' })
      );
    } finally {
      if (originalEnv === undefined) {
        delete process.env.GEMINI_MODEL;
      } else {
        process.env.GEMINI_MODEL = originalEnv;
      }
    }
  });

  it('11. safely handles optional originalTextSnippet and unit being null from Gemini without schema error', async () => {
    const mockGenerateContent = vi.fn().mockResolvedValue({
      text: JSON.stringify({
        selectedModelId: 'compound-growth',
        confidence: 0.95,
        interpretationSummary: 'Wealth accumulation with null optional snippets',
        extractedInputs: {
          initialAmount: {
            value: 10000,
            source: 'provided',
            label: 'Initial Amount',
            unit: null,
            originalTextSnippet: null,
          },
          monthlyContribution: {
            value: 0,
            source: 'default',
            label: 'Monthly Contribution',
            unit: null,
            originalTextSnippet: null,
          },
          annualGrowthRate: {
            value: 8,
            source: 'provided',
            label: 'Annual Growth Rate',
            unit: '%',
            originalTextSnippet: '8%',
          },
          duration: {
            value: 5,
            source: 'provided',
            label: 'Duration',
            unit: 'years',
            originalTextSnippet: '5 years',
          },
        },
        missingInputs: null,
        ambiguousFields: null,
        assumptions: null,
        clarificationQuestions: null,
      }),
    });

    (GoogleGenAI as any).mockImplementation(() => ({
      models: { generateContent: mockGenerateContent },
    }));

    const res = await executeGeminiInterpretation(
      { prompt: 'Invest 10000 at 8% for 5 years' },
      'test-api-key'
    );

    expect(res.success).toBe(true);
    expect(res.interpretation?.extractedInputs.initialAmount.originalTextSnippet).toBeUndefined();
    expect(res.interpretation?.extractedInputs.monthlyContribution.originalTextSnippet).toBeUndefined();
    expect(res.interpretation?.missingInputs).toEqual([]);
    expect(res.interpretation?.assumptions).toEqual([]);
  });

  it('12. strictly rejects Gemini response when required numerical value is null', async () => {
    const mockGenerateContent = vi.fn().mockResolvedValue({
      text: JSON.stringify({
        selectedModelId: 'compound-growth',
        confidence: 0.9,
        interpretationSummary: 'Model with null required value',
        extractedInputs: {
          initialAmount: {
            value: null, // Required numerical field must not be null
            source: 'provided',
            label: 'Initial Amount',
          },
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
      { prompt: 'Invest money' },
      'test-api-key'
    );

    expect(res.success).toBe(false);
    expect(res.error?.code).toBe('SCHEMA_VALIDATION_ERROR');
    expect(res.error?.message).toContain('failed strict schema verification');
  });

  it('13. successfully recovers on subsequent retry after a transient 503 high demand error', async () => {
    const transientError = {
      status: 503,
      message: 'This model is currently experiencing high demand. Spikes in demand are usually temporary. Please try again later.',
    };

    const validSuccessResponse = {
      text: JSON.stringify({
        selectedModelId: 'compound-growth',
        confidence: 0.95,
        interpretationSummary: 'Recovered after retry',
        extractedInputs: {
          initialAmount: { value: 10000, source: 'provided', label: 'Initial Amount' },
        },
        missingInputs: [],
        ambiguousFields: [],
        assumptions: [],
      }),
    };

    const mockGenerateContent = vi
      .fn()
      .mockRejectedValueOnce(transientError)
      .mockResolvedValueOnce(validSuccessResponse);

    (GoogleGenAI as any).mockImplementation(() => ({
      models: { generateContent: mockGenerateContent },
    }));

    const mockSleep = vi.fn().mockResolvedValue(undefined);

    const res = await executeGeminiInterpretation(
      { prompt: 'Invest 10000' },
      'test-api-key',
      { baseDelaysMs: [500, 1200], sleepFn: mockSleep }
    );

    expect(res.success).toBe(true);
    expect(mockGenerateContent).toHaveBeenCalledTimes(2);
    expect(mockSleep).toHaveBeenCalledTimes(1);
    expect(mockSleep.mock.calls[0][0]).toBeGreaterThanOrEqual(500);
    expect(res.interpretation?.interpretationSummary).toBe('Recovered after retry');
  });

  it('14. returns API_UNAVAILABLE after exhausting all 2 attempts (1 initial + 1 retry) on consecutive 503 errors', async () => {
    const transientError = {
      status: 503,
      message: 'This model is currently experiencing high demand. Spikes in demand are usually temporary. Please try again later.',
    };

    const mockGenerateContent = vi.fn().mockRejectedValue(transientError);

    (GoogleGenAI as any).mockImplementation(() => ({
      models: { generateContent: mockGenerateContent },
    }));

    const mockSleep = vi.fn().mockResolvedValue(undefined);

    const res = await executeGeminiInterpretation(
      { prompt: 'Invest 10000' },
      'test-api-key',
      { baseDelaysMs: [500], sleepFn: mockSleep }
    );

    expect(res.success).toBe(false);
    expect(res.error?.code).toBe('API_UNAVAILABLE');
    expect(res.error?.message).toContain('temporarily unavailable or overloaded');
    expect(mockGenerateContent).toHaveBeenCalledTimes(2); // 1 initial + 1 retry
    expect(mockSleep).toHaveBeenCalledTimes(1);
    expect(mockSleep.mock.calls[0][0]).toBeGreaterThanOrEqual(500);
  });

  it('15. does not retry non-transient errors (e.g. 401 invalid key, 403, 404)', async () => {
    const nonTransientAuthError = {
      status: 401,
      message: 'API key not valid. Please pass a valid API key.',
    };

    const mockGenerateContent = vi.fn().mockRejectedValue(nonTransientAuthError);

    (GoogleGenAI as any).mockImplementation(() => ({
      models: { generateContent: mockGenerateContent },
    }));

    const mockSleep = vi.fn().mockResolvedValue(undefined);

    const res = await executeGeminiInterpretation(
      { prompt: 'Invest 10000' },
      'test-api-key',
      { sleepFn: mockSleep }
    );

    expect(res.success).toBe(false);
    expect(res.error?.code).toBe('AUTH_ERROR');
    expect(mockGenerateContent).toHaveBeenCalledTimes(1); // Never retried
    expect(mockSleep).not.toHaveBeenCalled();
  });

  it('16. defaults to 1 retry (2 total attempts) with 500ms base delay when retry options are default', async () => {
    const transientError = {
      status: 503,
      message: 'The service is temporarily unavailable.',
    };

    const mockGenerateContent = vi.fn().mockRejectedValue(transientError);

    (GoogleGenAI as any).mockImplementation(() => ({
      models: { generateContent: mockGenerateContent },
    }));

    const mockSleep = vi.fn().mockResolvedValue(undefined);

    // Omit maxRetries and baseDelaysMs so defaults apply
    const res = await executeGeminiInterpretation(
      { prompt: 'Invest 10000' },
      'test-api-key',
      { sleepFn: mockSleep }
    );

    expect(res.success).toBe(false);
    expect(res.error?.code).toBe('API_UNAVAILABLE');
    expect(mockGenerateContent).toHaveBeenCalledTimes(2);
    expect(mockSleep).toHaveBeenCalledTimes(1);
    expect(mockSleep.mock.calls[0][0]).toBeGreaterThanOrEqual(500);
    expect(mockSleep.mock.calls[0][0]).toBeLessThanOrEqual(600); // 500 + max 20% jitter
  });

  it('17. initializes GoogleGenAI with SDK-level 10-second HTTP timeout (httpOptions.timeout: 10000)', async () => {
    const mockGenerateContent = vi.fn().mockResolvedValue({
      text: JSON.stringify({
        selectedModelId: 'compound-growth',
        confidence: 0.9,
        interpretationSummary: 'Timeout configuration test',
        extractedInputs: {},
        missingInputs: [],
        ambiguousFields: [],
        assumptions: [],
      }),
    });

    (GoogleGenAI as any).mockImplementation(() => ({
      models: { generateContent: mockGenerateContent },
    }));

    await executeGeminiInterpretation({ prompt: 'Invest 10000' }, 'my-secret-key');

    expect(GoogleGenAI).toHaveBeenCalledWith({
      apiKey: 'my-secret-key',
      httpOptions: {
        timeout: 10000,
      },
    });
  });

  it('18. recovers on retry when first attempt fails with an SDK RequestTimeoutError / AbortError', async () => {
    const sdkTimeoutError = new DOMException('This operation was aborted', 'AbortError');
    const validSuccessResponse = {
      text: JSON.stringify({
        selectedModelId: 'compound-growth',
        confidence: 0.95,
        interpretationSummary: 'Recovered after SDK timeout',
        extractedInputs: {
          initialAmount: { value: 10000, source: 'provided', label: 'Initial Amount' },
        },
        missingInputs: [],
        ambiguousFields: [],
        assumptions: [],
      }),
    };

    const mockGenerateContent = vi
      .fn()
      .mockRejectedValueOnce(sdkTimeoutError)
      .mockResolvedValueOnce(validSuccessResponse);

    (GoogleGenAI as any).mockImplementation(() => ({
      models: { generateContent: mockGenerateContent },
    }));

    const mockSleep = vi.fn().mockResolvedValue(undefined);

    const res = await executeGeminiInterpretation(
      { prompt: 'Invest 10000' },
      'test-api-key',
      { baseDelaysMs: [500], sleepFn: mockSleep }
    );

    expect(res.success).toBe(true);
    expect(mockGenerateContent).toHaveBeenCalledTimes(2);
    expect(mockSleep).toHaveBeenCalledTimes(1);
    expect(res.interpretation?.interpretationSummary).toBe('Recovered after SDK timeout');
  });

  it('19. returns structured API_UNAVAILABLE when consecutive attempts fail with SDK request timeout', async () => {
    const sdkTimeoutError = {
      name: 'RequestTimeoutError',
      message: 'Request timed out',
    };

    const mockGenerateContent = vi.fn().mockRejectedValue(sdkTimeoutError);

    (GoogleGenAI as any).mockImplementation(() => ({
      models: { generateContent: mockGenerateContent },
    }));

    const mockSleep = vi.fn().mockResolvedValue(undefined);

    const res = await executeGeminiInterpretation(
      { prompt: 'Invest 10000' },
      'test-api-key',
      { baseDelaysMs: [500], sleepFn: mockSleep }
    );

    expect(res.success).toBe(false);
    expect(res.error?.code).toBe('API_UNAVAILABLE');
    expect(res.error?.message).toContain('timed out or encountered network connectivity issues');
    expect(mockGenerateContent).toHaveBeenCalledTimes(2); // 1 initial + 1 retry
    expect(mockSleep).toHaveBeenCalledTimes(1);
  });

  it('20. does not retry permission errors (HTTP 403 / PERMISSION_DENIED)', async () => {
    const permissionError = {
      status: 403,
      message: 'Permission denied on resource',
    };

    const mockGenerateContent = vi.fn().mockRejectedValue(permissionError);

    (GoogleGenAI as any).mockImplementation(() => ({
      models: { generateContent: mockGenerateContent },
    }));

    const mockSleep = vi.fn().mockResolvedValue(undefined);

    const res = await executeGeminiInterpretation(
      { prompt: 'Invest 10000' },
      'test-api-key',
      { sleepFn: mockSleep }
    );

    expect(res.success).toBe(false);
    expect(res.error?.code).toBe('PERMISSION_DENIED');
    expect(mockGenerateContent).toHaveBeenCalledTimes(1); // Never retried
    expect(mockSleep).not.toHaveBeenCalled();
  });
});
