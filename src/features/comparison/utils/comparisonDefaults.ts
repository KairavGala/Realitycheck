import { ComparisonConfig, ComparisonModelId } from '../types/comparison';

export const CONFIG_PALETTE = [
  '#648CFF', // 0: Blue (Baseline)
  '#35C99A', // 1: Emerald (Alternative A)
  '#F0B65A', // 2: Amber (Alternative B)
  '#A78BFA', // 3: Purple (Alternative C)
];

export const MIN_CONFIGS = 2;
export const MAX_CONFIGS = 4;

export const DEFAULT_MODEL_INPUTS: Record<ComparisonModelId, Record<string, number>> = {
  'compound-growth': {
    initialAmount: 10000,
    monthlyContribution: 2000,
    annualGrowthRate: 8,
    duration: 10,
  },
  'study-productivity': {
    dailyStudyHours: 4,
    studyDaysPerWeek: 6,
    consistencyRate: 80,
    durationWeeks: 12,
  },
  'business-pricing': {
    sellingPrice: 500,
    customersPerMonth: 100,
    variableCostPerUnit: 200,
    fixedMonthlyCosts: 15000,
    demandAdjustmentPercent: 0,
  },
};

export const ALTERNATIVE_MODEL_INPUTS: Record<ComparisonModelId, Record<string, number>> = {
  'compound-growth': {
    initialAmount: 10000,
    monthlyContribution: 3000,
    annualGrowthRate: 10,
    duration: 10,
  },
  'study-productivity': {
    dailyStudyHours: 5,
    studyDaysPerWeek: 5,
    consistencyRate: 85,
    durationWeeks: 12,
  },
  'business-pricing': {
    sellingPrice: 650,
    customersPerMonth: 90,
    variableCostPerUnit: 220,
    fixedMonthlyCosts: 15000,
    demandAdjustmentPercent: 0,
  },
};

export function getInitialConfigs(modelId: ComparisonModelId): ComparisonConfig[] {
  return [
    {
      id: 'config-1',
      name: 'Baseline',
      color: CONFIG_PALETTE[0],
      inputs: { ...DEFAULT_MODEL_INPUTS[modelId] },
      errors: {},
      result: null,
      isStale: false,
      executionError: null,
    },
    {
      id: 'config-2',
      name: 'Alternative A',
      color: CONFIG_PALETTE[1],
      inputs: { ...ALTERNATIVE_MODEL_INPUTS[modelId] },
      errors: {},
      result: null,
      isStale: false,
      executionError: null,
    },
  ];
}

const DEFAULT_NAMES = ['Baseline', 'Alternative A', 'Alternative B', 'Alternative C'];

export function createNewConfig(
  _modelId: ComparisonModelId,
  existingConfigs: ComparisonConfig[]
): ComparisonConfig | null {
  if (existingConfigs.length >= MAX_CONFIGS) {
    return null;
  }

  const index = existingConfigs.length;
  const name = DEFAULT_NAMES[index] || `Alternative ${String.fromCharCode(65 + index - 1)}`;
  const color = CONFIG_PALETTE[index] || CONFIG_PALETTE[0];
  const lastConfig = existingConfigs[existingConfigs.length - 1];

  return {
    id: `config-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    name,
    color,
    inputs: { ...lastConfig.inputs },
    errors: {},
    result: null,
    isStale: false,
    executionError: null,
  };
}
