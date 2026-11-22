import { z } from 'zod';

export const SupportedInsightsModelIdEnum = z.enum([
  'compound-growth',
  'study-productivity',
  'business-pricing',
]);

/**
 * Driver schema
 */
export const InsightDriverItemSchema = z.object({
  variableId: z.string().min(1),
  label: z.string().min(1),
  rank: z.number().int().min(1),
  impactTier: z.enum(['High', 'Medium', 'Low']),
  direction: z.enum(['positive', 'negative', 'neutral']),
  explanation: z.string().min(1),
});

export type InsightDriverItem = z.infer<typeof InsightDriverItemSchema>;

/**
 * Sensitivity entry schema
 */
export const SensitivityVariantSchema = z.object({
  inputValue: z.number(),
  inputDeltaFormatted: z.string(),
  outcomeValue: z.number(),
  outcomeDeltaFormatted: z.string(),
  percentChange: z.number(),
});

export const InsightSensitivityItemSchema = z.object({
  variableId: z.string().min(1),
  label: z.string().min(1),
  unit: z.string().optional(),
  baselineValue: z.number(),
  lowVariant: SensitivityVariantSchema,
  highVariant: SensitivityVariantSchema,
  insight: z.string().min(1),
});

export type InsightSensitivityItem = z.infer<typeof InsightSensitivityItemSchema>;

/**
 * What-if scenario schema
 */
export const InsightWhatIfItemSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  change: z.string().min(1),
  expectedImpact: z.string().min(1),
  tradeoffOrObservation: z.string().min(1),
});

export type InsightWhatIfItem = z.infer<typeof InsightWhatIfItemSchema>;

/**
 * Assumption / Limitation / Risk schema
 */
export const InsightAssumptionItemSchema = z.object({
  category: z.enum(['Assumption', 'Limitation', 'Risk']),
  title: z.string().min(1),
  description: z.string().min(1),
});

export type InsightAssumptionItem = z.infer<typeof InsightAssumptionItemSchema>;

/**
 * Complete Structured Simulation Insights schema
 */
export const SimulationInsightsSchema = z.object({
  summary: z.string().min(1),
  keyTakeaway: z.string().min(1),
  drivers: z.array(InsightDriverItemSchema).min(1),
  sensitivities: z.array(InsightSensitivityItemSchema).min(1),
  whatIfScenarios: z.array(InsightWhatIfItemSchema).min(1),
  assumptionsAndLimitations: z.array(InsightAssumptionItemSchema).min(1),
  mode: z.enum(['ai', 'offline']),
  modelUsed: z.string().optional(),
  generatedAt: z.string().min(1),
});

export type SimulationInsights = z.infer<typeof SimulationInsightsSchema>;

/**
 * Metric item for request
 */
export const InsightMetricItemSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  value: z.number(),
  formattedValue: z.string().min(1),
  unit: z.string().optional(),
});

/**
 * API Request Schema for POST /api/insights
 */
export const InsightsRequestSchema = z.object({
  scenarioId: SupportedInsightsModelIdEnum,
  scenarioTitle: z.string().min(1),
  inputs: z.record(z.string(), z.number()),
  metrics: z.array(InsightMetricItemSchema).min(1),
  sensitivity: z.any().optional(), // DeterministicSensitivityAnalysis
});

export type InsightsRequest = z.infer<typeof InsightsRequestSchema>;

export type InsightsErrorCode =
  | 'API_KEY_MISSING'
  | 'AUTH_ERROR'
  | 'PERMISSION_DENIED'
  | 'MODEL_ERROR'
  | 'EMPTY_REQUEST'
  | 'INVALID_REQUEST'
  | 'INVALID_JSON'
  | 'INVALID_MODEL_ID'
  | 'SCHEMA_VALIDATION_ERROR'
  | 'RATE_LIMITED'
  | 'TIMEOUT'
  | 'API_UNAVAILABLE'
  | 'API_NOT_FOUND'
  | 'SERVER_ERROR'
  | 'GATEWAY_ERROR'
  | 'GENERAL_ERROR';

export interface InsightsResponse {
  success: boolean;
  insights?: SimulationInsights;
  error?: {
    code: InsightsErrorCode;
    message: string;
    details?: any;
  };
}
