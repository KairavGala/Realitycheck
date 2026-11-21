/**
 * RealityCheck Simulation Engine
 * Module M3: Simulation Engine Foundation
 * Module M4: Compound Growth Simulation
 * Module M6: Additional Simulation Models (Study & Productivity, Business Pricing)
 *
 * Public API for the calculation engine, model registry, validation schemas, and execution runner.
 */

import { registerBuiltinModels } from './models';

// Core Engine Runner & Registry
export {
  runSimulation,
  ENGINE_VERSION,
} from './core/runner';

export {
  modelRegistry,
  registerModel,
  unregisterModel,
  getModel,
  hasModel,
  getRegisteredModelIds,
  clearRegistry,
} from './core/registry';

// Validation
export {
  validateSimulationInputs,
  type InputValidationResult,
  type ValidationSuccess,
  type ValidationFailure,
} from './validation/validator';

export {
  simulationMetricSchema,
  timeSeriesPointSchema,
  simulationSeriesSchema,
  rawModelOutputSchema,
} from './validation/schemas';

// Built-in Simulation Models
export {
  compoundGrowthModel,
  COMPOUND_GROWTH_SCENARIO_ID,
  calculateCompoundGrowthPoint,
  studyProductivityModel,
  STUDY_PRODUCTIVITY_SCENARIO_ID,
  calculateStudyProductivity,
  businessPricingModel,
  BUSINESS_PRICING_SCENARIO_ID,
  calculateBusinessPricing,
  registerBuiltinModels,
} from './models';

// Engine Types & Contracts
export type {
  VariableDataType,
  SimulationVariable,
  SimulationInput,
  ValidatedSimulationInput,
  SimulationMetric,
  TimeSeriesPoint,
  SimulationSeries,
  SimulationMetadata,
  SimulationError,
  RawModelOutput,
  SimulationResult,
  SimulationModel,
  SimulationExecutionResponse,
} from '@/types/simulation';

// Auto-register built-in models
registerBuiltinModels();
