import {
  InterpretationRequest,
  InterpretationResponse,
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
  timeoutMs = 15000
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

    const json: InterpretationResponse = await res.json();

    if (!res.ok || !json.success) {
      return {
        success: false,
        error: json.error || {
          code: res.status === 503 ? 'API_KEY_MISSING' : 'API_UNAVAILABLE',
          message: 'The interpretation service encountered an error.',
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
