import { describe, it, expect } from 'vitest';
import { validateConfigInputs } from './comparisonValidation';
import { registerModel, unregisterModel } from '@/engine';
import { SimulationModel } from '@/types/simulation';

describe('Comparison Input Validation (M7)', () => {
  describe('Compound Growth', () => {
    it('validates valid compound growth inputs', () => {
      const res = validateConfigInputs('compound-growth', {
        initialAmount: 10000,
        monthlyContribution: 2000,
        annualGrowthRate: 8,
        duration: 10,
      });
      expect(res.isValid).toBe(true);
      expect(res.errors).toEqual({});
    });

    it('rejects invalid compound growth boundaries', () => {
      const res = validateConfigInputs('compound-growth', {
        initialAmount: -100,
        monthlyContribution: -50,
        annualGrowthRate: -105,
        duration: 0,
      });
      expect(res.isValid).toBe(false);
      expect(res.errors.initialAmount).toBeDefined();
      expect(res.errors.monthlyContribution).toBeDefined();
      expect(res.errors.annualGrowthRate).toBeDefined();
      expect(res.errors.duration).toBeDefined();
    });
  });

  describe('Study & Productivity', () => {
    it('validates valid study & productivity inputs', () => {
      const res = validateConfigInputs('study-productivity', {
        dailyStudyHours: 4,
        studyDaysPerWeek: 6,
        consistencyRate: 80,
        durationWeeks: 12,
      });
      expect(res.isValid).toBe(true);
      expect(res.errors).toEqual({});
    });

    it('rejects invalid study & productivity boundaries', () => {
      const res = validateConfigInputs('study-productivity', {
        dailyStudyHours: 0,
        studyDaysPerWeek: 8,
        consistencyRate: 150,
        durationWeeks: 600,
      });
      expect(res.isValid).toBe(false);
      expect(res.errors.dailyStudyHours).toBeDefined();
      expect(res.errors.studyDaysPerWeek).toBeDefined();
      expect(res.errors.consistencyRate).toBeDefined();
      expect(res.errors.durationWeeks).toBeDefined();
    });
  });

  describe('Business Pricing', () => {
    it('validates valid business pricing inputs', () => {
      const res = validateConfigInputs('business-pricing', {
        sellingPrice: 500,
        customersPerMonth: 100,
        variableCostPerUnit: 200,
        fixedMonthlyCosts: 15000,
        demandAdjustmentPercent: 0,
      });
      expect(res.isValid).toBe(true);
      expect(res.errors).toEqual({});
    });

    it('rejects invalid business pricing boundaries', () => {
      const res = validateConfigInputs('business-pricing', {
        sellingPrice: 0,
        customersPerMonth: -5,
        variableCostPerUnit: -10,
        fixedMonthlyCosts: -100,
        demandAdjustmentPercent: 120,
      });
      expect(res.isValid).toBe(false);
      expect(res.errors.sellingPrice).toBeDefined();
      expect(res.errors.customersPerMonth).toBeDefined();
      expect(res.errors.variableCostPerUnit).toBeDefined();
      expect(res.errors.fixedMonthlyCosts).toBeDefined();
      expect(res.errors.demandAdjustmentPercent).toBeDefined();
    });
  });

  describe('Authoritative Model Definition Adherence', () => {
    const customModelId = 'test-dynamic-model';

    const mockCustomModel: SimulationModel = {
      id: customModelId,
      name: 'Dynamic Test Model',
      description: 'Model registered at runtime for testing validation decoupling',
      variables: [
        {
          id: 'customThreshold',
          label: 'Custom Threshold Metric',
          type: 'number',
          required: true,
          min: 25,
          max: 75,
          unit: 'pts',
        },
        {
          id: 'discreteCycles',
          label: 'Discrete Cycles',
          type: 'number',
          required: true,
          step: 1,
          min: 1,
          max: 10,
        },
      ],
      assumptions: [],
      limitations: [],
      execute: () => ({ metrics: [], series: [] }),
    };

    it('validates inputs against dynamic model registered in modelRegistry', () => {
      registerModel(mockCustomModel);

      // Value within boundaries
      const valid = validateConfigInputs(customModelId, {
        customThreshold: 50,
        discreteCycles: 5,
      });
      expect(valid.isValid).toBe(true);

      // Value below min
      const belowMin = validateConfigInputs(customModelId, {
        customThreshold: 20,
        discreteCycles: 5,
      });
      expect(belowMin.isValid).toBe(false);
      expect(belowMin.errors.customThreshold).toContain('must be at least 25');

      // Value above max
      const aboveMax = validateConfigInputs(customModelId, {
        customThreshold: 80,
        discreteCycles: 5,
      });
      expect(aboveMax.isValid).toBe(false);
      expect(aboveMax.errors.customThreshold).toContain('cannot exceed 75');

      // Non-integer for step: 1
      const nonInt = validateConfigInputs(customModelId, {
        customThreshold: 50,
        discreteCycles: 3.5,
      });
      expect(nonInt.isValid).toBe(false);
      expect(nonInt.errors.discreteCycles).toContain('must be a whole integer');

      // Clean up
      unregisterModel(customModelId);
    });

    it('returns error when model ID does not exist in registry', () => {
      const res = validateConfigInputs('completely-unknown-model-xyz', {
        anyField: 123,
      });
      expect(res.isValid).toBe(false);
      expect(res.errors._model).toContain('Unknown simulation model');
    });
  });
});
