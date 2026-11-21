import { SimulationModel, ValidatedSimulationInput, RawModelOutput } from '@/types/simulation';

/**
 * Creates a deterministic linear growth model fixture for testing engine contracts.
 */
export function createTestLinearModel(id = 'test-linear-growth'): SimulationModel {
  return {
    id,
    name: 'Test Linear Growth Model',
    description: 'Fixture model computing deterministic linear progression over discrete periods.',
    variables: [
      {
        id: 'startValue',
        label: 'Initial Value',
        type: 'number',
        required: true,
        min: 0,
        max: 1_000_000,
        unit: '$',
      },
      {
        id: 'growthRate',
        label: 'Growth Rate (%)',
        type: 'number',
        required: true,
        min: -100,
        max: 500,
        unit: '%',
      },
      {
        id: 'periods',
        label: 'Number of Periods',
        type: 'number',
        required: false,
        defaultValue: 5,
        min: 1,
        max: 50,
      },
      {
        id: 'includeBreakdown',
        label: 'Include Breakdown',
        type: 'boolean',
        required: false,
        defaultValue: true,
      },
      {
        id: 'category',
        label: 'Progression Category',
        type: 'string',
        required: false,
        defaultValue: 'baseline',
      },
    ],
    assumptions: ['Assumes constant linear progression per discrete period.'],
    limitations: ['Does not model stochastic variance or non-linear compounding.'],
    execute: (inputs: ValidatedSimulationInput): RawModelOutput => {
      const startValue = inputs.startValue as number;
      const growthRate = inputs.growthRate as number;
      const periods = inputs.periods as number;

      const dataPoints = [];
      for (let p = 0; p <= periods; p++) {
        const value = Math.round(startValue * (1 + (growthRate / 100) * p) * 100) / 100;
        dataPoints.push({
          period: p,
          label: `Period ${p}`,
          value,
        });
      }

      const finalValue = dataPoints[dataPoints.length - 1].value;
      const totalGrowth = Math.round((finalValue - startValue) * 100) / 100;

      return {
        metrics: [
          {
            id: 'initialValue',
            label: 'Starting Value',
            value: startValue,
            formattedValue: `$${startValue.toLocaleString()}`,
            unit: '$',
          },
          {
            id: 'finalValue',
            label: 'Ending Value',
            value: finalValue,
            formattedValue: `$${finalValue.toLocaleString()}`,
            unit: '$',
            changeDirection: totalGrowth >= 0 ? 'positive' : 'negative',
          },
          {
            id: 'totalGrowth',
            label: 'Total Change',
            value: totalGrowth,
            formattedValue: `${totalGrowth >= 0 ? '+' : ''}$${totalGrowth.toLocaleString()}`,
            unit: '$',
            changeDirection: totalGrowth >= 0 ? 'positive' : 'negative',
          },
        ],
        series: [
          {
            id: 'linear-trajectory',
            label: 'Value Trajectory',
            unit: '$',
            dataPoints,
          },
        ],
        assumptions: ['Calculated at periodic intervals.'],
        limitations: ['Zero transaction friction modeled.'],
      };
    },
  };
}

/**
 * Creates a model fixture that intentionally throws an error during execution.
 */
export function createThrowingModel(id = 'test-throwing-model'): SimulationModel {
  return {
    id,
    name: 'Throwing Model Fixture',
    description: 'Fixture that triggers a runtime exception during computation.',
    variables: [
      {
        id: 'param',
        label: 'Parameter',
        type: 'number',
        required: false,
        defaultValue: 10,
      },
    ],
    execute: () => {
      throw new Error('Simulated internal calculation failure');
    },
  };
}

/**
 * Creates a model fixture that returns malformed output failing schema validation.
 */
export function createMalformedOutputModel(id = 'test-malformed-model'): SimulationModel {
  return {
    id,
    name: 'Malformed Output Model Fixture',
    description: 'Fixture returning an invalid output payload to test validation safeguards.',
    variables: [],
    execute: () => {
      return {
        metrics: [
          {
            id: '', // Empty ID fails .min(1)
            label: 'Invalid Metric',
            value: 123,
            formattedValue: '123',
          },
        ],
        series: 'not-an-array' as any,
      };
    },
  };
}
