import { describe, it, expect, beforeEach } from 'vitest';
import {
  registerModel,
  unregisterModel,
  getModel,
  hasModel,
  getRegisteredModelIds,
  clearRegistry,
  runSimulation,
  validateSimulationInputs,
  ENGINE_VERSION,
} from './index';
import {
  createTestLinearModel,
  createThrowingModel,
  createMalformedOutputModel,
} from './models/fixtures/testModel';

describe('Simulation Engine Foundation (M3)', () => {
  beforeEach(() => {
    clearRegistry();
  });

  describe('Model Registry', () => {
    it('1. registers, retrieves, and checks existence of models', () => {
      const model = createTestLinearModel('test-model-1');
      expect(hasModel('test-model-1')).toBe(false);

      registerModel(model);

      expect(hasModel('test-model-1')).toBe(true);
      expect(getModel('test-model-1')).toBe(model);
      expect(getRegisteredModelIds()).toEqual(['test-model-1']);

      const removed = unregisterModel('test-model-1');
      expect(removed).toBe(true);
      expect(hasModel('test-model-1')).toBe(false);
      expect(getModel('test-model-1')).toBeUndefined();
    });

    it('handles registering invalid models with descriptive exceptions', () => {
      expect(() => registerModel(null as any)).toThrowError(
        'Cannot register invalid model: model must be an object.'
      );
      expect(() => registerModel({ id: '' } as any)).toThrowError(
        'Cannot register model: model must possess a non-empty string "id".'
      );
      expect(() => registerModel({ id: 'bad', execute: 'not-func' } as any)).toThrowError(
        'Cannot register model "bad": execute must be a function.'
      );
    });
  });

  describe('Engine Runner & Execution Flow', () => {
    it('2. returns UNKNOWN_SCENARIO error when scenario ID is not registered', () => {
      const response = runSimulation('non-existent-scenario', { startValue: 1000 });

      expect(response.success).toBe(false);
      expect(response.result).toBeUndefined();
      expect(response.errors).toBeDefined();
      expect(response.errors).toHaveLength(1);
      expect(response.errors![0].code).toBe('UNKNOWN_SCENARIO');
      expect(response.errors![0].message).toContain('non-existent-scenario');
    });

    it('3. returns MISSING_REQUIRED_INPUT error when required input is omitted', () => {
      const model = createTestLinearModel('required-check');
      registerModel(model);

      // startValue and growthRate are required; neither provided
      const response = runSimulation('required-check', {});

      expect(response.success).toBe(false);
      expect(response.result).toBeUndefined();
      expect(response.errors).toBeDefined();
      expect(response.errors!.length).toBeGreaterThanOrEqual(1);

      const fieldErrors = response.errors!.map((e) => e.field);
      expect(fieldErrors).toContain('startValue');
      expect(fieldErrors).toContain('growthRate');
      expect(response.errors![0].code).toBe('MISSING_REQUIRED_INPUT');
    });

    it('4. automatically applies default values for omitted optional variables', () => {
      const model = createTestLinearModel('defaults-check');
      registerModel(model);

      const response = runSimulation('defaults-check', {
        startValue: 1000,
        growthRate: 10,
        // periods, includeBreakdown, and category are omitted
      });

      expect(response.success).toBe(true);
      expect(response.result).toBeDefined();
      const meta = response.result!.metadata;

      expect(meta.appliedDefaults).toEqual({
        periods: 5,
        includeBreakdown: true,
        category: 'baseline',
      });

      // Confirm calculation used the default 5 periods (periods 0 to 5 = 6 points)
      const series = response.result!.series[0];
      expect(series.dataPoints).toHaveLength(6);
      expect(series.dataPoints[5].period).toBe(5);
    });

    it('5. returns OUT_OF_BOUNDS error when numerical inputs violate min or max constraints', () => {
      const model = createTestLinearModel('bounds-check');
      registerModel(model);

      // min for startValue is 0; max for growthRate is 500
      const belowMinResponse = runSimulation('bounds-check', {
        startValue: -50,
        growthRate: 10,
      });

      expect(belowMinResponse.success).toBe(false);
      expect(belowMinResponse.errors![0].code).toBe('OUT_OF_BOUNDS');
      expect(belowMinResponse.errors![0].field).toBe('startValue');

      const aboveMaxResponse = runSimulation('bounds-check', {
        startValue: 100,
        growthRate: 999,
      });

      expect(aboveMaxResponse.success).toBe(false);
      expect(aboveMaxResponse.errors![0].code).toBe('OUT_OF_BOUNDS');
      expect(aboveMaxResponse.errors![0].field).toBe('growthRate');
    });

    it('6. returns INVALID_INPUT_TYPE error for NaN, wrong primitives, or invalid types', () => {
      const model = createTestLinearModel('type-check');
      registerModel(model);

      const nanResponse = runSimulation('type-check', {
        startValue: NaN,
        growthRate: 10,
      });
      expect(nanResponse.success).toBe(false);
      expect(nanResponse.errors![0].code).toBe('INVALID_INPUT_TYPE');
      expect(nanResponse.errors![0].field).toBe('startValue');

      const stringForNumberResponse = runSimulation('type-check', {
        startValue: '1000' as any,
        growthRate: 10,
      });
      expect(stringForNumberResponse.success).toBe(false);
      expect(stringForNumberResponse.errors![0].code).toBe('INVALID_INPUT_TYPE');
      expect(stringForNumberResponse.errors![0].field).toBe('startValue');

      const nonBooleanResponse = runSimulation('type-check', {
        startValue: 1000,
        growthRate: 10,
        includeBreakdown: 'yes' as any,
      });
      expect(nonBooleanResponse.success).toBe(false);
      expect(nonBooleanResponse.errors![0].code).toBe('INVALID_INPUT_TYPE');
      expect(nonBooleanResponse.errors![0].field).toBe('includeBreakdown');
    });

    it('7. successfully executes a valid scenario and returns standardized result', () => {
      const model = createTestLinearModel('standard-exec');
      registerModel(model);

      const response = runSimulation('standard-exec', {
        startValue: 1000,
        growthRate: 10,
        periods: 3,
      });

      expect(response.success).toBe(true);
      expect(response.errors).toBeUndefined();

      const result = response.result!;
      expect(result.scenarioId).toBe('standard-exec');
      expect(result.status).toBe('success');

      // Validate metrics
      expect(result.metrics.length).toBeGreaterThan(0);
      const finalMetric = result.metrics.find((m) => m.id === 'finalValue');
      expect(finalMetric).toBeDefined();
      expect(finalMetric!.value).toBe(1300); // 1000 * (1 + 0.1 * 3) = 1300
      expect(finalMetric!.formattedValue).toBe('$1,300');
      expect(finalMetric!.changeDirection).toBe('positive');

      // Validate time-series
      expect(result.series).toHaveLength(1);
      expect(result.series[0].id).toBe('linear-trajectory');
      expect(result.series[0].dataPoints).toHaveLength(4); // periods 0, 1, 2, 3
      expect(result.series[0].dataPoints[0].value).toBe(1000);
      expect(result.series[0].dataPoints[3].value).toBe(1300);

      // Validate metadata
      expect(result.metadata.scenarioId).toBe('standard-exec');
      expect(result.metadata.modelId).toBe('standard-exec');
      expect(result.metadata.engineVersion).toBe(ENGINE_VERSION);
      expect(typeof result.metadata.executedAt).toBe('string');
      expect(result.metadata.executionDurationMs).toBeGreaterThanOrEqual(0);

      // Validate merged assumptions and limitations
      expect(result.assumptions).toContain('Assumes constant linear progression per discrete period.');
      expect(result.assumptions).toContain('Calculated at periodic intervals.');
      expect(result.limitations).toContain('Does not model stochastic variance or non-linear compounding.');
    });

    it('8. produces strictly deterministic results across repeated executions', () => {
      const model = createTestLinearModel('deterministic-test');
      registerModel(model);

      const inputs = {
        startValue: 5000,
        growthRate: 7.5,
        periods: 10,
      };

      const run1 = runSimulation('deterministic-test', inputs);
      const run2 = runSimulation('deterministic-test', inputs);

      expect(run1.success).toBe(true);
      expect(run2.success).toBe(true);

      // Compare calculations
      expect(run1.result!.metrics).toEqual(run2.result!.metrics);
      expect(run1.result!.series).toEqual(run2.result!.series);
      expect(run1.result!.assumptions).toEqual(run2.result!.assumptions);
      expect(run1.result!.limitations).toEqual(run2.result!.limitations);
      expect(run1.result!.metadata.appliedDefaults).toEqual(run2.result!.metadata.appliedDefaults);
    });

    it('9. catches runtime exceptions thrown by model and returns MODEL_EXECUTION_ERROR', () => {
      const throwingModel = createThrowingModel('error-throwing-scenario');
      registerModel(throwingModel);

      const response = runSimulation('error-throwing-scenario', {});

      expect(response.success).toBe(false);
      expect(response.result).toBeUndefined();
      expect(response.errors).toBeDefined();
      expect(response.errors).toHaveLength(1);
      expect(response.errors![0].code).toBe('MODEL_EXECUTION_ERROR');
      expect(response.errors![0].message).toContain('Simulated internal calculation failure');
    });

    it('10. validates model output against schema and returns INVALID_OUTPUT for malformed results', () => {
      const malformedModel = createMalformedOutputModel('malformed-output-scenario');
      registerModel(malformedModel);

      const response = runSimulation('malformed-output-scenario', {});

      expect(response.success).toBe(false);
      expect(response.result).toBeUndefined();
      expect(response.errors).toBeDefined();
      expect(response.errors).toHaveLength(1);
      expect(response.errors![0].code).toBe('INVALID_OUTPUT');
      expect(response.errors![0].message).toContain('malformed simulation output');
    });
  });

  describe('Isolated Input Validator', () => {
    it('validates string types and handles multiple errors at once', () => {
      const variables = [
        { id: 'v1', label: 'V1', type: 'string' as const, required: true },
        { id: 'v2', label: 'V2', type: 'number' as const, required: true, min: 10 },
      ];

      const res = validateSimulationInputs(variables, {
        v1: 12345, // wrong type
        v2: 5, // out of bounds
      });

      expect(res.success).toBe(false);
      if (!res.success) {
        expect(res.errors).toHaveLength(2);
        expect(res.errors[0].code).toBe('INVALID_INPUT_TYPE');
        expect(res.errors[1].code).toBe('OUT_OF_BOUNDS');
      }
    });
  });
});
