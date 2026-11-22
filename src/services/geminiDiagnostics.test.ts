import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  parseGeminiError,
  classifyGeminiError,
  mapCategoryToClientError,
  logGeminiDiagnostic,
  sanitizeMessage,
  DEFAULT_GEMINI_MODEL,
  resolveGeminiModel,
  isTransientGeminiError,
} from './geminiDiagnostics';

describe('Gemini Diagnostic & Safe Error Logging Service', () => {
  let consoleErrorSpy: any;

  beforeEach(() => {
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('1. Error parsing and sanitization', () => {
    it('parses Google ApiError with stringified JSON message', () => {
      const mockApiError = {
        name: 'ApiError',
        status: 400,
        message: JSON.stringify({
          error: {
            code: 400,
            message: 'API key not valid. Please pass a valid API key.',
            status: 'INVALID_ARGUMENT',
            details: [
              {
                '@type': 'type.googleapis.com/google.rpc.ErrorInfo',
                reason: 'API_KEY_INVALID',
                domain: 'googleapis.com',
              },
            ],
          },
        }),
      };

      const parsed = parseGeminiError(mockApiError);
      expect(parsed.errorName).toBe('ApiError');
      expect(parsed.errorMessage).toBe('API key not valid. Please pass a valid API key.');
      expect(parsed.googleApiHttpStatus).toBe(400);
      expect(parsed.googleApiErrorCode).toBe(400);
      expect(parsed.googleApiErrorStatus).toBe('INVALID_ARGUMENT');
      expect(parsed.googleApiReason).toBe('API_KEY_INVALID');
    });

    it('parses 404 NOT_FOUND model error message correctly', () => {
      const mock404 = {
        name: 'ApiError',
        status: 404,
        message: JSON.stringify({
          error: {
            code: 404,
            message: 'models/gemini-3.5-flash-lite is not found for API version v1beta',
            status: 'NOT_FOUND',
          },
        }),
      };

      const parsed = parseGeminiError(mock404);
      expect(parsed.googleApiHttpStatus).toBe(404);
      expect(parsed.googleApiErrorStatus).toBe('NOT_FOUND');
      expect(parsed.errorMessage).toContain('models/gemini-3.5-flash-lite is not found');
    });

    it('sanitizes embedded API keys and tokens from error messages', () => {
      const dirtyMessage =
        'Failed request to https://generativelanguage.googleapis.com/v1beta/models?key=AIzaSyD9876543210AbCdEfGhIjKlMnOpQrStU with Bearer eyJhbGciOiJIUzI1NiJ9';
      const sanitized = sanitizeMessage(dirtyMessage);

      expect(sanitized).not.toContain('AIzaSyD9876543210AbCdEfGhIjKlMnOpQrStU');
      expect(sanitized).not.toContain('eyJhbGciOiJIUzI1NiJ9');
      expect(sanitized).toContain('key=[REDACTED]');
      expect(sanitized).toContain('Bearer [REDACTED]');
    });
  });

  describe('2. Error classification', () => {
    it('classifies invalid or unauthenticated API key as AUTHENTICATION_ERROR', () => {
      const parsed1 = parseGeminiError({
        name: 'ApiError',
        status: 400,
        message: JSON.stringify({
          error: {
            code: 400,
            message: 'API key not valid.',
            status: 'INVALID_ARGUMENT',
            details: [{ reason: 'API_KEY_INVALID' }],
          },
        }),
      });
      expect(classifyGeminiError(parsed1)).toBe('AUTHENTICATION_ERROR');

      const parsed2 = parseGeminiError({
        name: 'ApiError',
        status: 401,
        message: 'Request had invalid authentication credentials.',
      });
      expect(classifyGeminiError(parsed2)).toBe('AUTHENTICATION_ERROR');
    });

    it('classifies 403 / blocked service as PERMISSION_ERROR', () => {
      const parsed = parseGeminiError({
        name: 'ApiError',
        status: 403,
        message: JSON.stringify({
          error: {
            code: 403,
            message: 'The Generative Language API is blocked.',
            status: 'PERMISSION_DENIED',
            details: [{ reason: 'API_KEY_SERVICE_BLOCKED' }],
          },
        }),
      });
      expect(classifyGeminiError(parsed)).toBe('PERMISSION_ERROR');
    });

    it('classifies 429 quota exhaustion as QUOTA_ERROR', () => {
      const parsed = parseGeminiError({
        name: 'ApiError',
        status: 429,
        message: JSON.stringify({
          error: {
            code: 429,
            message: 'Resource has been exhausted (e.g. check quota).',
            status: 'RESOURCE_EXHAUSTED',
          },
        }),
      });
      expect(classifyGeminiError(parsed)).toBe('QUOTA_ERROR');
    });

    it('classifies 404 / unsupported model as MODEL_ERROR', () => {
      const parsed = parseGeminiError({
        name: 'ApiError',
        status: 404,
        message: 'models/gemini-unknown is not found for API version v1beta',
      });
      expect(classifyGeminiError(parsed)).toBe('MODEL_ERROR');
    });

    it('classifies timeouts and connection aborts as NETWORK_TIMEOUT_ERROR', () => {
      const timeoutErr = new Error('Connection timed out after 15000ms');
      expect(classifyGeminiError(parseGeminiError(timeoutErr))).toBe('NETWORK_TIMEOUT_ERROR');

      const abortErr = new Error('The operation was aborted');
      abortErr.name = 'AbortError';
      expect(classifyGeminiError(parseGeminiError(abortErr))).toBe('NETWORK_TIMEOUT_ERROR');
    });

    it('classifies 500 / 503 upstream Google outages as SERVER_ERROR', () => {
      const serverErr = {
        name: 'ApiError',
        status: 503,
        message: JSON.stringify({
          error: {
            code: 503,
            message: 'The service is temporarily unavailable.',
            status: 'UNAVAILABLE',
          },
        }),
      };
      expect(classifyGeminiError(parseGeminiError(serverErr))).toBe('SERVER_ERROR');
    });
  });

  describe('3. Client error mapping', () => {
    it('maps AUTHENTICATION_ERROR to 401 AUTH_ERROR', () => {
      const clientErr = mapCategoryToClientError('AUTHENTICATION_ERROR', 'interpret');
      expect(clientErr.code).toBe('AUTH_ERROR');
      expect(clientErr.httpStatusCode).toBe(401);
      expect(clientErr.message).toContain('GEMINI_API_KEY');
    });

    it('maps PERMISSION_ERROR to 403 PERMISSION_DENIED', () => {
      const clientErr = mapCategoryToClientError('PERMISSION_ERROR', 'interpret');
      expect(clientErr.code).toBe('PERMISSION_DENIED');
      expect(clientErr.httpStatusCode).toBe(403);
    });

    it('maps QUOTA_ERROR to 429 RATE_LIMITED', () => {
      const clientErr = mapCategoryToClientError('QUOTA_ERROR', 'interpret');
      expect(clientErr.code).toBe('RATE_LIMITED');
      expect(clientErr.httpStatusCode).toBe(429);
    });

    it('maps MODEL_ERROR to 404 MODEL_ERROR', () => {
      const clientErr = mapCategoryToClientError('MODEL_ERROR', 'interpret');
      expect(clientErr.code).toBe('MODEL_ERROR');
      expect(clientErr.httpStatusCode).toBe(404);
      expect(clientErr.message).toContain('GEMINI_MODEL');
    });

    it('maps NETWORK_TIMEOUT_ERROR to 503 API_UNAVAILABLE', () => {
      const clientErr = mapCategoryToClientError('NETWORK_TIMEOUT_ERROR', 'interpret');
      expect(clientErr.code).toBe('API_UNAVAILABLE');
      expect(clientErr.httpStatusCode).toBe(503);
      expect(clientErr.message).toContain('timed out or encountered network connectivity issues');
    });
  });

  describe('4. Model resolution and configurability', () => {
    it('defaults to gemini-3.5-flash-lite when GEMINI_MODEL is unset or empty', () => {
      const original = process.env.GEMINI_MODEL;
      delete process.env.GEMINI_MODEL;
      try {
        expect(DEFAULT_GEMINI_MODEL).toBe('gemini-3.5-flash-lite');
        expect(resolveGeminiModel()).toBe('gemini-3.5-flash-lite');

        process.env.GEMINI_MODEL = '   ';
        expect(resolveGeminiModel()).toBe('gemini-3.5-flash-lite');
      } finally {
        if (original !== undefined) {
          process.env.GEMINI_MODEL = original;
        } else {
          delete process.env.GEMINI_MODEL;
        }
      }
    });

    it('gracefully migrates obsolete models (gemini-3.8-flash, gemini-2.5-flash) to default gemini-3.5-flash-lite', () => {
      const original = process.env.GEMINI_MODEL;
      try {
        process.env.GEMINI_MODEL = 'gemini-3.8-flash';
        expect(resolveGeminiModel()).toBe('gemini-3.5-flash-lite');

        process.env.GEMINI_MODEL = 'gemini-2.5-flash';
        expect(resolveGeminiModel()).toBe('gemini-3.5-flash-lite');
      } finally {
        if (original !== undefined) {
          process.env.GEMINI_MODEL = original;
        } else {
          delete process.env.GEMINI_MODEL;
        }
      }
    });

    it('allows process.env.GEMINI_MODEL to override the default model with valid custom models', () => {
      const original = process.env.GEMINI_MODEL;
      try {
        process.env.GEMINI_MODEL = 'gemini-custom-enterprise';
        expect(resolveGeminiModel()).toBe('gemini-custom-enterprise');
      } finally {
        if (original !== undefined) {
          process.env.GEMINI_MODEL = original;
        } else {
          delete process.env.GEMINI_MODEL;
        }
      }
    });
  });

  describe('5. Safe structured server logging', () => {
    it('logs structured JSON containing error details and boolean hasApiKey only', () => {
      const rawError = {
        name: 'ApiError',
        status: 404,
        message: JSON.stringify({
          error: {
            code: 404,
            message: 'models/gemini-3.5-flash-lite is not found',
            status: 'NOT_FOUND',
          },
        }),
      };

      const result = logGeminiDiagnostic({
        endpoint: '/api/interpret',
        err: rawError,
        configuredModel: 'gemini-3.5-flash-lite',
        hasApiKey: true,
      });

      expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
      const loggedString = consoleErrorSpy.mock.calls[0][1];
      const loggedPayload = JSON.parse(loggedString);

      // Verify fields required by task:
      expect(loggedPayload.endpoint).toBe('/api/interpret');
      expect(loggedPayload.classification).toBe('MODEL_ERROR');
      expect(loggedPayload.error.name).toBe('ApiError');
      expect(loggedPayload.error.googleApiHttpStatus).toBe(404);
      expect(loggedPayload.error.googleApiErrorCode).toBe(404);
      expect(loggedPayload.error.googleApiErrorStatus).toBe('NOT_FOUND');
      expect(loggedPayload.config.model).toBe('gemini-3.5-flash-lite');
      expect(loggedPayload.config.isConfiguredModelUsed).toBe(true);
      expect(loggedPayload.config.hasApiKey).toBe(true);

      // Crucial security verification:
      expect(typeof loggedPayload.config.hasApiKey).toBe('boolean');
      expect(loggedString).not.toContain('AIza');
      expect(loggedString).not.toContain('password');
      expect(loggedString).not.toContain('secret');
      expect(result.clientError.code).toBe('MODEL_ERROR');
    });

    it('never logs secrets even if false key exists in error', () => {
      const secretKey = 'AIzaSyTestKeyNeverExposeMe12345';
      const rawError = new Error(`Error calling endpoint with key=${secretKey}`);

      logGeminiDiagnostic({
        endpoint: '/api/insights',
        err: rawError,
        configuredModel: 'gemini-3.5-flash-lite',
        hasApiKey: false,
      });

      const loggedString = consoleErrorSpy.mock.calls[0][1];
      expect(loggedString).not.toContain(secretKey);
      expect(loggedString).toContain('key=[REDACTED]');
    });
  });

  describe('5. Transient error identification (isTransientGeminiError)', () => {
    it('identifies HTTP 503 as transient', () => {
      const err = { status: 503, message: 'Service Unavailable' };
      expect(isTransientGeminiError(err)).toBe(true);
    });

    it('identifies canonical UNAVAILABLE status as transient', () => {
      const err = {
        message: JSON.stringify({
          error: { code: 503, status: 'UNAVAILABLE', message: 'Overloaded' },
        }),
      };
      expect(isTransientGeminiError(err)).toBe(true);
    });

    it('identifies high demand and capacity spike messages as transient', () => {
      const err = new Error(
        'This model is currently experiencing high demand. Spikes in demand are usually temporary. Please try again later.'
      );
      expect(isTransientGeminiError(err)).toBe(true);
    });

    it('identifies 502 and 504 gateway errors as transient', () => {
      expect(isTransientGeminiError({ status: 502, message: 'Bad Gateway' })).toBe(true);
      expect(isTransientGeminiError({ status: 504, message: 'Gateway Timeout' })).toBe(true);
    });

    it('identifies SDK request timeouts and connection drops as transient', () => {
      expect(isTransientGeminiError({ name: 'RequestTimeoutError', message: 'Request timed out' })).toBe(true);
      expect(isTransientGeminiError({ name: 'ConnectionError', message: 'Unable to make request' })).toBe(true);
      expect(isTransientGeminiError(new DOMException('This operation was aborted', 'AbortError'))).toBe(true);
      expect(isTransientGeminiError(new Error('Connection timed out after 10000ms'))).toBe(true);
      expect(isTransientGeminiError(new Error('fetch failed: ECONNRESET'))).toBe(true);
    });

    it('identifies 400, 401, 403, 404, and schema errors as non-transient', () => {
      expect(isTransientGeminiError({ status: 400, message: 'Invalid argument' })).toBe(false);
      expect(isTransientGeminiError({ status: 401, message: 'API key not valid' })).toBe(false);
      expect(isTransientGeminiError({ status: 403, message: 'Permission denied' })).toBe(false);
      expect(isTransientGeminiError({ status: 404, message: 'models/gemini-3.5-flash-lite is not found' })).toBe(false);
      expect(isTransientGeminiError(new Error('SyntaxError: Unexpected token'))).toBe(false);
    });
  });
});
