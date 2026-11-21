import { GoogleGenAI } from '@google/genai';
import {
  InsightsRequest,
  InsightsResponse,
  SimulationInsightsSchema,
  SupportedInsightsModelIdEnum,
} from '../types/insights';
import { generateSensitivityAnalysis } from '../utils/sensitivityAnalysis';
import { runSimulation } from '../../../engine';

export const INSIGHTS_SYSTEM_PROMPT = `You are RealityCheck's Senior Decision Analyst AI.
RealityCheck is a model-driven, deterministic simulation engine.

You will receive:
1. Scenario Model ID and Title
2. Validated simulation inputs
3. Exact baseline simulation metrics calculated by the mathematical engine
4. Pre-computed deterministic sensitivity analysis demonstrating outcome swings under bounded variations

STRICT BOUNDARIES:
- All numbers, baseline metrics, and sensitivity delta figures provided in the prompt are GROUND TRUTH calculated by the deterministic simulation engine.
- You must NEVER invent new primary outcome numbers, NEVER contradict the provided metrics or sensitivity values, and NEVER claim calculations the engine did not produce.
- Your role is to synthesize these deterministic findings into actionable, professional analytical commentary that helps users understand *what drives their results*.

OUTPUT FORMAT REQUIREMENTS:
Return ONLY a valid JSON object matching this schema:
{
  "summary": "1-2 sentence executive overview explaining the primary outcome and overall dynamic.",
  "keyTakeaway": "Single standout decision takeaway highlighting the highest-leverage insight.",
  "drivers": [
    {
      "variableId": "variable_id",
      "label": "Human-readable label",
      "rank": 1,
      "impactTier": "High" | "Medium" | "Low",
      "direction": "positive" | "negative" | "neutral",
      "explanation": "Clear analytical sentence explaining why this variable drives the outcome."
    }
  ],
  "sensitivities": [
    {
      "variableId": "variable_id",
      "label": "Human-readable label",
      "unit": "optional unit",
      "baselineValue": 100,
      "lowVariant": {
        "inputValue": 80,
        "inputDeltaFormatted": "-20%",
        "outcomeValue": 1500,
        "outcomeDeltaFormatted": "-₹500",
        "percentChange": -25
      },
      "highVariant": {
        "inputValue": 120,
        "inputDeltaFormatted": "+20%",
        "outcomeValue": 2500,
        "outcomeDeltaFormatted": "+₹500",
        "percentChange": 25
      },
      "insight": "Concise interpretation of the sensitivity range for this variable."
    }
  ],
  "whatIfScenarios": [
    {
      "title": "Short descriptive scenario title",
      "description": "Context and rationale for exploring this variation.",
      "change": "Explicit input change (e.g. +₹1,000/mo or +1 hr/day)",
      "expectedImpact": "Quantified or directional expected impact based on sensitivity",
      "tradeoffOrObservation": "Practical tradeoff, sacrifice, or behavioral consideration"
    }
  ],
  "assumptionsAndLimitations": [
    {
      "category": "Assumption" | "Limitation" | "Risk",
      "title": "Clear concise title",
      "description": "Important real-world factor not captured by the mathematical model."
    }
  ],
  "mode": "ai",
  "modelUsed": "gemini-2.5-flash",
  "generatedAt": "ISO date string"
}
`;

/**
 * Server-side Gemini insights executor.
 * Evaluates simulation outputs using the official Gemini SDK
 * and validates structured outputs strictly with Zod schemas.
 */
export async function executeGeminiInsights(
  request: InsightsRequest,
  apiKey?: string
): Promise<InsightsResponse> {
  // 1. Validate request structure
  if (!request || typeof request !== 'object') {
    return {
      success: false,
      error: {
        code: 'INVALID_REQUEST',
        message: 'Request body must be an object containing simulation results.',
      },
    };
  }

  const modelValidation = SupportedInsightsModelIdEnum.safeParse(request.scenarioId);
  if (!modelValidation.success) {
    return {
      success: false,
      error: {
        code: 'INVALID_MODEL_ID',
        message: `Model ID "${request.scenarioId}" is not supported. Supported models: compound-growth, study-productivity, business-pricing.`,
      },
    };
  }

  if (!request.inputs || typeof request.inputs !== 'object') {
    return {
      success: false,
      error: {
        code: 'INVALID_REQUEST',
        message: 'Inputs object is required.',
      },
    };
  }

  // 2. Check server-side API Key
  const resolvedKey =
    apiKey || (typeof process !== 'undefined' ? process.env?.GEMINI_API_KEY : undefined);

  if (!resolvedKey) {
    return {
      success: false,
      error: {
        code: 'API_KEY_MISSING',
        message:
          'Gemini API key is not configured. Please set GEMINI_API_KEY in your server environment to enable live AI insights.',
      },
    };
  }

  // 3. Trust Boundary Enforcement:
  // Sanitize inputs strictly against registered model schema and execute authoritative server simulation.
  // The server NEVER blindly trusts numerical outputs or sensitivity analysis supplied by the browser client.
  const { getModel, registerBuiltinModels } = await import('../../../engine');
  registerBuiltinModels();
  const modelDef = getModel(request.scenarioId);
  if (!modelDef) {
    return {
      success: false,
      error: {
        code: 'INVALID_MODEL_ID',
        message: `Model ID "${request.scenarioId}" is not registered in the simulation engine.`,
      },
    };
  }

  // Strip unexpected/injected fields and enforce finite numeric values
  const sanitizedInputs: Record<string, number> = {};
  for (const variable of modelDef.variables) {
    const rawVal = request.inputs[variable.id];
    if (typeof rawVal === 'number' && Number.isFinite(rawVal)) {
      sanitizedInputs[variable.id] = rawVal;
    } else if (rawVal !== undefined && !isNaN(Number(rawVal)) && Number.isFinite(Number(rawVal))) {
      sanitizedInputs[variable.id] = Number(rawVal);
    } else {
      sanitizedInputs[variable.id] = Number(variable.defaultValue ?? 0);
    }
  }

  // Execute authoritative server simulation run
  const simulationRun = runSimulation(request.scenarioId, sanitizedInputs);
  if (!simulationRun.success || !simulationRun.result) {
    const errorDetails =
      simulationRun.errors && simulationRun.errors.length > 0
        ? simulationRun.errors.map((e) => e.message).join('; ')
        : 'Supplied simulation inputs violate model validation rules.';
    return {
      success: false,
      error: {
        code: 'INVALID_REQUEST',
        message: `Invalid simulation inputs: ${errorDetails}`,
      },
    };
  }

  // Calculate authoritative deterministic sensitivity on the server
  const verifiedMetrics = simulationRun.result.metrics.map((m) => ({
    id: m.id,
    label: m.label,
    value: Number(m.value),
    formattedValue: m.formattedValue,
    unit: m.unit,
  }));

  const verifiedSensitivity = generateSensitivityAnalysis(
    request.scenarioId,
    sanitizedInputs,
    simulationRun.result
  );

  // 4. Construct grounded user prompt using ONLY server-verified numbers
  const userContent = JSON.stringify(
    {
      scenarioId: request.scenarioId,
      scenarioTitle: request.scenarioTitle || modelDef.name,
      inputs: sanitizedInputs,
      metrics: verifiedMetrics,
      deterministicSensitivity: verifiedSensitivity,
    },
    null,
    2
  );

  // 5. Invoke Google Gemini via official @google/genai SDK
  try {
    const ai = new GoogleGenAI({ apiKey: resolvedKey });
    const modelName =
      (typeof process !== 'undefined' && process.env?.GEMINI_MODEL) || 'gemini-2.5-flash';

    const response = await ai.models.generateContent({
      model: modelName,
      contents: [
        {
          role: 'user',
          parts: [{ text: userContent }],
        },
      ],
      config: {
        systemInstruction: INSIGHTS_SYSTEM_PROMPT,
        responseMimeType: 'application/json',
        temperature: 0.2, // Low temperature for factual synthesis
      },
    });

    const responseText = response.text?.trim();
    if (!responseText) {
      throw new Error('Gemini returned an empty insights response.');
    }

    // 6. Parse raw JSON
    let parsedJson: any;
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

    // Ensure mode and modelUsed are correctly stamped
    parsedJson.mode = 'ai';
    parsedJson.modelUsed = modelName;
    if (!parsedJson.generatedAt) {
      parsedJson.generatedAt = new Date().toISOString();
    }

    // 7. Strict Zod Schema Verification
    const validationResult = SimulationInsightsSchema.safeParse(parsedJson);
    if (!validationResult.success) {
      return {
        success: false,
        error: {
          code: 'SCHEMA_VALIDATION_ERROR',
          message: 'AI insights response failed strict schema verification.',
          details: validationResult.error.format(),
        },
      };
    }

    return {
      success: true,
      insights: validationResult.data,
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
          message: 'AI insights request timed out. Please try again.',
        },
      };
    }

    return {
      success: false,
      error: {
        code: 'API_UNAVAILABLE',
        message: 'Failed to communicate with the Gemini insights service.',
      },
    };
  }
}
