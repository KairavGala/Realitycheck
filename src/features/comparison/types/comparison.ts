import { SimulationResult } from '@/types/simulation';

export type ComparisonModelId =
  | 'compound-growth'
  | 'study-productivity'
  | 'business-pricing';

export type MetricDesirability = 'higher-is-better' | 'lower-is-better' | 'neutral';

export interface ComparisonConfig<TInputs = Record<string, number | ''>> {
  id: string;
  name: string;
  color: string;
  inputs: TInputs;
  errors: Record<string, string>;
  result: SimulationResult | null;
  isStale: boolean;
  executionError?: string | null;
}

export interface MetricComparisonRow {
  id: string;
  label: string;
  unit?: string;
  desirability?: MetricDesirability;
  values: Record<
    string,
    {
      rawValue: number | string;
      formattedValue: string;
      changeDirection?: 'positive' | 'negative' | 'neutral';
      isBest?: boolean;
      deltaFromBaseline?: {
        absoluteDelta: number;
        formattedDelta: string;
        percentDelta?: number;
        isFavorable?: boolean;
      };
    }
  >;
  description?: string;
}

export interface ComparisonSummary {
  headline: string;
  topPerformerName: string;
  metricComparison: string;
  tradeoffAnalysis: string;
  riskNotice?: string;
}

export interface ChartSeriesPoint {
  period: number;
  label: string;
  [configId: string]: number | string;
}

export interface BusinessPricingBarPoint {
  configId: string;
  configName: string;
  color: string;
  revenue: number;
  variableCosts: number;
  fixedCosts: number;
  totalCosts: number;
  profit: number;
}
