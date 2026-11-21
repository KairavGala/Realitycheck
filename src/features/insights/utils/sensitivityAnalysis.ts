import { runSimulation, getModel, registerBuiltinModels } from '../../../engine';
import type { SimulationResult, SupportedModelId } from '../../../types/simulation';

export interface SensitivityVariant {
  inputValue: number;
  inputDeltaFormatted: string;
  outcomeValue: number;
  outcomeDeltaFormatted: string;
  percentChange: number;
}

export interface SensitivityVariableItem {
  variableId: string;
  label: string;
  unit?: string;
  baselineValue: number;
  lowVariant: SensitivityVariant;
  highVariant: SensitivityVariant;
  maxAbsoluteDelta: number;
  maxAbsolutePercentChange: number;
  relativeLeveragePercent: number;
  impactTier: 'High' | 'Medium' | 'Low';
  rank: number;
}

export interface DeterministicSensitivityAnalysis {
  modelId: SupportedModelId;
  primaryMetricId: string;
  primaryMetricLabel: string;
  baselineMetricValue: number;
  baselineFormattedValue: string;
  unit?: string;
  isZeroBaseline: boolean;
  variables: SensitivityVariableItem[];
}

/**
 * Standard rounding to 2 decimal places.
 */
function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

/**
 * Formats delta numbers with explicit + / - sign.
 */
function formatDelta(val: number, unit?: string): string {
  const rounded = round2(val);
  const sign = rounded > 0 ? '+' : '';
  const numStr = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 2,
  }).format(rounded);
  return unit ? `${sign}${numStr} ${unit}` : `${sign}${numStr}`;
}

/**
 * Model-specific primary metric mappings
 */
const MODEL_PRIMARY_METRICS: Record<SupportedModelId, { metricId: string; label: string }> = {
  'compound-growth': {
    metricId: 'finalValue',
    label: 'Final Projected Value',
  },
  'study-productivity': {
    metricId: 'expectedCompletedHours',
    label: 'Expected Completed Hours',
  },
  'business-pricing': {
    metricId: 'profit',
    label: 'Estimated Monthly Profit',
  },
};

interface PerturbationSpec {
  lowDelta: (val: number) => number;
  highDelta: (val: number) => number;
  clampMin: number;
  clampMax: number;
  isInteger?: boolean;
}

/**
 * Defined realistic perturbation bounds for each model input
 */
const PERTURBATION_SPECS: Record<string, PerturbationSpec> = {
  // Compound Growth
  annualGrowthRate: {
    lowDelta: () => -2, // -2 percentage points
    highDelta: () => 2, // +2 percentage points
    clampMin: -50,
    clampMax: 1000,
  },
  monthlyContribution: {
    lowDelta: (val) => (val === 0 ? -100 : -Math.max(50, Math.round(val * 0.2))),
    highDelta: (val) => (val === 0 ? 500 : Math.max(50, Math.round(val * 0.2))),
    clampMin: 0,
    clampMax: 100_000_000,
  },
  duration: {
    lowDelta: () => -2,
    highDelta: () => 2,
    clampMin: 1,
    clampMax: 100,
    isInteger: true,
  },
  initialAmount: {
    lowDelta: (val) => (val === 0 ? -500 : -Math.max(500, Math.round(val * 0.2))),
    highDelta: (val) => (val === 0 ? 1000 : Math.max(500, Math.round(val * 0.2))),
    clampMin: 0,
    clampMax: 1_000_000_000,
  },

  // Study & Productivity
  dailyStudyHours: {
    lowDelta: () => -1,
    highDelta: () => 1,
    clampMin: 0.5,
    clampMax: 16,
  },
  studyDaysPerWeek: {
    lowDelta: () => -1,
    highDelta: () => 1,
    clampMin: 1,
    clampMax: 7,
    isInteger: true,
  },
  consistencyRate: {
    lowDelta: () => -10,
    highDelta: () => 10,
    clampMin: 0,
    clampMax: 100,
  },
  durationWeeks: {
    lowDelta: () => -4,
    highDelta: () => 4,
    clampMin: 1,
    clampMax: 520,
    isInteger: true,
  },

  // Business Pricing
  sellingPrice: {
    lowDelta: (val) => -Math.max(1, Math.round(val * 0.1)),
    highDelta: (val) => Math.max(1, Math.round(val * 0.1)),
    clampMin: 1,
    clampMax: 100_000_000,
  },
  customersPerMonth: {
    lowDelta: (val) => -Math.max(1, Math.round(val * 0.2)),
    highDelta: (val) => Math.max(1, Math.round(val * 0.2)),
    clampMin: 0,
    clampMax: 10_000_000,
    isInteger: true,
  },
  variableCostPerUnit: {
    lowDelta: (val) => -Math.max(1, Math.round(val * 0.15)),
    highDelta: (val) => Math.max(1, Math.round(val * 0.15)),
    clampMin: 0,
    clampMax: 100_000_000,
  },
  fixedMonthlyCosts: {
    lowDelta: (val) => -Math.max(100, Math.round(val * 0.2)),
    highDelta: (val) => Math.max(100, Math.round(val * 0.2)),
    clampMin: 0,
    clampMax: 1_000_000_000,
  },
  demandAdjustmentPercent: {
    lowDelta: () => -10,
    highDelta: () => 10,
    clampMin: -100,
    clampMax: 100,
  },
};

/**
 * Computes deterministic sensitivity analysis for a scenario execution.
 *
 * METHODOLOGY & IMPACT RANKING CRITERIA:
 * 1. Perturbation: Each input variable is perturbed within realistic domain boundaries
 *    (e.g., ±10%, ±20%, or unit steps), strictly clamped to the authoritative model min/max bounds.
 * 2. Deterministic Evaluation: Perturbed variants are evaluated through `runSimulation` without duplicating any model math.
 * 3. Unit-Agnostic Ranking: Variables in a model affect the *same* primary outcome metric (e.g. ₹ profit, total hours).
 *    Therefore, ranking is based on the absolute outcome swing `maxAbsoluteDelta = max(|lowDelta|, |highDelta|)`.
 *    This ensures ranking is objective, scale-independent, and robust against zero or negative baselines.
 * 4. Zero & Negative Baselines: When baseline outcome is 0 (e.g. break-even profit), percentage changes are mathematically
 *    undefined; they are set to 0 with `isZeroBaseline: true`. When baseline is non-zero, percentage changes use `|baseline|`
 *    so positive deltas denote improvement and negative deltas denote decline.
 * 5. Relative Leverage & Impact Tiers:
 *    - `relativeLeveragePercent = (maxAbsoluteDelta / topDriverDelta) * 100`
 *    - High Impact: Top driver (rank 1) or relative leverage >= 60%
 *    - Medium Impact: Relative leverage >= 25%
 *    - Low Impact: Relative leverage < 25%
 */
export function generateSensitivityAnalysis(
  modelId: SupportedModelId,
  baselineInputs: Record<string, number>,
  baselineResult: SimulationResult
): DeterministicSensitivityAnalysis {
  registerBuiltinModels();
  const modelDef = getModel(modelId);
  const primaryMetricConfig = MODEL_PRIMARY_METRICS[modelId] || {
    metricId: 'finalValue',
    label: 'Primary Outcome',
  };

  // Find baseline primary metric value
  const baselineMetric = baselineResult.metrics.find((m) => m.id === primaryMetricConfig.metricId);
  const baselineMetricValue = Number(baselineMetric?.value ?? 0);
  const baselineFormattedValue = baselineMetric?.formattedValue ?? String(baselineMetricValue);
  const metricUnit = baselineMetric?.unit;
  const isZeroBaseline = Math.abs(baselineMetricValue) < 0.0001;

  const sensitivityItems: Omit<SensitivityVariableItem, 'rank' | 'impactTier' | 'relativeLeveragePercent'>[] = [];

  const variables = modelDef?.variables || [];

  for (const variable of variables) {
    const rawVal = baselineInputs[variable.id];
    const val = typeof rawVal === 'number' && !isNaN(rawVal) ? rawVal : Number(variable.defaultValue ?? 0);

    const spec = PERTURBATION_SPECS[variable.id] || {
      lowDelta: (v: number) => -Math.max(1, Math.round(v * 0.1)),
      highDelta: (v: number) => Math.max(1, Math.round(v * 0.1)),
      clampMin: 0,
      clampMax: 1_000_000,
      isInteger: variable.step === 1,
    };

    // Authoritative model constraint clamping
    let effectiveMin = spec.clampMin;
    let effectiveMax = spec.clampMax;
    if (typeof variable.min === 'number') {
      effectiveMin = Math.max(effectiveMin, variable.min);
    }
    if (typeof variable.max === 'number') {
      effectiveMax = Math.min(effectiveMax, variable.max);
    }

    // Calculate low and high input variants
    let lowInput = val + spec.lowDelta(val);
    let highInput = val + spec.highDelta(val);

    lowInput = Math.max(effectiveMin, Math.min(effectiveMax, lowInput));
    highInput = Math.max(effectiveMin, Math.min(effectiveMax, highInput));

    if (spec.isInteger) {
      lowInput = Math.round(lowInput);
      highInput = Math.round(highInput);
    }

    // Immutability guarantee: clone baseline inputs
    const lowInputs = { ...baselineInputs, [variable.id]: lowInput };
    const highInputs = { ...baselineInputs, [variable.id]: highInput };

    const lowRun = runSimulation(modelId, lowInputs);
    const highRun = runSimulation(modelId, highInputs);

    const lowMetric = Number(
      lowRun.success
        ? lowRun.result?.metrics.find((m) => m.id === primaryMetricConfig.metricId)?.value ??
            baselineMetricValue
        : baselineMetricValue
    );

    const highMetric = Number(
      highRun.success
        ? highRun.result?.metrics.find((m) => m.id === primaryMetricConfig.metricId)?.value ??
            baselineMetricValue
        : baselineMetricValue
    );

    const lowOutcomeDelta = lowMetric - baselineMetricValue;
    const highOutcomeDelta = highMetric - baselineMetricValue;

    // Use absolute delta as primary ranking foundation
    const maxAbsoluteDelta = Math.max(Math.abs(lowOutcomeDelta), Math.abs(highOutcomeDelta));

    // Handle percentage change safely: defined only when baseline is non-zero
    const lowPercentChange = !isZeroBaseline
      ? (lowOutcomeDelta / Math.abs(baselineMetricValue)) * 100
      : 0;
    const highPercentChange = !isZeroBaseline
      ? (highOutcomeDelta / Math.abs(baselineMetricValue)) * 100
      : 0;

    const maxAbsolutePercentChange = Math.max(
      Math.abs(lowPercentChange),
      Math.abs(highPercentChange)
    );

    const inputDeltaLow = lowInput - val;
    const inputDeltaHigh = highInput - val;

    sensitivityItems.push({
      variableId: variable.id,
      label: variable.label,
      unit: variable.unit,
      baselineValue: val,
      lowVariant: {
        inputValue: lowInput,
        inputDeltaFormatted: formatDelta(inputDeltaLow, variable.unit),
        outcomeValue: round2(lowMetric),
        outcomeDeltaFormatted: formatDelta(lowOutcomeDelta, metricUnit),
        percentChange: round2(lowPercentChange),
      },
      highVariant: {
        inputValue: highInput,
        inputDeltaFormatted: formatDelta(inputDeltaHigh, variable.unit),
        outcomeValue: round2(highMetric),
        outcomeDeltaFormatted: formatDelta(highOutcomeDelta, metricUnit),
        percentChange: round2(highPercentChange),
      },
      maxAbsoluteDelta: round2(maxAbsoluteDelta),
      maxAbsolutePercentChange: round2(maxAbsolutePercentChange),
    });
  }

  // Defensible Ranking Methodology:
  // Sort primarily by absolute outcome swing (highest impact on primary metric first)
  sensitivityItems.sort((a, b) => b.maxAbsoluteDelta - a.maxAbsoluteDelta);

  const topDriverDelta = sensitivityItems[0]?.maxAbsoluteDelta ?? 1;

  // Assign relative leverage, impact tiers and ranks
  const rankedVariables: SensitivityVariableItem[] = sensitivityItems.map((item, idx) => {
    const relativeLeveragePercent =
      topDriverDelta > 0 ? round2((item.maxAbsoluteDelta / topDriverDelta) * 100) : 0;

    let impactTier: 'High' | 'Medium' | 'Low' = 'Low';
    if (idx === 0 || relativeLeveragePercent >= 60 || item.maxAbsolutePercentChange >= 25) {
      impactTier = 'High';
    } else if (relativeLeveragePercent >= 25 || item.maxAbsolutePercentChange >= 10 || idx === 1) {
      impactTier = 'Medium';
    } else {
      impactTier = 'Low';
    }

    return {
      ...item,
      relativeLeveragePercent,
      rank: idx + 1,
      impactTier,
    };
  });

  return {
    modelId,
    primaryMetricId: primaryMetricConfig.metricId,
    primaryMetricLabel: primaryMetricConfig.label,
    baselineMetricValue: round2(baselineMetricValue),
    baselineFormattedValue,
    unit: metricUnit,
    isZeroBaseline,
    variables: rankedVariables,
  };
}
