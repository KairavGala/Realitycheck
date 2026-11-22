import { describe, it, expect, vi } from 'vitest';
import handler from '../src/api/insights';
import * as geminiInsightsService from '../src/features/insights/services/geminiInsightsService';

vi.mock('../src/features/insights/services/geminiInsightsService', () => {
  return {
    executeGeminiInsights: vi.fn().mockImplementation(async (req) => {
      if (req.scenarioId === 'trigger-error') {
        throw new Error('Simulated internal failure');
      }
      return {
        success: true,
        insights: {
          summary: 'Compound simulation indicates strong growth.',
          keyTakeaway: 'Duration provides highest leverage.',
          drivers: [
            {
              variableId: 'duration',
              label: 'Duration',
              rank: 1,
              impactTier: 'High',
              direction: 'positive',
              explanation: 'Exponential power.',
            },
          ],
          sensitivities: [],
          whatIfScenarios: [],
          assumptionsAndLimitations: [],
          mode: 'ai',
          modelUsed: 'gemini-3.5-flash-lite',
          generatedAt: new Date().toISOString(),
        },
      };
    }),
  };
});

function createMockReqRes(options: { method?: string; body?: any }) {
  const req = {
    method: options.method || 'POST',
    body: options.body,
  };

  const res: any = {
    statusCode: 200,
    headers: {},
    jsonData: null,
    setHeader(name: string, val: any) {
      this.headers[name] = val;
      return this;
    },
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(data: any) {
      this.jsonData = data;
      return this;
    },
  };

  return { req, res };
}

describe('/api/insights Serverless Endpoint (Module M9)', () => {
  const validBody = {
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

  it('1. rejects non-POST requests with 405 Method Not Allowed', async () => {
    const { req, res } = createMockReqRes({ method: 'GET' });
    await handler(req, res);

    expect(res.statusCode).toBe(405);
    expect(res.jsonData.success).toBe(false);
    expect(res.jsonData.error.code).toBe('METHOD_NOT_ALLOWED');
  });

  it('2. rejects malformed JSON with 400 Bad Request', async () => {
    const { req, res } = createMockReqRes({ method: 'POST', body: '{malformed' });
    await handler(req, res);

    expect(res.statusCode).toBe(400);
    expect(res.jsonData.success).toBe(false);
    expect(res.jsonData.error.code).toBe('INVALID_JSON');
  });

  it('3. rejects invalid schema parameters with 400 Bad Request', async () => {
    const { req, res } = createMockReqRes({
      method: 'POST',
      body: { scenarioId: 'unsupported-model' },
    });
    await handler(req, res);

    expect(res.statusCode).toBe(400);
    expect(res.jsonData.success).toBe(false);
    expect(res.jsonData.error.code).toBe('INVALID_REQUEST');
  });

  it('4. successfully handles valid simulation insights request with 200 OK', async () => {
    const { req, res } = createMockReqRes({ method: 'POST', body: validBody });
    await handler(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.jsonData.success).toBe(true);
    expect(res.jsonData.insights.summary).toContain('Compound simulation');
  });

  it('5. returns 503 API_UNAVAILABLE when insights service is overloaded or unavailable', async () => {
    vi.spyOn(geminiInsightsService, 'executeGeminiInsights').mockResolvedValueOnce({
      success: false,
      error: {
        code: 'API_UNAVAILABLE',
        message: 'The Gemini insights service is temporarily unavailable or overloaded. Please try again shortly.',
      },
    });

    const { req, res } = createMockReqRes({ method: 'POST', body: validBody });
    await handler(req, res);

    expect(res.statusCode).toBe(503);
    expect(res.jsonData.success).toBe(false);
    expect(res.jsonData.error.code).toBe('API_UNAVAILABLE');
  });
});
