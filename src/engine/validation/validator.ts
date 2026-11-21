import {
  SimulationVariable,
  SimulationInput,
  ValidatedSimulationInput,
  SimulationError,
} from '@/types/simulation';

export interface ValidationSuccess {
  success: true;
  validatedInputs: ValidatedSimulationInput;
  appliedDefaults: Record<string, number | boolean | string>;
}

export interface ValidationFailure {
  success: false;
  errors: SimulationError[];
}

export type InputValidationResult = ValidationSuccess | ValidationFailure;

/**
 * Validates user-provided simulation inputs against model variable definitions.
 * Performs type enforcement, range boundary checks, required field checks,
 * and populates defaults for omitted optional inputs.
 */
export function validateSimulationInputs(
  variables: SimulationVariable[],
  rawInputs: SimulationInput = {}
): InputValidationResult {
  const errors: SimulationError[] = [];
  const validatedInputs: ValidatedSimulationInput = {};
  const appliedDefaults: Record<string, number | boolean | string> = {};

  for (const variable of variables) {
    let rawValue = rawInputs[variable.id];
    if ((rawValue === undefined || rawValue === null || rawValue === '') && variable.aliases) {
      for (const alias of variable.aliases) {
        if (rawInputs[alias] !== undefined && rawInputs[alias] !== null && rawInputs[alias] !== '') {
          rawValue = rawInputs[alias];
          break;
        }
      }
    }
    const isProvided = rawValue !== undefined && rawValue !== null && rawValue !== '';

    // 1. Missing Input Detection for Required Variables
    if (!isProvided) {
      if (variable.required) {
        if (variable.defaultValue !== undefined) {
          // If a required variable has a fallback default, apply it
          validatedInputs[variable.id] = variable.defaultValue;
          appliedDefaults[variable.id] = variable.defaultValue;
        } else {
          errors.push({
            code: 'MISSING_REQUIRED_INPUT',
            message: `Required input "${variable.label}" (${variable.id}) was not provided.`,
            field: variable.id,
          });
        }
        continue;
      } else {
        // Optional variable omitted: apply default if defined
        if (variable.defaultValue !== undefined) {
          validatedInputs[variable.id] = variable.defaultValue;
          appliedDefaults[variable.id] = variable.defaultValue;
        }
        continue;
      }
    }

    // 2. Type Validation & Boundary Checks
    switch (variable.type) {
      case 'number': {
        // Must be a valid finite number
        if (typeof rawValue !== 'number' || Number.isNaN(rawValue) || !Number.isFinite(rawValue)) {
          errors.push({
            code: 'INVALID_INPUT_TYPE',
            message: `Input "${variable.label}" (${variable.id}) must be a valid finite number. Received: ${String(rawValue)}`,
            field: variable.id,
            details: { expectedType: 'number', receivedValue: rawValue },
          });
          continue;
        }

        const numVal = rawValue;

        // Minimum boundary check
        if (variable.min !== undefined) {
          const isViolation = variable.exclusiveMin ? numVal <= variable.min : numVal < variable.min;
          if (isViolation) {
            errors.push({
              code: 'OUT_OF_BOUNDS',
              message: variable.exclusiveMin
                ? `Input "${variable.label}" (${variable.id}) must be greater than ${variable.min}. Received: ${numVal}`
                : `Input "${variable.label}" (${variable.id}) must be at least ${variable.min}. Received: ${numVal}`,
              field: variable.id,
              details: { min: variable.min, actual: numVal, exclusiveMin: variable.exclusiveMin },
            });
            continue;
          }
        }

        // Maximum boundary check
        if (variable.max !== undefined) {
          const isViolation = variable.exclusiveMax ? numVal >= variable.max : numVal > variable.max;
          if (isViolation) {
            errors.push({
              code: 'OUT_OF_BOUNDS',
              message: variable.exclusiveMax
                ? `Input "${variable.label}" (${variable.id}) must be less than ${variable.max}. Received: ${numVal}`
                : `Input "${variable.label}" (${variable.id}) cannot exceed ${variable.max}. Received: ${numVal}`,
              field: variable.id,
              details: { max: variable.max, actual: numVal, exclusiveMax: variable.exclusiveMax },
            });
            continue;
          }
        }

        validatedInputs[variable.id] = numVal;
        break;
      }

      case 'boolean': {
        if (typeof rawValue !== 'boolean') {
          errors.push({
            code: 'INVALID_INPUT_TYPE',
            message: `Input "${variable.label}" (${variable.id}) must be a boolean (true or false). Received: ${String(rawValue)}`,
            field: variable.id,
            details: { expectedType: 'boolean', receivedValue: rawValue },
          });
          continue;
        }

        validatedInputs[variable.id] = rawValue;
        break;
      }

      case 'string': {
        if (typeof rawValue !== 'string') {
          errors.push({
            code: 'INVALID_INPUT_TYPE',
            message: `Input "${variable.label}" (${variable.id}) must be a text string. Received: ${String(rawValue)}`,
            field: variable.id,
            details: { expectedType: 'string', receivedValue: rawValue },
          });
          continue;
        }

        validatedInputs[variable.id] = rawValue;
        break;
      }

      default: {
        errors.push({
          code: 'VALIDATION_FAILED',
          message: `Unknown variable data type "${(variable as any).type}" for input "${variable.id}".`,
          field: variable.id,
        });
      }
    }
  }

  if (errors.length > 0) {
    return {
      success: false,
      errors,
    };
  }

  return {
    success: true,
    validatedInputs,
    appliedDefaults,
  };
}
