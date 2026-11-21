import { z } from 'zod';
import { SupportedModelId } from '@/types/simulation';
import { SimulationInsightsSchema } from '@/features/insights/types/insights';

export const CURRENT_SCHEMA_VERSION = 1;

export const SupportedModelIdEnum = z.enum([
  'compound-growth',
  'study-productivity',
  'business-pricing',
]);

/**
 * Metric schema matching SimulationMetric
 */
export const SimulationMetricSchema = z.object({
  id: z.string(),
  label: z.string(),
  value: z.union([z.number(), z.string()]),
  formattedValue: z.string(),
  unit: z.string().optional(),
  changeDirection: z.enum(['positive', 'negative', 'neutral']).optional(),
  description: z.string().optional(),
});

/**
 * Time-series point schema
 */
export const TimeSeriesPointSchema = z.object({
  period: z.number(),
  label: z.string(),
}).passthrough();

/**
 * Series schema
 */
export const SimulationSeriesSchema = z.object({
  id: z.string(),
  label: z.string(),
  unit: z.string().optional(),
  dataPoints: z.array(TimeSeriesPointSchema),
});

/**
 * Result snapshot schema
 */
export const SimulationResultSnapshotSchema = z.object({
  scenarioId: z.string(),
  scenarioTitle: z.string().optional(),
  metrics: z.array(SimulationMetricSchema),
  series: z.array(SimulationSeriesSchema),
  assumptions: z.array(z.string()).optional(),
  limitations: z.array(z.string()).optional(),
  calculatedAt: z.string().optional(),
}).passthrough();

/**
 * Authoritative Saved Simulation Record schema
 */
export const SavedSimulationSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1, 'Simulation name is required').max(100, 'Name cannot exceed 100 characters'),
  description: z.string().max(500, 'Description cannot exceed 500 characters').optional(),
  scenarioId: SupportedModelIdEnum,
  scenarioTitle: z.string().min(1),
  inputs: z.record(z.string(), z.number()),
  result: SimulationResultSnapshotSchema,
  assumptions: z.array(z.string()).optional(),
  limitations: z.array(z.string()).optional(),
  insights: SimulationInsightsSchema.optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  lastRunAt: z.string().optional(),
  schemaVersion: z.number().int().min(1),
});

export type SavedSimulation = z.infer<typeof SavedSimulationSchema>;

/**
 * Creation parameters
 */
export interface CreateSavedSimulationParams {
  name: string;
  description?: string;
  scenarioId: SupportedModelId;
  scenarioTitle: string;
  inputs: Record<string, number>;
  result: any;
  assumptions?: string[];
  limitations?: string[];
  insights?: any;
}

/**
 * Update parameters
 */
export interface UpdateSavedSimulationParams {
  name?: string;
  description?: string;
  inputs?: Record<string, number>;
  result?: any;
  assumptions?: string[];
  limitations?: string[];
  insights?: any;
}

/**
 * Export backup file envelope schema (used for safe import parsing)
 */
export const ExportEnvelopeSchema = z.object({
  appName: z.literal('RealityCheck'),
  version: z.number().int().min(1),
  exportedAt: z.string(),
  recordsCount: z.number().int().nonnegative().optional(),
  simulations: z.array(z.unknown()),
});

/**
 * Export backup file schema
 */
export const ExportPayloadSchema = z.object({
  appName: z.literal('RealityCheck'),
  version: z.number().int().min(1),
  exportedAt: z.string(),
  recordsCount: z.number().int().nonnegative(),
  simulations: z.array(SavedSimulationSchema),
});

export type ExportPayload = z.infer<typeof ExportPayloadSchema>;

/**
 * Import result report
 */
export interface ImportSummaryReport {
  totalFound: number;
  importedCount: number;
  duplicateCount: number;
  invalidCount: number;
  errors: Array<{ id?: string; name?: string; reason: string }>;
  importedRecords: SavedSimulation[];
}
