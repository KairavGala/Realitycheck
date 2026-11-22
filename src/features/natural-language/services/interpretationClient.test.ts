import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { requestScenarioInterpretation } from './interpretationClient';

describe('interpretationClient error handling and resilience', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  const validInterpretationData = {
    selectedModelId: 'compound-growth',
    confidence: 0.95,
    interpretationSummary: 'Simulating compound growth over 10 years.',
    extractedInputs: {
      initialAmount: {
        value: 10000,
        source: 'provided',
        label: 'Initial Amount',
      },
    },
    missingInputs: [],
    ambiguousFields: [],
    assumptions: ['Assumes regular monthly compounding.'],
    clarificationQuestions: [],
  };

  it('validates empty prompt client-side before fetching', async () => {
    const fetchSpy = vi.fn();
    globalThis.fetch = fetchSpy;

    const result = await requestScenarioInterpretation({ prompt: '' });
    expect(result.success).toBe(false);
    expect(result.error?.code).toBe('EMPTY_PROMPT');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('handles 200 JSON success correctly', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'application/json; charset=utf-8' }),
      json: async () => ({
        success: true,
        interpretation: validInterpretationData,
      }),
    });

    const result = await requestScenarioInterpretation({ prompt: 'Save 10000 for 10 years' });
    expect(result.success).toBe(true);
    expect(result.interpretation?.selectedModelId).toBe('compound-growth');
    expect(result.interpretation?.confidence).toBe(0.95);
  });

  it('handles JSON error payload (e.g. 503 API_KEY_MISSING)', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 503,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({
        success: false,
        error: {
          code: 'API_KEY_MISSING',
          message: 'Gemini API key is not configured.',
        },
      }),
    });

    const result = await requestScenarioInterpretation({ prompt: 'Save 10000 for 10 years' });
    expect(result.success).toBe(false);
    expect(result.error?.code).toBe('API_KEY_MISSING');
    expect(result.error?.message).toContain('API key');
  });

  it('handles 404 HTML response without throwing SyntaxError', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
      headers: new Headers({ 'content-type': 'text/html; charset=utf-8' }),
      text: async () => '<!DOCTYPE html><html><body>404 Not Found</body></html>',
      json: async () => {
        throw new SyntaxError('Unexpected token < in JSON at position 0');
      },
    });

    const result = await requestScenarioInterpretation({ prompt: 'Save 10000 for 10 years' });
    expect(result.success).toBe(false);
    expect(result.error?.code).toBe('API_NOT_FOUND');
    expect(result.error?.message).toContain('404');
    expect(result.error?.details).toContain('HTTP 404');
  });

  it('handles 500 HTML server crash response without throwing SyntaxError', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      headers: new Headers({ 'content-type': 'text/html' }),
      text: async () => '<!DOCTYPE html><html><body>500 Internal Error</body></html>',
      json: async () => {
        throw new SyntaxError('Unexpected token < in JSON at position 0');
      },
    });

    const result = await requestScenarioInterpretation({ prompt: 'Save 10000 for 10 years' });
    expect(result.success).toBe(false);
    expect(result.error?.code).toBe('SERVER_ERROR');
    expect(result.error?.message).toContain('500');
    expect(result.error?.details).toContain('HTTP 500');
  });

  it('handles 502 Gateway Error HTML response', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 502,
      headers: new Headers({ 'content-type': 'text/html' }),
      text: async () => '<!DOCTYPE html><html><body>502 Bad Gateway</body></html>',
    });

    const result = await requestScenarioInterpretation({ prompt: 'Save 10000 for 10 years' });
    expect(result.success).toBe(false);
    expect(result.error?.code).toBe('GATEWAY_ERROR');
    expect(result.error?.message).toContain('502');
  });

  it('handles network failure / connection refused', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));

    const result = await requestScenarioInterpretation({ prompt: 'Save 10000 for 10 years' });
    expect(result.success).toBe(false);
    expect(result.error?.code).toBe('API_UNAVAILABLE');
    expect(result.error?.message).toContain('Could not connect');
  });

  it('handles request timeout (AbortError)', async () => {
    const abortErr = new Error('The operation was aborted');
    abortErr.name = 'AbortError';
    globalThis.fetch = vi.fn().mockRejectedValue(abortErr);

    const result = await requestScenarioInterpretation({ prompt: 'Save 10000 for 10 years' });
    expect(result.success).toBe(false);
    expect(result.error?.code).toBe('TIMEOUT');
    expect(result.error?.message).toContain('timed out');
  });

  it('sets default timeout to 30 seconds (30000ms) when timeoutMs is omitted', async () => {
    const setTimeoutSpy = vi.spyOn(globalThis, 'setTimeout');
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({
        success: true,
        interpretation: validInterpretationData,
      }),
    });

    await requestScenarioInterpretation({ prompt: 'Save 10000 for 10 years' });

    expect(setTimeoutSpy).toHaveBeenCalledWith(expect.any(Function), 30000);
  });

  it('handles HTTP 503 API_UNAVAILABLE response from exhausted retries', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 503,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({
        success: false,
        error: {
          code: 'API_UNAVAILABLE',
          message: 'The Gemini interpretation service is temporarily unavailable or overloaded. Please try again shortly.',
        },
      }),
    });

    const result = await requestScenarioInterpretation({ prompt: 'Save 10000 for 10 years' });
    expect(result.success).toBe(false);
    expect(result.error?.code).toBe('API_UNAVAILABLE');
    expect(result.error?.message).toContain('temporarily unavailable or overloaded');
  });

  it('respects explicit custom timeout values when provided', async () => {
    const setTimeoutSpy = vi.spyOn(globalThis, 'setTimeout');
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({
        success: true,
        interpretation: validInterpretationData,
      }),
    });

    await requestScenarioInterpretation({ prompt: 'Save 10000 for 10 years' }, 5000);

    expect(setTimeoutSpy).toHaveBeenCalledWith(expect.any(Function), 5000);
  });

  it('handles malformed JSON with application/json header', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => {
        throw new SyntaxError('Unexpected end of JSON input');
      },
    });

    const result = await requestScenarioInterpretation({ prompt: 'Save 10000 for 10 years' });
    expect(result.success).toBe(false);
    expect(result.error?.code).toBe('INVALID_JSON');
  });

  it('handles payload failing ScenarioInterpretationSchema schema validation', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({
        success: true,
        interpretation: {
          invalid: 'not compliant with schema',
        },
      }),
    });

    const result = await requestScenarioInterpretation({ prompt: 'Save 10000 for 10 years' });
    expect(result.success).toBe(false);
    expect(result.error?.code).toBe('SCHEMA_VALIDATION_ERROR');
  });
});
