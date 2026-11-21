import { GoogleGenAI } from '@google/genai';
import {
  InterpretationRequest,
  InterpretationResponse,
  ScenarioInterpretationSchema,
  SupportedModelIdEnum,
  ExtractedInputItem,
} from '../types/interpretation';
import { INTERPRETER_SYSTEM_PROMPT } from '../utils/promptTemplates';
import { getModel, registerBuiltinModels } from '../../../engine';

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
  apiKey?: string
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

  // 4. Invoke Google Gemini via official @google/genai SDK
  try {
    const ai = new GoogleGenAI({ apiKey: resolvedKey });
    const modelName = (typeof process !== 'undefined' && process.env?.GEMINI_MODEL) || 'gemini-2.5-flash';

    const userMessage = preferredModelId
      ? `User Scenario Description: "${trimmed}"\nPreferred Model Target: "${preferredModelId}"`
      : `User Scenario Description: "${trimmed}"`;

    const response = await ai.models.generateContent({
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

    const responseText = response.text?.trim();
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

    // 6. Strict Zod Schema Validation
    const validationResult = ScenarioInterpretationSchema.safeParse(parsedJson);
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
    const errorMsg = String(err?.message || err);

    if (
      errorMsg.includes('429') ||
      errorMsg.toLowerCase().includes('quota') ||
      errorMsg.toLowerCase().includes('rate limit')
    ) {
      return {
        success: false,
        error: {
          code: 'RATE_LIMITED',
          message: 'Gemini API rate limit exceeded. Please wait a moment and try again.',
        },
      };
    }

    if (errorMsg.toLowerCase().includes('timeout') || errorMsg.toLowerCase().includes('timed out')) {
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
        message: 'Failed to communicate with the Gemini interpretation service.',
      },
    };
  }
}
