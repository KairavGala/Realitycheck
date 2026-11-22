/**
 * RealityCheck Gemini Diagnostic & Error Classification Service.
 *
 * Provides safe, structured server-side diagnostic logging for Google GenAI operations.
 * Strictly adheres to security rules:
 * - NEVER logs API keys or credentials (records only `hasApiKey: boolean`).
 * - NEVER logs authorization headers or raw request headers.
 * - NEVER logs sensitive user prompts or input payload data.
 * - Sanitizes all error messages before logging.
 * - Distinguishes authentication, permission, quota, model, network/timeout, and server errors.
 */

export type GeminiErrorCategory =
  | 'AUTHENTICATION_ERROR'
  | 'PERMISSION_ERROR'
  | 'QUOTA_ERROR'
  | 'MODEL_ERROR'
  | 'NETWORK_TIMEOUT_ERROR'
  | 'SERVER_ERROR'
  | 'UNEXPECTED_ERROR';

export interface ParsedGeminiError {
  errorName: string;
  errorMessage: string;
  googleApiHttpStatus?: number;
  googleApiErrorCode?: number | string;
  googleApiErrorStatus?: string;
  googleApiReason?: string;
}

export interface ClientErrorResult {
  code: string;
  message: string;
  httpStatusCode: number;
}

/**
 * Canonical default Gemini model for RealityCheck serverless operations.
 * Uses Google's recommended high-performance Flash-Lite model for structured JSON generation.
 */
export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

/**
 * Resolves the active Gemini model name consistently across all serverless endpoints.
 * Prioritizes `process.env.GEMINI_MODEL` if configured, falling back to `DEFAULT_GEMINI_MODEL`.
 * Gracefully migrates obsolete defaults ('gemini-3.8-flash', 'gemini-2.5-flash') to `DEFAULT_GEMINI_MODEL`.
 */
export function resolveGeminiModel(): string {
  const envModel = typeof process !== 'undefined' ? process.env?.GEMINI_MODEL?.trim() : undefined;
  if (!envModel || envModel === 'gemini-3.8-flash' || envModel === 'gemini-2.5-flash') {
    return DEFAULT_GEMINI_MODEL;
  }
  return envModel;
}

export interface GeminiDiagnosticLogPayload {
  timestamp: string;
  endpoint: string;
  classification: GeminiErrorCategory;
  error: {
    name: string;
    message: string;
    googleApiHttpStatus?: number;
    googleApiErrorCode?: number | string;
    googleApiErrorStatus?: string;
    googleApiReason?: string;
  };
  config: {
    model: string;
    isConfiguredModelUsed: boolean;
    hasApiKey: boolean;
  };
}

/**
 * Sanitizes strings to strip potential embedded API keys, tokens, or credentials.
 */
export function sanitizeMessage(raw: string): string {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .replace(/key=[a-zA-Z0-9_\-]+/gi, 'key=[REDACTED]')
    .replace(/AIza[0-9A-Za-z-_]{35}/g, '[REDACTED_API_KEY]')
    .replace(/bearer\s+[a-zA-Z0-9_\-\.]+/gi, 'Bearer [REDACTED]')
    .replace(/token=[a-zA-Z0-9_\-]+/gi, 'token=[REDACTED]');
}

/**
 * Parses raw error from @google/genai or standard runtime into structured fields.
 */
export function parseGeminiError(err: unknown): ParsedGeminiError {
  const errorObj = err as any;
  const errorName =
    errorObj?.name || (err instanceof Error ? err.constructor.name : 'UnknownError');
  let rawMessage = typeof errorObj?.message === 'string' ? errorObj.message : String(err || '');

  let googleApiHttpStatus: number | undefined =
    typeof errorObj?.status === 'number' ? errorObj.status : undefined;
  let googleApiErrorCode: number | string | undefined =
    typeof errorObj?.code === 'number' || typeof errorObj?.code === 'string'
      ? errorObj.code
      : undefined;
  let googleApiErrorStatus: string | undefined;
  let googleApiReason: string | undefined;

  // Attempt to parse JSON error payload inside error.message (standard format for @google/genai ApiError)
  try {
    const parsed = JSON.parse(rawMessage);
    if (parsed && typeof parsed === 'object' && parsed.error) {
      const gErr = parsed.error;
      if (typeof gErr.code === 'number' && !googleApiHttpStatus) {
        googleApiHttpStatus = gErr.code;
      }
      if (gErr.code !== undefined && !googleApiErrorCode) {
        googleApiErrorCode = gErr.code;
      }
      if (typeof gErr.status === 'string') {
        googleApiErrorStatus = gErr.status;
      }
      if (typeof gErr.message === 'string') {
        rawMessage = gErr.message;
      }
      if (Array.isArray(gErr.details)) {
        const errorInfo = gErr.details.find(
          (d: any) => d?.reason || d?.['@type']?.includes('ErrorInfo')
        );
        if (errorInfo?.reason && typeof errorInfo.reason === 'string') {
          googleApiReason = errorInfo.reason;
        }
      }
    }
  } catch {
    // rawMessage was not JSON, retain as is
  }

  if (!googleApiHttpStatus && typeof errorObj?.statusCode === 'number') {
    googleApiHttpStatus = errorObj.statusCode;
  }

  return {
    errorName,
    errorMessage: sanitizeMessage(rawMessage),
    googleApiHttpStatus,
    googleApiErrorCode,
    googleApiErrorStatus,
    googleApiReason,
  };
}

/**
 * Categorizes an error based on Google API status codes, canonical status, and error details.
 */
export function classifyGeminiError(parsed: ParsedGeminiError): GeminiErrorCategory {
  const { googleApiHttpStatus, googleApiErrorStatus, googleApiReason, errorMessage } = parsed;
  const msgLower = errorMessage.toLowerCase();

  // 1. Authentication errors (401, API_KEY_INVALID, unauthenticated)
  if (
    googleApiHttpStatus === 401 ||
    googleApiErrorStatus === 'UNAUTHENTICATED' ||
    googleApiReason === 'API_KEY_INVALID' ||
    googleApiReason === 'API_KEY_EXPIRED' ||
    msgLower.includes('api key not valid') ||
    msgLower.includes('invalid api key') ||
    msgLower.includes('unauthenticated')
  ) {
    return 'AUTHENTICATION_ERROR';
  }

  // 2. Permission errors (403, PERMISSION_DENIED, API_KEY_SERVICE_BLOCKED)
  if (
    googleApiHttpStatus === 403 ||
    googleApiErrorStatus === 'PERMISSION_DENIED' ||
    googleApiReason === 'API_KEY_SERVICE_BLOCKED' ||
    googleApiReason === 'SERVICE_DISABLED' ||
    msgLower.includes('permission_denied') ||
    msgLower.includes('permission denied') ||
    msgLower.includes('service_disabled') ||
    msgLower.includes('not have permission') ||
    msgLower.includes('callers without established identity')
  ) {
    return 'PERMISSION_ERROR';
  }

  // 3. Quota / Rate-limit errors (429, RESOURCE_EXHAUSTED)
  if (
    googleApiHttpStatus === 429 ||
    googleApiErrorStatus === 'RESOURCE_EXHAUSTED' ||
    googleApiReason === 'RATE_LIMIT_EXCEEDED' ||
    msgLower.includes('resource_exhausted') ||
    msgLower.includes('quota') ||
    msgLower.includes('rate limit') ||
    msgLower.includes('too many requests')
  ) {
    return 'QUOTA_ERROR';
  }

  // 4. Model errors (404, NOT_FOUND, invalid / deprecated model identifier)
  if (
    googleApiHttpStatus === 404 ||
    googleApiErrorStatus === 'NOT_FOUND' ||
    msgLower.includes('not found for api version') ||
    msgLower.includes('is not found') ||
    msgLower.includes('unsupported model') ||
    (googleApiHttpStatus === 400 && msgLower.includes('models/'))
  ) {
    return 'MODEL_ERROR';
  }

  // 5. Network / Timeout errors
  if (
    parsed.errorName === 'AbortError' ||
    parsed.errorName === 'TimeoutError' ||
    parsed.errorName === 'RequestTimeoutError' ||
    parsed.errorName === 'RequestAbortedError' ||
    parsed.errorName === 'ConnectionError' ||
    msgLower.includes('timeout') ||
    msgLower.includes('timed out') ||
    msgLower.includes('etimedout') ||
    msgLower.includes('econnrefused') ||
    msgLower.includes('econnreset') ||
    msgLower.includes('enotfound') ||
    msgLower.includes('fetch failed') ||
    msgLower.includes('unable to make request')
  ) {
    return 'NETWORK_TIMEOUT_ERROR';
  }

  // 6. Upstream Google Server errors (500, 502, 503, 504, INTERNAL, UNAVAILABLE)
  if (
    (googleApiHttpStatus !== undefined && googleApiHttpStatus >= 500) ||
    googleApiErrorStatus === 'INTERNAL' ||
    googleApiErrorStatus === 'UNAVAILABLE'
  ) {
    return 'SERVER_ERROR';
  }

  return 'UNEXPECTED_ERROR';
}

/**
 * Determines whether an error from Google Gemini is a transient, retryable error
 * (such as HTTP 503, UNAVAILABLE, or temporary capacity/demand spikes).
 * Permanent failures (400, 401, 403, 404, schema validation errors) are not retryable.
 */
export function isTransientGeminiError(err: unknown): boolean {
  if (!err) return false;
  const parsed = parseGeminiError(err);
  const status = parsed.googleApiHttpStatus;
  const errorStatus = parsed.googleApiErrorStatus;
  const msg = parsed.errorMessage.toLowerCase();
  const errorName = parsed.errorName;

  // 1. Explicit 503 status code or canonical UNAVAILABLE status
  if (status === 503 || errorStatus === 'UNAVAILABLE') {
    return true;
  }

  // 2. High-demand / temporary capacity overload text
  if (
    msg.includes('high demand') ||
    msg.includes('spikes in demand') ||
    msg.includes('temporarily unavailable') ||
    msg.includes('service unavailable')
  ) {
    return true;
  }

  // 3. Transient gateway errors
  if (status === 502 || status === 504) {
    return true;
  }

  // 4. Genuine SDK request timeouts, connection drops, and network socket aborts
  if (
    errorName === 'RequestTimeoutError' ||
    errorName === 'ConnectionError' ||
    errorName === 'TimeoutError' ||
    errorName === 'AbortError' ||
    errorName === 'RequestAbortedError' ||
    msg.includes('request timed out') ||
    msg.includes('timeout') ||
    msg.includes('timed out') ||
    msg.includes('etimedout') ||
    msg.includes('econnreset') ||
    msg.includes('econnrefused') ||
    msg.includes('fetch failed') ||
    msg.includes('unable to make request')
  ) {
    return true;
  }

  return false;
}

/**
 * Maps an internal category to safe, sanitized client-facing response codes and messages.
 */
export function mapCategoryToClientError(
  category: GeminiErrorCategory,
  endpointType: 'interpret' | 'insights' = 'interpret'
): ClientErrorResult {
  const serviceName = endpointType === 'interpret' ? 'interpretation' : 'insights';

  switch (category) {
    case 'AUTHENTICATION_ERROR':
      return {
        code: 'AUTH_ERROR',
        message: `The Gemini API key is invalid or unauthenticated. Please verify your GEMINI_API_KEY environment variable.`,
        httpStatusCode: 401,
      };
    case 'PERMISSION_ERROR':
      return {
        code: 'PERMISSION_DENIED',
        message: `Access to the Gemini ${serviceName} service was denied. Please check Google Cloud project permissions and API key restrictions.`,
        httpStatusCode: 403,
      };
    case 'QUOTA_ERROR':
      return {
        code: 'RATE_LIMITED',
        message: 'Gemini API rate limit exceeded. Please wait a moment and try again.',
        httpStatusCode: 429,
      };
    case 'MODEL_ERROR':
      return {
        code: 'MODEL_ERROR',
        message: `The configured Gemini AI model is not accessible or not found. Please verify GEMINI_MODEL configuration.`,
        httpStatusCode: 404,
      };
    case 'NETWORK_TIMEOUT_ERROR':
      return {
        code: 'API_UNAVAILABLE',
        message: `The Gemini ${serviceName} service request timed out or encountered network connectivity issues. Please try again shortly.`,
        httpStatusCode: 503,
      };
    case 'SERVER_ERROR':
      return {
        code: 'API_UNAVAILABLE',
        message: `The Gemini ${serviceName} service is temporarily unavailable or overloaded. Please try again shortly.`,
        httpStatusCode: 503,
      };
    case 'UNEXPECTED_ERROR':
    default:
      return {
        code: 'API_UNAVAILABLE',
        message: `Failed to communicate with the Gemini ${serviceName} service.`,
        httpStatusCode: 500,
      };
  }
}

/**
 * Logs a structured diagnostic entry to server stdout/stderr and returns the classified client error.
 * Strictly avoids logging sensitive secrets or user prompt content.
 */
export function logGeminiDiagnostic(params: {
  endpoint: string;
  err: unknown;
  configuredModel: string;
  hasApiKey: boolean;
  endpointType?: 'interpret' | 'insights';
}): {
  classification: GeminiErrorCategory;
  clientError: ClientErrorResult;
  parsed: ParsedGeminiError;
  logPayload: GeminiDiagnosticLogPayload;
} {
  const parsed = parseGeminiError(params.err);
  const classification = classifyGeminiError(parsed);
  const endpointType = params.endpointType || (params.endpoint.includes('insights') ? 'insights' : 'interpret');
  const clientError = mapCategoryToClientError(classification, endpointType);

  const logPayload: GeminiDiagnosticLogPayload = {
    timestamp: new Date().toISOString(),
    endpoint: params.endpoint,
    classification,
    error: {
      name: parsed.errorName,
      message: parsed.errorMessage,
      googleApiHttpStatus: parsed.googleApiHttpStatus,
      googleApiErrorCode: parsed.googleApiErrorCode,
      googleApiErrorStatus: parsed.googleApiErrorStatus,
      googleApiReason: parsed.googleApiReason,
    },
    config: {
      model: params.configuredModel,
      isConfiguredModelUsed: true,
      hasApiKey: Boolean(params.hasApiKey),
    },
  };

  // Structured log emitted to server logs for Vercel diagnostic visibility
  console.error('[RealityCheck:Diagnostic]', JSON.stringify(logPayload));

  return { classification, clientError, parsed, logPayload };
}
