import { z } from 'zod';
import {
  SimulationMetric,
  TimeSeriesPoint,
  SimulationSeries,
  RawModelOutput,
} from '@/types/simulation';

/**
 * Zod schema for validating individual SimulationMetric items
 */
export const simulationMetricSchema: z.ZodType<SimulationMetric> = z.object({
  id: z.string().min(1, 'Metric ID cannot be empty'),
  label: z.string().min(1, 'Metric label cannot be empty'),
  value: z.union([z.number(), z.string()]),
  formattedValue: z.string(),
  unit: z.string().optional(),
  changeDirection: z.enum(['positive', 'negative', 'neutral']).optional(),
  description: z.string().optional(),
});

/**
 * Zod schema for validating individual time-series points
 */
export const timeSeriesPointSchema: z.ZodType<TimeSeriesPoint> = z
  .object({
    period: z.number(),
    label: z.string(),
  })
  .catchall(z.union([z.number(), z.string()]));

/**
 * Zod schema for validating a SimulationSeries
 */
export const simulationSeriesSchema: z.ZodType<SimulationSeries> = z.object({
  id: z.string().min(1, 'Series ID cannot be empty'),
  label: z.string().min(1, 'Series label cannot be empty'),
  unit: z.string().optional(),
  dataPoints: z.array(timeSeriesPointSchema),
});

/**
 * Zod schema for validating the output returned by a model execution
 */
export const rawModelOutputSchema: z.ZodType<RawModelOutput> = z.object({
  metrics: z.array(simulationMetricSchema),
  series: z.array(simulationSeriesSchema),
  assumptions: z.array(z.string()).optional(),
  limitations: z.array(z.string()).optional(),
});
