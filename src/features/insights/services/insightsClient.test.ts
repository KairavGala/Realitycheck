import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { requestSimulationInsights } from './insightsClient';
import { InsightsRequest } from '../types/insights';

describe('insightsClient error handling and resilience', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  const validRequest: InsightsRequest = {
    scenarioId: 'compound-growth',
    scenarioTitle: 'Compound Growth Simulation',
    inputs: {
      initialAmount: 10000,
      monthlyContribution: 500,
      annualGrowthRate: 8,
      duration: 10,
    },
    metrics: [
      {
        id: 'finalBalance',
        label: 'Final Balance',
        value: 125000,
        formattedValue: '₹1.25 Lakhs',
      },
    ],
  };

  const validInsightsData = {
    summary: 'Strong compound growth potential.',
    keyTakeaway: 'Consistent monthly contributions drive the majority of principal growth.',
    drivers: [
      {
        variableId: 'monthlyContribution',
        label: 'Monthly Contribution',
        rank: 1,
        impactTier: 'High' as const,
        direction: 'positive' as const,
        explanation: 'Provides continuous capital injection.',
      },
    ],
    sensitivities: [
      {
        variableId: 'monthlyContribution',
        label: 'Monthly Contribution',
        baselineValue: 500,
        lowVariant: {
          inputValue: 400,
          inputDeltaFormatted: '-₹100',
          outcomeValue: 100000,
          outcomeDeltaFormatted: '-₹25,000',
          percentChange: -20,
        },
        highVariant: {
          inputValue: 600,
          inputDeltaFormatted: '+₹100',
          outcomeValue: 150000,
          outcomeDeltaFormatted: '+₹25,000',
          percentChange: 20,
        },
        insight: 'Contributions are linear.',
      },
    ],
    whatIfScenarios: [
      {
        title: 'Increase monthly savings',
        description: 'Boost savings',
        change: '+₹1,000/mo',
        expectedImpact: '+₹25,000',
        tradeoffOrObservation: 'Requires budgeting',
      },
    ],
    assumptionsAndLimitations: [
      {
        category: 'Assumption' as const,
        title: 'Compounding frequency',
        description: 'Assumes monthly compounding at fixed rate.',
      },
    ],
    mode: 'ai' as const,
    generatedAt: new Date().toISOString(),
  };

  it('handles 200 JSON success correctly', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({
        success: true,
        insights: validInsightsData,
      }),
    });

    const result = await requestSimulationInsights(validRequest);
    expect(result.success).toBe(true);
    expect(result.insights?.summary).toContain('Strong compound growth');
    expect(result.insights?.mode).toBe('ai');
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
          message: 'Gemini API key is not configured in server environment.',
        },
      }),
    });

    const result = await requestSimulationInsights(validRequest);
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

    const result = await requestSimulationInsights(validRequest);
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

    const result = await requestSimulationInsights(validRequest);
    expect(result.success).toBe(false);
    expect(result.error?.code).toBe('SERVER_ERROR');
    expect(result.error?.message).toContain('500');
    expect(result.error?.details).toContain('HTTP 500');
  });

  it('handles 502/504 gateway errors', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 504,
      headers: new Headers({ 'content-type': 'text/html' }),
      text: async () => 'Gateway Timeout',
    });

    const result = await requestSimulationInsights(validRequest);
    expect(result.success).toBe(false);
    expect(result.error?.code).toBe('GATEWAY_ERROR');
    expect(result.error?.message).toContain('504');
  });

  it('handles network failure', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));

    const result = await requestSimulationInsights(validRequest);
    expect(result.success).toBe(false);
    expect(result.error?.code).toBe('API_UNAVAILABLE');
    expect(result.error?.message).toContain('Could not connect');
  });

  it('handles request timeout (AbortError)', async () => {
    const abortErr = new Error('The operation was aborted');
    abortErr.name = 'AbortError';
    globalThis.fetch = vi.fn().mockRejectedValue(abortErr);

    const result = await requestSimulationInsights(validRequest);
    expect(result.success).toBe(false);
    expect(result.error?.code).toBe('TIMEOUT');
    expect(result.error?.message).toContain('timed out');
  });

  it('handles malformed JSON with application/json header', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => {
        throw new SyntaxError('Unexpected token in JSON');
      },
    });

    const result = await requestSimulationInsights(validRequest);
    expect(result.success).toBe(false);
    expect(result.error?.code).toBe('INVALID_JSON');
  });

  it('handles schema validation failure for invalid insights payload', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({
        success: true,
        insights: { bad: 'data' },
      }),
    });

    const result = await requestSimulationInsights(validRequest);
    expect(result.success).toBe(false);
    expect(result.error?.code).toBe('SCHEMA_VALIDATION_ERROR');
  });
});
