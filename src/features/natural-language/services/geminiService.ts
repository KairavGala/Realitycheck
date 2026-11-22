import { GoogleGenAI } from '@google/genai';
import {
  InterpretationRequest,
  InterpretationResponse,
  InterpretationErrorCode,
  ScenarioInterpretationSchema,
  SupportedModelIdEnum,
  ExtractedInputItem,
} from '../types/interpretation';
import { INTERPRETER_SYSTEM_PROMPT } from '../utils/promptTemplates';
import { getModel, registerBuiltinModels } from '../../../engine';
import {
  logGeminiDiagnostic,
  resolveGeminiModel,
  isTransientGeminiError,
} from '../../../services/geminiDiagnostics';

export interface InterpretationRetryOptions {
  maxRetries?: number;
  baseDelaysMs?: number[];
  sleepFn?: (ms: number) => Promise<void>;
}

function calculateRetryDelay(attemptIndex: number, baseDelaysMs: number[]): number {
  const base = baseDelaysMs[attemptIndex] ?? 500;
  // Short exponential backoff with ~10-20% jitter
  const jitter = Math.floor(Math.random() * (base * 0.2));
  return base + jitter;
}

/**
 * Normalizes raw JSON returned by Gemini before schema validation.
 * Converts null values on optional properties to undefined and ensures array defaults,
 * preventing validation failures from LLM null outputs on optional fields.
 */
export function normalizeRawInterpretationJson(data: unknown): unknown {
  if (!data || typeof data !== 'object') {
    return data;
  }

  const obj = { ...(data as Record<string, any>) };

  if (obj.extractedInputs && typeof obj.extractedInputs === 'object') {
    const normalizedInputs: Record<string, any> = {};
    for (const [key, item] of Object.entries(obj.extractedInputs)) {
      if (item && typeof item === 'object') {
        const normalizedItem = { ...(item as Record<string, any>) };
        if (normalizedItem.originalTextSnippet === null) {
          delete normalizedItem.originalTextSnippet;
        }
        if (normalizedItem.unit === null) {
          delete normalizedItem.unit;
        }
        normalizedInputs[key] = normalizedItem;
      } else {
        normalizedInputs[key] = item;
      }
    }
    obj.extractedInputs = normalizedInputs;
  }

  if (obj.missingInputs === null) {
    obj.missingInputs = [];
  }
  if (obj.ambiguousFields === null) {
    obj.ambiguousFields = [];
  }
  if (obj.assumptions === null) {
    obj.assumptions = [];
  }
  if (obj.clarificationQuestions === null) {
    obj.clarificationQuestions = [];
  }

  return obj;
}

/**
 * Server-side interpretation handler.
 * Evaluates natural-language situation descriptions using the official Gemini SDK
 * and validates structured outputs strictly with Zod schemas and registered model contracts.
 *
 * @param request - Natural-language prompt and optional preferred model
 * @param apiKey - Gemini API key (supplied exclusively from server-side environment)
 */
export async function executeGeminiInterpretation(
  request: InterpretationRequest,
  apiKey?: string,
  retryOptions?: InterpretationRetryOptions
): Promise<InterpretationResponse> {
  const { prompt, preferredModelId } = request;

  // 1. Validate prompt constraints
  if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0) {
    return {
      success: false,
      error: {
        code: 'EMPTY_PROMPT',
        message: 'Please provide a description of your hypothetical scenario.',
      },
    };
  }

  const trimmed = prompt.trim();
  if (trimmed.length > 2000) {
    return {
      success: false,
      error: {
        code: 'PROMPT_TOO_LONG',
        message: 'Scenario description exceeds the 2,000 character limit. Please shorten your prompt.',
      },
    };
  }

  // 2. Validate preferredModelId if specified
  if (preferredModelId !== undefined && preferredModelId !== null) {
    const modelValidation = SupportedModelIdEnum.safeParse(preferredModelId);
    if (!modelValidation.success) {
      return {
        success: false,
        error: {
          code: 'INVALID_MODEL_ID',
          message: `Model ID "${preferredModelId}" is not supported.`,
        },
      };
    }
  }

  // 3. Check server-side API Key
  const resolvedKey = apiKey || (typeof process !== 'undefined' ? process.env?.GEMINI_API_KEY : undefined);

  if (!resolvedKey) {
    return {
      success: false,
      error: {
        code: 'API_KEY_MISSING',
        message:
          'Gemini API key is not configured. Please set GEMINI_API_KEY in your server environment to enable live AI interpretation.',
      },
    };
  }

  // 4. Invoke Google Gemini via official @google/genai SDK with bounded retry for transient errors
  const modelName = resolveGeminiModel();

  try {
    const ai = new GoogleGenAI({
      apiKey: resolvedKey,
      httpOptions: {
        timeout: 10000,
      },
    });

    const userMessage = preferredModelId
      ? `User Scenario Description: "${trimmed}"\nPreferred Model Target: "${preferredModelId}"`
      : `User Scenario Description: "${trimmed}"`;

    const maxRetries = retryOptions?.maxRetries ?? 1;
    const baseDelaysMs = retryOptions?.baseDelaysMs ?? [500];
    const sleepFn =
      retryOptions?.sleepFn ??
      ((ms: number) => new Promise((resolve) => setTimeout(resolve, ms)));

    let response: any;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        response = await ai.models.generateContent({
          model: modelName,
          contents: [
            {
              role: 'user',
              parts: [{ text: userMessage }],
            },
          ],
          config: {
            systemInstruction: INTERPRETER_SYSTEM_PROMPT,
            responseMimeType: 'application/json',
            temperature: 0.1, // Low temperature for deterministic, consistent extraction
          },
        });
        break; // Generation succeeded
      } catch (err: unknown) {
        const isTransient = isTransientGeminiError(err);
        const canRetry = isTransient && attempt < maxRetries;

        if (canRetry) {
          const delay = calculateRetryDelay(attempt, baseDelaysMs);
          await sleepFn(delay);
          continue;
        }

        // Permanent failure or max retries exhausted: rethrow to be caught by diagnostic logger
        throw err;
      }
    }

    const responseText = response?.text?.trim();
    if (!responseText) {
      throw new Error('Gemini returned an empty response.');
    }

    // 5. Parse raw JSON
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(responseText);
    } catch {
      return {
        success: false,
        error: {
          code: 'SCHEMA_VALIDATION_ERROR',
          message: 'Gemini returned malformed non-JSON data.',
        },
      };
    }

    // 6. Strict Zod Schema Validation with pre-normalization
    const normalizedJson = normalizeRawInterpretationJson(parsedJson);
    const validationResult = ScenarioInterpretationSchema.safeParse(normalizedJson);
    if (!validationResult.success) {
      return {
        success: false,
        error: {
          code: 'SCHEMA_VALIDATION_ERROR',
          message: 'Interpreted data failed strict schema verification.',
          details: validationResult.error.format(),
        },
      };
    }

    const rawData = validationResult.data;

    // 7. Data Integrity Filtering: Ensure ONLY registered variables for selectedModelId enter state
    registerBuiltinModels();
    const modelDef = getModel(rawData.selectedModelId);
    if (!modelDef) {
      return {
        success: false,
        error: {
          code: 'INVALID_MODEL_ID',
          message: `Model "${rawData.selectedModelId}" is not registered in the simulation engine.`,
        },
      };
    }

    const validVariableIds = new Set(modelDef.variables.map((v) => v.id));
    const sanitizedExtracted: Record<string, ExtractedInputItem> = {};

    // Only keep recognized model variables (rejects hallucinated or unexpected fields)
    for (const [key, item] of Object.entries(rawData.extractedInputs)) {
      if (validVariableIds.has(key)) {
        sanitizedExtracted[key] = item;
      }
    }

    // Ensure all model variables exist; if omitted by AI, populate with authoritative engine defaults
    const sanitizedMissing = [...(rawData.missingInputs || [])];
    for (const variable of modelDef.variables) {
      if (!sanitizedExtracted[variable.id]) {
        sanitizedExtracted[variable.id] = {
          value: Number(variable.defaultValue ?? 0),
          source: 'default',
          label: variable.label,
          unit: variable.unit,
        };
        if (!sanitizedMissing.some((m) => m.fieldId === variable.id)) {
          sanitizedMissing.push({
            fieldId: variable.id,
            label: variable.label,
            defaultValue: variable.defaultValue,
            unit: variable.unit,
            description: variable.description,
          });
        }
      }
    }

    return {
      success: true,
      interpretation: {
        ...rawData,
        extractedInputs: sanitizedExtracted,
        missingInputs: sanitizedMissing,
      },
    };
  } catch (err: any) {
    const { clientError } = logGeminiDiagnostic({
      endpoint: '/api/interpret',
      err,
      configuredModel: modelName,
      hasApiKey: Boolean(resolvedKey),
      endpointType: 'interpret',
    });

    return {
      success: false,
      error: {
        code: clientError.code as InterpretationErrorCode,
        message: clientError.message,
      },
    };
  }
}
