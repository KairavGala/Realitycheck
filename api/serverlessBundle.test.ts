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

  it('3. dynamically loads and invokes bundled interpret.js in Node runtime', async () => {
    const mod = await import('./interpret.js');
    expect(typeof mod.default).toBe('function');

    const handler = mod.default;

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
    };

    // Test rejection of non-POST
    await handler({ method: 'GET' }, res);
    expect(statusCode).toBe(405);
    expect(jsonResult?.error?.code).toBe('METHOD_NOT_ALLOWED');

    // Test valid request without server API key (clean 503, no ERR_MODULE_NOT_FOUND)
    await handler(
      {
        method: 'POST',
        body: { prompt: 'Invest 20000 rupees monthly for 5 years at 10%' },
      },
      res
    );
    expect(statusCode).toBe(503);
    expect(jsonResult?.error?.code).toBe('API_KEY_MISSING');
  }, 15000);

  it('4. dynamically loads and invokes bundled insights.js in Node runtime', async () => {
    const mod = await import('./insights.js');
    expect(typeof mod.default).toBe('function');

    const handler = mod.default;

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
    };

    // Test rejection of non-POST
    await handler({ method: 'GET' }, res);
    expect(statusCode).toBe(405);
    expect(jsonResult?.error?.code).toBe('METHOD_NOT_ALLOWED');

    // Test valid request without server API key (clean 503, no ERR_MODULE_NOT_FOUND)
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
    expect(statusCode).toBe(503);
    expect(jsonResult?.error?.code).toBe('API_KEY_MISSING');
  }, 15000);
});
