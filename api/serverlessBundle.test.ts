import { describe, it, expect } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';

describe('Serverless Function Bundles Deployment Verification', () => {
  const interpretJsPath = path.resolve(__dirname, 'interpret.js');
  const insightsJsPath = path.resolve(__dirname, 'insights.js');

  it('1. verifies api/interpret.js exists and is self-contained with zero relative imports', () => {
    expect(fs.existsSync(interpretJsPath)).toBe(true);
    const code = fs.readFileSync(interpretJsPath, 'utf-8');

    // Verify there are no relative imports like from "../src" or from "./"
    const relativeImports = code.match(/from\s+['"]\.\.?[/\\][^'"]+['"]/g);
    expect(relativeImports).toBeNull();

    // Verify there are no Vite aliases like from "@/..."
    const aliasImports = code.match(/from\s+['"]@\/[^'"]+['"]/g);
    expect(aliasImports).toBeNull();
  });

  it('2. verifies api/insights.js exists and is self-contained with zero relative imports', () => {
    expect(fs.existsSync(insightsJsPath)).toBe(true);
    const code = fs.readFileSync(insightsJsPath, 'utf-8');

    // Verify there are no relative imports like from "../src" or from "./"
    const relativeImports = code.match(/from\s+['"]\.\.?[/\\][^'"]+['"]/g);
    expect(relativeImports).toBeNull();

    // Verify there are no Vite aliases like from "@/..."
    const aliasImports = code.match(/from\s+['"]@\/[^'"]+['"]/g);
    expect(aliasImports).toBeNull();
  });

  it('3. verifies external packages are imported as bare modules and not inlined', () => {
    const interpretCode = fs.readFileSync(interpretJsPath, 'utf-8');
    const insightsCode = fs.readFileSync(insightsJsPath, 'utf-8');

    // Both should import @google/genai and zod as external modules
    expect(interpretCode).toMatch(/import\s+.*from\s+["']@google\/genai["']/);
    expect(interpretCode).toMatch(/import\s+.*from\s+["']zod["']/);
    expect(insightsCode).toMatch(/import\s+.*from\s+["']@google\/genai["']/);
    expect(insightsCode).toMatch(/import\s+.*from\s+["']zod["']/);

    // Dynamic require shims from inlined google-auth-library must NOT be present
    expect(interpretCode.includes('Dynamic require of "child_process" is not supported')).toBe(false);
    expect(insightsCode.includes('Dynamic require of "child_process" is not supported')).toBe(false);
    expect(interpretCode.includes('google-auth-library')).toBe(false);
    expect(insightsCode.includes('google-auth-library')).toBe(false);

    // Bundle sizes must be compact (under 150 KB vs >2 MB when inlined)
    const interpretStat = fs.statSync(interpretJsPath);
    const insightsStat = fs.statSync(insightsJsPath);
    expect(interpretStat.size).toBeLessThan(150 * 1024);
    expect(insightsStat.size).toBeLessThan(150 * 1024);
  });

  it('4. dynamically loads and invokes bundled interpret.js in Node runtime', async () => {
    const mod = await import('./interpret.js');
    expect(typeof mod.default).toBe('function');

    const handler = mod.default;

    function createMockRes() {
      let statusCode = 200;
      let jsonResult: any = null;
      let headers: Record<string, any> = {};
      const res = {
        setHeader: (k: string, v: any) => { headers[k] = v; },
        status: (c: number) => {
          statusCode = c;
          return res;
        },
        json: (d: any) => {
          jsonResult = d;
          return res;
        },
        getStatusCode: () => statusCode,
        getJson: () => jsonResult,
      };
      return res;
    }

    // Test rejection of non-POST
    let res = createMockRes();
    await handler({ method: 'GET' }, res);
    expect(res.getStatusCode()).toBe(405);
    expect(res.getJson()?.error?.code).toBe('METHOD_NOT_ALLOWED');

    // Test malformed JSON
    res = createMockRes();
    await handler({ method: 'POST', body: '{invalid-json' }, res);
    expect(res.getStatusCode()).toBe(400);
    expect(res.getJson()?.error?.code).toBe('INVALID_JSON');

    // Test empty prompt
    res = createMockRes();
    await handler({ method: 'POST', body: { prompt: '' } }, res);
    expect(res.getStatusCode()).toBe(400);
    expect(res.getJson()?.error?.code).toBe('EMPTY_PROMPT');

    // Test prompt exceeding 2000 chars
    res = createMockRes();
    await handler({ method: 'POST', body: { prompt: 'a'.repeat(2001) } }, res);
    expect(res.getStatusCode()).toBe(400);
    expect(res.getJson()?.error?.code).toBe('PROMPT_TOO_LONG');

    // Test invalid preferredModelId
    res = createMockRes();
    await handler({ method: 'POST', body: { prompt: 'Invest 20k', preferredModelId: 'invalid-model' } }, res);
    expect(res.getStatusCode()).toBe(400);
    expect(res.getJson()?.error?.code).toBe('INVALID_MODEL_ID');

    // Test valid request without server API key (clean 503, no ERR_MODULE_NOT_FOUND)
    res = createMockRes();
    const originalKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      await handler(
        {
          method: 'POST',
          body: { prompt: 'Invest 20000 rupees monthly for 5 years at 10%' },
        },
        res
      );
      expect(res.getStatusCode()).toBe(503);
      expect(res.getJson()?.error?.code).toBe('API_KEY_MISSING');
    } finally {
      if (originalKey !== undefined) {
        process.env.GEMINI_API_KEY = originalKey;
      }
    }
  }, 15000);

  it('5. dynamically loads and invokes bundled insights.js in Node runtime', async () => {
    const mod = await import('./insights.js');
    expect(typeof mod.default).toBe('function');

    const handler = mod.default;

    function createMockRes() {
      let statusCode = 200;
      let jsonResult: any = null;
      let headers: Record<string, any> = {};
      const res = {
        setHeader: (k: string, v: any) => { headers[k] = v; },
        status: (c: number) => {
          statusCode = c;
          return res;
        },
        json: (d: any) => {
          jsonResult = d;
          return res;
        },
        getStatusCode: () => statusCode,
        getJson: () => jsonResult,
      };
      return res;
    }

    // Test rejection of non-POST
    let res = createMockRes();
    await handler({ method: 'GET' }, res);
    expect(res.getStatusCode()).toBe(405);
    expect(res.getJson()?.error?.code).toBe('METHOD_NOT_ALLOWED');

    // Test malformed JSON
    res = createMockRes();
    await handler({ method: 'POST', body: '{invalid-json' }, res);
    expect(res.getStatusCode()).toBe(400);
    expect(res.getJson()?.error?.code).toBe('INVALID_JSON');

    // Test invalid schema
    res = createMockRes();
    await handler({ method: 'POST', body: { scenarioId: 'unsupported' } }, res);
    expect(res.getStatusCode()).toBe(400);
    expect(res.getJson()?.error?.code).toBe('INVALID_REQUEST');

    // Test valid request without server API key (clean 503, no ERR_MODULE_NOT_FOUND)
    res = createMockRes();
    const originalKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      await handler(
        {
          method: 'POST',
          body: {
            scenarioId: 'compound-growth',
            scenarioTitle: 'Compound Growth',
            inputs: { initialAmount: 10000, monthlyContribution: 500, annualGrowthRate: 8, duration: 10 },
            metrics: [{ id: 'finalBalance', label: 'Final Balance', value: 125000, formattedValue: '₹1.25 Lakhs' }],
          },
        },
        res
      );
      expect(res.getStatusCode()).toBe(503);
      expect(res.getJson()?.error?.code).toBe('API_KEY_MISSING');
    } finally {
      if (originalKey !== undefined) {
        process.env.GEMINI_API_KEY = originalKey;
      }
    }
  }, 15000);

  it('6. invokes bundled endpoints with API key set without triggering dynamic require errors', async () => {
    const interpretMod = await import('./interpret.js');
    const insightsMod = await import('./insights.js');

    const originalKey = process.env.GEMINI_API_KEY;
    process.env.GEMINI_API_KEY = 'test-fake-key-for-node-runtime-verification';

    function createMockRes() {
      let statusCode = 200;
      let jsonResult: any = null;
      const res = {
        setHeader: () => {},
        status: (c: number) => {
          statusCode = c;
          return res;
        },
        json: (d: any) => {
          jsonResult = d;
          return res;
        },
        getStatusCode: () => statusCode,
        getJson: () => jsonResult,
      };
      return res;
    }

    try {
      // Execute interpret with API key: should instantiate GoogleGenAI and reach API call without throwing dynamic require error
      const res1 = createMockRes();
      await interpretMod.default(
        {
          method: 'POST',
          body: { prompt: 'Save 20000 rupees monthly for 5 years at 10%' },
        },
        res1
      );
      // It will cleanly return 401 with AUTH_ERROR (since the key is fake and Google rejects it) or 503 API_UNAVAILABLE, NOT crash on dynamic require
      expect([401, 500, 503]).toContain(res1.getStatusCode());
      expect(['AUTH_ERROR', 'API_UNAVAILABLE']).toContain(res1.getJson()?.error?.code);

      // Execute insights with API key: should instantiate GoogleGenAI and reach API call without throwing dynamic require error
      const res2 = createMockRes();
      await insightsMod.default(
        {
          method: 'POST',
          body: {
            scenarioId: 'compound-growth',
            scenarioTitle: 'Compound Growth',
            inputs: { initialAmount: 10000, monthlyContribution: 500, annualGrowthRate: 8, duration: 10 },
            metrics: [{ id: 'finalBalance', label: 'Final Balance', value: 125000, formattedValue: '₹1.25 Lakhs' }],
          },
        },
        res2
      );
      expect([401, 500, 503]).toContain(res2.getStatusCode());
      expect(['AUTH_ERROR', 'API_UNAVAILABLE']).toContain(res2.getJson()?.error?.code);
    } finally {
      if (originalKey !== undefined) {
        process.env.GEMINI_API_KEY = originalKey;
      } else {
        delete process.env.GEMINI_API_KEY;
      }
    }
  }, 15000);
});
