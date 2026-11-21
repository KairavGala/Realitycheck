import {
  InsightsRequest,
  InsightsResponse,
  InsightsErrorCode,
  SimulationInsights,
  SimulationInsightsSchema,
} from '../types/insights';
import { generateOfflineInsights } from './offlineInsightsGenerator';
import { SupportedModelId, SimulationResult } from '@/types/simulation';

/**
 * Client-side service communicating with the secure serverless insights API (/api/insights).
 * Performs timeout management, error classification, and strict schema verification.
 */
export async function requestSimulationInsights(
  request: InsightsRequest,
  timeoutMs = 20000
): Promise<InsightsResponse> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch('/api/insights', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    const contentType = res.headers?.get ? (res.headers.get('content-type') || '') : '';
    const isExplicitlyNonJson =
      contentType !== '' &&
      !contentType.includes('application/json') &&
      !contentType.includes('+json');

    if (isExplicitlyNonJson) {
      let code: InsightsErrorCode = 'API_UNAVAILABLE';
      let message = 'The AI insights service returned an unexpected response format.';

      if (res.status === 404) {
        code = 'API_NOT_FOUND';
        message = 'The AI insights API endpoint was not found (HTTP 404). Please verify deployment configuration.';
      } else if (res.status === 500) {
        code = 'SERVER_ERROR';
        message = 'The AI insights server encountered an internal error (HTTP 500). Please check server logs.';
      } else if (res.status === 502 || res.status === 504) {
        code = 'GATEWAY_ERROR';
        message = `The gateway or serverless function execution failed (HTTP ${res.status}).`;
      } else if (res.status === 503) {
        code = 'API_KEY_MISSING';
        message = 'The AI insights service is temporarily unavailable or Gemini API key is missing (HTTP 503).';
      } else if (!res.ok) {
        code = 'API_UNAVAILABLE';
        message = `AI insights request failed with HTTP status ${res.status}.`;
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
      let code: InsightsErrorCode = 'INVALID_JSON';
      let message = 'Failed to parse JSON response from the AI insights service.';

      if (res.status === 404) {
        code = 'API_NOT_FOUND';
        message = 'The AI insights API endpoint was not found (HTTP 404). Please verify deployment configuration.';
      } else if (res.status === 500) {
        code = 'SERVER_ERROR';
        message = 'The AI insights server encountered an internal error (HTTP 500). Please check server logs.';
      } else if (res.status === 502 || res.status === 504) {
        code = 'GATEWAY_ERROR';
        message = `The gateway or serverless function execution failed (HTTP ${res.status}).`;
      } else if (res.status === 503) {
        code = 'API_KEY_MISSING';
        message = 'The AI insights service is temporarily unavailable or Gemini API key is missing (HTTP 503).';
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
          message: json?.message || 'The AI insights service encountered an error.',
          details: `HTTP ${res.status}`,
        },
      };
    }

    // Strict schema verification of server-returned insights payload
    const validation = SimulationInsightsSchema.safeParse(json.insights);
    if (!validation.success) {
      return {
        success: false,
        error: {
          code: 'SCHEMA_VALIDATION_ERROR',
          message: 'Received an invalid response format from the AI insights service.',
          details: validation.error.format(),
        },
      };
    }

    return {
      success: true,
      insights: validation.data,
    };
  } catch (err: any) {
    clearTimeout(timeoutId);

    if (err.name === 'AbortError') {
      return {
        success: false,
        error: {
          code: 'TIMEOUT',
          message: 'AI insights request timed out. Please try again.',
        },
      };
    }

    return {
      success: false,
      error: {
        code: 'API_UNAVAILABLE',
        message: 'Could not connect to the insights service. Server may be offline or misconfigured.',
        details: err?.message || String(err),
      },
    };
  }
}

/**
 * Deterministic offline insights generator.
 * Used when live Gemini API key is not configured or when user chooses offline mode.
 */
export function requestOfflineInsights(
  scenarioId: SupportedModelId,
  inputs: Record<string, number>,
  result: SimulationResult
): SimulationInsights {
  return generateOfflineInsights(scenarioId, inputs, result);
}
