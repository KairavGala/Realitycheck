/**
 * RealityCheck - Simulation Engine Contracts
 * Module M3: Simulation Engine Foundation
 */

export type VariableDataType = 'number' | 'boolean' | 'string';

export type SupportedModelId = 'compound-growth' | 'study-productivity' | 'business-pricing';

/**
 * Variable definition contract for simulation models
 */
export interface SimulationVariable {
  id: string;
  label: string;
  type: VariableDataType;
  required: boolean;
  defaultValue?: number | boolean | string;
  min?: number;
  max?: number;
  exclusiveMin?: boolean;
  exclusiveMax?: boolean;
  step?: number;
  unit?: string;
  description?: string;
  aliases?: string[];
}

/**
 * User-provided raw or partial simulation inputs
 */
export type SimulationInput = Record<string, unknown>;

/**
 * Strictly validated and default-populated input values
 */
export type ValidatedSimulationInput = Record<string, number | boolean | string>;

/**
 * High-level formatted metric returned by a simulation model
 */
export interface SimulationMetric {
  id: string;
  label: string;
  value: number | string;
  formattedValue: string;
  unit?: string;
  changeDirection?: 'positive' | 'negative' | 'neutral';
  description?: string;
}

/**
 * Individual data point along a simulation time-series
 */
export interface TimeSeriesPoint {
  period: number;
  label: string;
  [metricKey: string]: number | string;
}

/**
 * Time-series data series for graphing and comparative analysis
 */
export interface SimulationSeries {
  id: string;
  label: string;
  unit?: string;
  dataPoints: TimeSeriesPoint[];
}

/**
 * Metadata recorded during simulation execution
 */
export interface SimulationMetadata {
  scenarioId: string;
  modelId: string;
  engineVersion: string;
  executedAt: string;
  executionDurationMs: number;
  appliedDefaults: Record<string, number | boolean | string>;
  rawInputs: SimulationInput;
}

/**
 * Standardized error representation for the simulation engine
 */
export interface SimulationError {
  code:
    | 'UNKNOWN_SCENARIO'
    | 'MISSING_REQUIRED_INPUT'
    | 'INVALID_INPUT_TYPE'
    | 'OUT_OF_BOUNDS'
    | 'VALIDATION_FAILED'
    | 'MODEL_EXECUTION_ERROR'
    | 'INVALID_OUTPUT';
  message: string;
  field?: string;
  details?: Record<string, unknown>;
}

/**
 * Raw output object produced by an executable model
 */
export interface RawModelOutput {
  metrics: SimulationMetric[];
  series: SimulationSeries[];
  assumptions?: string[];
  limitations?: string[];
}

/**
 * Standardized complete simulation result produced by the engine runner
 */
export interface SimulationResult {
  scenarioId: string;
  status: 'success';
  metrics: SimulationMetric[];
  series: SimulationSeries[];
  metadata: SimulationMetadata;
  assumptions: string[];
  limitations: string[];
}

/**
 * Contract for registered simulation models
 */
export interface SimulationModel {
  id: string;
  name: string;
  description: string;
  variables: SimulationVariable[];
  assumptions?: string[];
  limitations?: string[];
  execute: (inputs: ValidatedSimulationInput) => RawModelOutput;
}

/**
 * Structured response envelope returned by the engine runner
 */
export interface SimulationExecutionResponse {
  success: boolean;
  result?: SimulationResult;
  errors?: SimulationError[];
}
