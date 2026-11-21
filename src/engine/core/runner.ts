import {
  SimulationInput,
  SimulationExecutionResponse,
  SimulationResult,
} from '@/types/simulation';
import { getModel, getRegisteredModelIds } from './registry';
import { validateSimulationInputs } from '../validation/validator';
import { rawModelOutputSchema } from '../validation/schemas';
import {
  registerBuiltinModels,
  COMPOUND_GROWTH_SCENARIO_ID,
  STUDY_PRODUCTIVITY_SCENARIO_ID,
  BUSINESS_PRICING_SCENARIO_ID,
} from '../models';

export const ENGINE_VERSION = '1.0.0';

/**
 * Standardized simulation engine execution runner.
 *
 * Orchestrates:
 * 1. Scenario resolution from the model registry
 * 2. Strict input validation and default value injection
 * 3. Safe model calculation execution
 * 4. Output schema validation via Zod
 * 5. Metadata compilation and response assembly
 *
 * @param scenarioId - Unique identifier of the registered scenario model
 * @param rawInputs - User-supplied raw input variables
 * @returns Standardized SimulationExecutionResponse
 */
export function runSimulation(
  scenarioId: string,
  rawInputs: SimulationInput = {}
): SimulationExecutionResponse {
  const startTime =
    typeof performance !== 'undefined' && performance.now
      ? performance.now()
      : Date.now();

  // 1. Resolve model from registry (auto-ensures built-in models)
  const BUILTIN_IDS = [
    COMPOUND_GROWTH_SCENARIO_ID,
    STUDY_PRODUCTIVITY_SCENARIO_ID,
    BUSINESS_PRICING_SCENARIO_ID,
  ];
  let model = getModel(scenarioId);
  if (!model && BUILTIN_IDS.includes(scenarioId)) {
    registerBuiltinModels();
    model = getModel(scenarioId);
  }

  if (!model) {
    return {
      success: false,
      errors: [
        {
          code: 'UNKNOWN_SCENARIO',
          message: `Simulation scenario "${scenarioId}" is not registered in the engine.`,
          details: {
            scenarioId,
            registeredScenarios: getRegisteredModelIds(),
          },
        },
      ],
    };
  }

  // 2. Validate inputs and populate defaults
  const validation = validateSimulationInputs(model.variables, rawInputs);
  if (!validation.success) {
    return {
      success: false,
      errors: validation.errors,
    };
  }

  // 3. Execute model safely
  let rawOutput;
  try {
    rawOutput = model.execute(validation.validatedInputs);
  } catch (err: unknown) {
    const errorMessage =
      err instanceof Error ? err.message : typeof err === 'string' ? err : 'Unknown runtime error';

    return {
      success: false,
      errors: [
        {
          code: 'MODEL_EXECUTION_ERROR',
          message: `Model execution failed for scenario "${scenarioId}": ${errorMessage}`,
          details: {
            scenarioId,
            error: errorMessage,
          },
        },
      ],
    };
  }

  // 4. Validate model output with Zod
  const outputParse = rawModelOutputSchema.safeParse(rawOutput);
  if (!outputParse.success) {
    return {
      success: false,
      errors: [
        {
          code: 'INVALID_OUTPUT',
          message: `Model "${scenarioId}" returned malformed simulation output.`,
          details: {
            scenarioId,
            issues: outputParse.error.issues,
          },
        },
      ],
    };
  }

  // 5. Calculate execution duration
  const endTime =
    typeof performance !== 'undefined' && performance.now
      ? performance.now()
      : Date.now();
  const durationMs = Math.max(0, Math.round((endTime - startTime) * 100) / 100);

  const validatedData = outputParse.data;

  // Merge assumptions and limitations cleanly
  const assumptions = Array.from(
    new Set([
      ...(model.assumptions || []),
      ...(validatedData.assumptions || []),
    ])
  );

  const limitations = Array.from(
    new Set([
      ...(model.limitations || []),
      ...(validatedData.limitations || []),
    ])
  );

  // 6. Assemble complete simulation result
  const result: SimulationResult = {
    scenarioId,
    status: 'success',
    metrics: validatedData.metrics,
    series: validatedData.series,
    metadata: {
      scenarioId,
      modelId: model.id,
      engineVersion: ENGINE_VERSION,
      executedAt: new Date().toISOString(),
      executionDurationMs: durationMs,
      appliedDefaults: validation.appliedDefaults,
      rawInputs,
    },
    assumptions,
    limitations,
  };

  return {
    success: true,
    result,
  };
}
