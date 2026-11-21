import { ComparisonModelId } from '../types/comparison';
import { getModel, registerBuiltinModels } from '@/engine';

export interface ValidationOutput {
  isValid: boolean;
  errors: Record<string, string>;
}

/**
 * Validates scenario configuration inputs against the authoritative
 * simulation model variable definitions registered in the engine.
 *
 * Reuses the engine's model definitions as the single source of truth for:
 * - Variable existence and labels
 * - Numeric boundaries (min, max, exclusiveMin, exclusiveMax)
 * - Required presence in the comparison UI
 * - Step/integer constraints
 */
export function validateConfigInputs(
  modelId: ComparisonModelId | string,
  inputs: Record<string, number | '' | undefined>
): ValidationOutput {
  // Ensure model is registered (auto-registers built-ins if needed)
  let model = getModel(modelId);
  if (!model) {
    registerBuiltinModels();
    model = getModel(modelId);
  }

  const errors: Record<string, string> = {};

  if (!model) {
    errors._model = `Unknown simulation model "${modelId}".`;
    return { isValid: false, errors };
  }

  for (const variable of model.variables) {
    const rawVal = inputs[variable.id];

    // 1. Required presence check in comparison UI
    if (rawVal === '' || rawVal === undefined || rawVal === null) {
      errors[variable.id] = `${variable.label} is required.`;
      continue;
    }

    const numVal = Number(rawVal);
    if (!Number.isFinite(numVal)) {
      errors[variable.id] = `${variable.label} must be a valid number.`;
      continue;
    }

    // 2. Minimum boundary check from authoritative model variable definition
    if (variable.min !== undefined) {
      const isMinViolation = variable.exclusiveMin
        ? numVal <= variable.min
        : numVal < variable.min;

      if (isMinViolation) {
        if (variable.exclusiveMin) {
          errors[variable.id] = `${variable.label} must be greater than ${variable.min}${variable.unit === '%' ? '%' : ''}.`;
        } else if (variable.min === 0) {
          errors[variable.id] = `${variable.label} must be non-negative (>= 0).`;
        } else {
          errors[variable.id] = `${variable.label} must be at least ${variable.min}${variable.unit === '%' ? '%' : ''}.`;
        }
        continue;
      }
    }

    // 3. Maximum boundary check from authoritative model variable definition
    if (variable.max !== undefined) {
      const isMaxViolation = variable.exclusiveMax
        ? numVal >= variable.max
        : numVal > variable.max;

      if (isMaxViolation) {
        if (variable.exclusiveMax) {
          errors[variable.id] = `${variable.label} must be less than ${variable.max}${variable.unit === '%' ? '%' : ''}.`;
        } else {
          errors[variable.id] = `${variable.label} cannot exceed ${variable.max}${variable.unit === '%' ? '%' : ''}.`;
        }
        continue;
      }
    }

    // 4. Integer constraint check (e.g. whole study days, whole weeks)
    if (variable.step === 1 && !Number.isInteger(numVal)) {
      errors[variable.id] = `${variable.label} must be a whole integer.`;
      continue;
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}
