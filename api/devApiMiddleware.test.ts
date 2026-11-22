// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { loadEnv } from 'vite';
import { devApiMiddlewarePlugin, populateLocalDevEnv } from '../vite.config';

describe('Vite Dev API Middleware Plugin - Local Environment Loading', () => {
  it('1. plugin is named dev-api-middleware and exposes configureServer hook', () => {
    const plugin = devApiMiddlewarePlugin();
    expect(plugin.name).toBe('dev-api-middleware');
    expect(typeof plugin.configureServer).toBe('function');
  });

  it('2. populates process.env.GEMINI_API_KEY and GEMINI_MODEL when unset in target environment', () => {
    const mockTargetEnv: NodeJS.ProcessEnv = {};
    const loadedEnv = {
      GEMINI_API_KEY: 'test-api-key-12345',
      GEMINI_MODEL: 'gemini-3.5-flash-lite',
    };

    populateLocalDevEnv(loadedEnv, mockTargetEnv);

    expect(mockTargetEnv.GEMINI_API_KEY).toBe('test-api-key-12345');
    expect(mockTargetEnv.GEMINI_MODEL).toBe('gemini-3.5-flash-lite');
  });

  it('3. does not overwrite process.env.GEMINI_API_KEY if already present in target environment', () => {
    const mockTargetEnv: NodeJS.ProcessEnv = {
      GEMINI_API_KEY: 'pre-existing-key',
    };
    const loadedEnv = {
      GEMINI_API_KEY: 'new-key-from-file',
    };

    populateLocalDevEnv(loadedEnv, mockTargetEnv);

    expect(mockTargetEnv.GEMINI_API_KEY).toBe('pre-existing-key');
  });

  it('4. does not overwrite process.env.GEMINI_MODEL if already present in target environment', () => {
    const mockTargetEnv: NodeJS.ProcessEnv = {
      GEMINI_MODEL: 'custom-model-override',
    };
    const loadedEnv = {
      GEMINI_MODEL: 'gemini-3.5-flash-lite',
    };

    populateLocalDevEnv(loadedEnv, mockTargetEnv);

    expect(mockTargetEnv.GEMINI_MODEL).toBe('custom-model-override');
  });

  it('5. does nothing if loaded environment variables are empty or missing', () => {
    const mockTargetEnv: NodeJS.ProcessEnv = {};
    const loadedEnv = {};

    populateLocalDevEnv(loadedEnv, mockTargetEnv);

    expect(mockTargetEnv.GEMINI_API_KEY).toBeUndefined();
    expect(mockTargetEnv.GEMINI_MODEL).toBeUndefined();
  });

  it('6. integration: loadEnv loads environment variables without throwing and populateLocalDevEnv safely handles it', () => {
    const loaded = loadEnv('development', process.cwd(), '');
    expect(typeof loaded).toBe('object');

    const testEnv: NodeJS.ProcessEnv = {};
    populateLocalDevEnv(loaded, testEnv);

    // If .env.local exists, it should have populated testEnv safely:
    if (loaded.GEMINI_API_KEY) {
      expect(testEnv.GEMINI_API_KEY).toBe(loaded.GEMINI_API_KEY);
    }
  });

  it('7. maps API_UNAVAILABLE error to HTTP 503 in development middleware', async () => {
    const plugin = devApiMiddlewarePlugin();
    let middlewareFn: any;
    const mockServer: any = {
      config: { mode: 'development' },
      middlewares: {
        use: vi.fn((fn) => {
          middlewareFn = fn;
        }),
      },
      ssrLoadModule: vi.fn().mockResolvedValue({
        executeGeminiInterpretation: vi.fn().mockResolvedValue({
          success: false,
          error: {
            code: 'API_UNAVAILABLE',
            message: 'The Gemini interpretation service is temporarily unavailable or overloaded. Please try again shortly.',
          },
        }),
      }),
    };

    (plugin.configureServer as Function)(mockServer);
    expect(middlewareFn).toBeDefined();

    const reqListeners: Record<string, Function> = {};
    const mockReq = {
      url: '/api/interpret',
      method: 'POST',
      on: vi.fn((event, cb) => {
        reqListeners[event] = cb;
      }),
    };

    let statusCode = 200;
    let endPayload = '';
    const mockRes = {
      setHeader: vi.fn(),
      set statusCode(val: number) {
        statusCode = val;
      },
      get statusCode() {
        return statusCode;
      },
      end: vi.fn((data) => {
        endPayload = data;
      }),
    };

    const next = vi.fn();
    middlewareFn(mockReq, mockRes, next);

    if (reqListeners['data']) {
      reqListeners['data'](JSON.stringify({ prompt: 'Invest 10000' }));
    }
    if (reqListeners['end']) {
      await reqListeners['end']();
    }

    expect(statusCode).toBe(503);
    const parsed = JSON.parse(endPayload);
    expect(parsed.success).toBe(false);
    expect(parsed.error.code).toBe('API_UNAVAILABLE');
  });
});
