import {
  InsightsRequest,
  InsightsResponse,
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

    const json: InsightsResponse = await res.json();

    if (!res.ok || !json.success) {
      return {
        success: false,
        error: json.error || {
          code: res.status === 503 ? 'API_KEY_MISSING' : 'API_UNAVAILABLE',
          message: 'The insights service encountered an error.',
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
