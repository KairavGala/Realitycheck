import {
  InterpretationRequest,
  InterpretationResponse,
  InterpretationErrorCode,
  ScenarioInterpretation,
  ScenarioInterpretationSchema,
} from '../types/interpretation';
import { interpretScenarioHeuristic } from '../utils/heuristicParser';

/**
 * Client-side service communicating with the secure serverless interpretation API (/api/interpret).
 * Performs timeout management, error classification, and strict schema verification.
 */
export async function requestScenarioInterpretation(
  request: InterpretationRequest,
  timeoutMs = 30000
): Promise<InterpretationResponse> {
  const { prompt, preferredModelId } = request;

  if (!prompt || prompt.trim().length === 0) {
    return {
      success: false,
      error: {
        code: 'EMPTY_PROMPT',
        message: 'Please provide a scenario description.',
      },
    };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch('/api/interpret', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ prompt, preferredModelId }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    const contentType = res.headers?.get ? (res.headers.get('content-type') || '') : '';
    const isExplicitlyNonJson =
      contentType !== '' &&
      !contentType.includes('application/json') &&
      !contentType.includes('+json');

    if (isExplicitlyNonJson) {
      let code: InterpretationErrorCode = 'API_UNAVAILABLE';
      let message = 'The interpretation service returned an unexpected response format.';

      if (res.status === 404) {
        code = 'API_NOT_FOUND';
        message = 'The interpretation API endpoint was not found (HTTP 404). Please verify deployment configuration.';
      } else if (res.status === 500) {
        code = 'SERVER_ERROR';
        message = 'The interpretation server encountered an internal error (HTTP 500). Please check server logs.';
      } else if (res.status === 502 || res.status === 504) {
        code = 'GATEWAY_ERROR';
        message = `The gateway or serverless function execution failed (HTTP ${res.status}).`;
      } else if (res.status === 503) {
        code = 'API_KEY_MISSING';
        message = 'The interpretation service is temporarily unavailable or Gemini API key is missing (HTTP 503).';
      } else if (!res.ok) {
        code = 'API_UNAVAILABLE';
        message = `Interpretation request failed with HTTP status ${res.status}.`;
      }

      return {
        success: false,
        error: {
          code,
          message,
          details: `HTTP ${res.status} (${contentType || 'non-json'})`,
        },
      };
    }

    let json: any;
    try {
      json = await res.json();
    } catch (parseErr: any) {
      let code: InterpretationErrorCode = 'INVALID_JSON';
      let message = 'Failed to parse JSON response from the interpretation service.';

      if (res.status === 404) {
        code = 'API_NOT_FOUND';
        message = 'The interpretation API endpoint was not found (HTTP 404). Please verify deployment configuration.';
      } else if (res.status === 500) {
        code = 'SERVER_ERROR';
        message = 'The interpretation server encountered an internal error (HTTP 500). Please check server logs.';
      } else if (res.status === 502 || res.status === 504) {
        code = 'GATEWAY_ERROR';
        message = `The gateway or serverless function execution failed (HTTP ${res.status}).`;
      } else if (res.status === 503) {
        code = 'API_KEY_MISSING';
        message = 'The interpretation service is temporarily unavailable or Gemini API key is missing (HTTP 503).';
      }

      return {
        success: false,
        error: {
          code,
          message,
          details: `HTTP ${res.status} - ${parseErr?.message || String(parseErr)}`,
        },
      };
    }

    if (!res.ok || !json.success) {
      return {
        success: false,
        error: json.error || {
          code:
            res.status === 503
              ? 'API_KEY_MISSING'
              : res.status === 404
              ? 'API_NOT_FOUND'
              : res.status >= 500
              ? 'SERVER_ERROR'
              : 'API_UNAVAILABLE',
          message: json?.message || 'The interpretation service encountered an error.',
          details: `HTTP ${res.status}`,
        },
      };
    }

    // Strict schema verification of server-returned interpretation payload
    const validation = ScenarioInterpretationSchema.safeParse(json.interpretation);
    if (!validation.success) {
      return {
        success: false,
        error: {
          code: 'SCHEMA_VALIDATION_ERROR',
          message: 'Received an invalid response format from the interpretation service.',
          details: validation.error.format(),
        },
      };
    }

    return {
      success: true,
      interpretation: validation.data,
    };
  } catch (err: any) {
    clearTimeout(timeoutId);

    if (err.name === 'AbortError') {
      return {
        success: false,
        error: {
          code: 'TIMEOUT',
          message: 'Interpretation request timed out. Please try again.',
        },
      };
    }

    return {
      success: false,
      error: {
        code: 'API_UNAVAILABLE',
        message: 'Could not connect to the interpretation service. Server may be offline or misconfigured.',
        details: err?.message || String(err),
      },
    };
  }
}

/**
 * Deterministic offline/preset interpretation.
 * Used for demo scenarios, automated testing, or when live Gemini credentials are not configured in the host environment.
 */
export function requestOfflineInterpretation(
  prompt: string,
  preferredModelId?: ScenarioInterpretation['selectedModelId']
): ScenarioInterpretation {
  return interpretScenarioHeuristic(prompt, preferredModelId);
}
