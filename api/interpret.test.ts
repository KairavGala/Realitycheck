import { describe, it, expect, vi, afterEach } from 'vitest';
import handler from '../src/api/interpret';
import * as geminiService from '../src/features/natural-language/services/geminiService';

afterEach(() => {
  vi.restoreAllMocks();
});

function createMockReqRes(method: string, body: any) {
  const req = {
    method,
    body,
  };

  const res: any = {
    statusCode: 200,
    headers: {},
    setHeader: vi.fn((key: string, val: string) => {
      res.headers[key] = val;
    }),
    status: vi.fn((code: number) => {
      res.statusCode = code;
      return res;
    }),
    json: vi.fn((data: any) => {
      res.jsonData = data;
      return res;
    }),
  };

  return { req, res };
}

describe('API Route Handler /api/interpret Audit', () => {
  it('1. rejects non-POST requests with 405 Method Not Allowed', async () => {
    const { req, res } = createMockReqRes('GET', null);
    await handler(req, res);

    expect(res.statusCode).toBe(405);
    expect(res.jsonData.success).toBe(false);
    expect(res.jsonData.error.code).toBe('METHOD_NOT_ALLOWED');
    expect(res.setHeader).toHaveBeenCalledWith('Allow', ['POST']);
  });

  it('2. rejects malformed JSON body with 400 Bad Request', async () => {
    const { req, res } = createMockReqRes('POST', '{malformed-json');
    await handler(req, res);

    expect(res.statusCode).toBe(400);
    expect(res.jsonData.success).toBe(false);
    expect(res.jsonData.error.code).toBe('INVALID_JSON');
  });

  it('3. rejects empty prompt with 400 Bad Request', async () => {
    const { req, res } = createMockReqRes('POST', { prompt: '' });
    await handler(req, res);

    expect(res.statusCode).toBe(400);
    expect(res.jsonData.success).toBe(false);
    expect(res.jsonData.error.code).toBe('EMPTY_PROMPT');
  });

  it('4. rejects prompt exceeding 2,000 characters with 400 Bad Request', async () => {
    const { req, res } = createMockReqRes('POST', { prompt: 'x'.repeat(2005) });
    await handler(req, res);

    expect(res.statusCode).toBe(400);
    expect(res.jsonData.success).toBe(false);
    expect(res.jsonData.error.code).toBe('PROMPT_TOO_LONG');
  });

  it('5. rejects invalid preferredModelId with 400 Bad Request', async () => {
    const { req, res } = createMockReqRes('POST', {
      prompt: 'Invest 10k monthly',
      preferredModelId: 'invalid-model',
    });
    await handler(req, res);

    expect(res.statusCode).toBe(400);
    expect(res.jsonData.success).toBe(false);
    expect(res.jsonData.error.code).toBe('INVALID_MODEL_ID');
  });

  it('6. returns 503 API_KEY_MISSING when GEMINI_API_KEY is not set', async () => {
    vi.spyOn(geminiService, 'executeGeminiInterpretation').mockResolvedValue({
      success: false,
      error: {
        code: 'API_KEY_MISSING',
        message: 'Gemini API key is not configured. Please set GEMINI_API_KEY.',
      },
    });

    const { req, res } = createMockReqRes('POST', { prompt: 'Invest 10k monthly for 5 years' });
    await handler(req, res);

    expect(res.statusCode).toBe(503);
    expect(res.jsonData.success).toBe(false);
    expect(res.jsonData.error.code).toBe('API_KEY_MISSING');
  });

  it('7. returns 200 with structured interpretation on success', async () => {
    vi.spyOn(geminiService, 'executeGeminiInterpretation').mockResolvedValue({
      success: true,
      interpretation: {
        selectedModelId: 'compound-growth',
        confidence: 0.95,
        interpretationSummary: 'Valid summary',
        extractedInputs: {
          initialAmount: { value: 10000, source: 'provided', label: 'Initial Amount' },
        },
        missingInputs: [],
        ambiguousFields: [],
        assumptions: [],
        clarificationQuestions: [],
      },
    });

    const { req, res } = createMockReqRes('POST', { prompt: 'Invest 10k monthly for 5 years' });
    await handler(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.jsonData.success).toBe(true);
    expect(res.jsonData.interpretation.selectedModelId).toBe('compound-growth');
  });

  it('8. returns 503 API_UNAVAILABLE when service is overloaded or unavailable', async () => {
    vi.spyOn(geminiService, 'executeGeminiInterpretation').mockResolvedValue({
      success: false,
      error: {
        code: 'API_UNAVAILABLE',
        message: 'The Gemini interpretation service is temporarily unavailable or overloaded. Please try again shortly.',
      },
    });

    const { req, res } = createMockReqRes('POST', { prompt: 'Invest 10k monthly for 5 years' });
    await handler(req, res);

    expect(res.statusCode).toBe(503);
    expect(res.jsonData.success).toBe(false);
    expect(res.jsonData.error.code).toBe('API_UNAVAILABLE');
  });
});
