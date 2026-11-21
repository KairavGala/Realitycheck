import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useScenarioInterpretation } from './useScenarioInterpretation';
import { BrowserRouter } from 'react-router-dom';
import React from 'react';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <BrowserRouter>{children}</BrowserRouter>
);

describe('useScenarioInterpretation Hook & Model Switching Integrity Audit', () => {
  it('1. correctly initializes and accepts interpretation for Compound Growth', () => {
    const { result } = renderHook(() => useScenarioInterpretation(''), { wrapper });

    act(() => {
      result.current.interpretWithDemo(
        'I have ₹50,000 saved and can invest ₹5,000 every month for 10 years at 8% annual growth.'
      );
    });

    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(result.current.status).toBe('review');
    expect(result.current.interpretation?.selectedModelId).toBe('compound-growth');
    expect(result.current.editedInputs.initialAmount).toBe(50000);
    expect(result.current.editedInputs.monthlyContribution).toBe(5000);
    expect(result.current.editedInputs.annualGrowthRate).toBe(8);
    expect(result.current.editedInputs.duration).toBe(10);
    expect(result.current.hasUserEdits).toBe(false);
  });

  it('2. cleanly switches between all three models without variable leakage across models', () => {
    const { result } = renderHook(() => useScenarioInterpretation(''), { wrapper });

    // Step A: Load Compound Growth
    act(() => {
      result.current.interpretWithDemo(
        'I have ₹50,000 saved and can invest ₹5,000 monthly for 10 years at 8%.'
      );
    });
    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(result.current.interpretation?.selectedModelId).toBe('compound-growth');
    expect(result.current.editedInputs.duration).toBe(10); // 10 years
    expect(result.current.editedInputs.initialAmount).toBe(50000);

    // Step B: Switch to Study & Productivity
    act(() => {
      result.current.switchModel('study-productivity');
    });

    expect(result.current.interpretation?.selectedModelId).toBe('study-productivity');
    // Critical: Old Compound Growth inputs must NOT leak into Study
    expect(result.current.editedInputs.initialAmount).toBeUndefined();
    expect(result.current.editedInputs.monthlyContribution).toBeUndefined();
    expect(result.current.editedInputs.annualGrowthRate).toBeUndefined();
    expect(result.current.editedInputs.duration).toBeUndefined();

    // Critical: duration (years) must NOT leak into durationWeeks (weeks)!
    expect(result.current.editedInputs.durationWeeks).toBe(12); // Engine default for Study is 12 weeks
    expect(result.current.editedInputs.dailyStudyHours).toBe(4);
    expect(result.current.editedInputs.studyDaysPerWeek).toBe(6);
    expect(result.current.editedInputs.consistencyRate).toBe(80);

    // Missing inputs recalculated for Study
    expect(result.current.interpretation?.missingInputs.length).toBeGreaterThanOrEqual(1);

    // Step C: Switch to Business Pricing
    act(() => {
      result.current.switchModel('business-pricing');
    });

    expect(result.current.interpretation?.selectedModelId).toBe('business-pricing');
    // Study inputs must NOT leak into Business Pricing
    expect(result.current.editedInputs.dailyStudyHours).toBeUndefined();
    expect(result.current.editedInputs.durationWeeks).toBeUndefined();
    expect(result.current.editedInputs.sellingPrice).toBe(500);
    expect(result.current.editedInputs.customersPerMonth).toBe(100);
    expect(result.current.editedInputs.variableCostPerUnit).toBe(200);
    expect(result.current.editedInputs.fixedMonthlyCosts).toBe(15000);
    expect(result.current.editedInputs.demandAdjustmentPercent).toBe(0);

    // Step D: Switch back to Compound Growth
    act(() => {
      result.current.switchModel('compound-growth');
    });

    expect(result.current.interpretation?.selectedModelId).toBe('compound-growth');
    // Business inputs must NOT leak back into Compound Growth
    expect(result.current.editedInputs.sellingPrice).toBeUndefined();
    expect(result.current.editedInputs.fixedMonthlyCosts).toBeUndefined();
    expect(result.current.editedInputs.initialAmount).toBe(50000);
  });

  it('3. updates input source to provided and sets hasUserEdits=true when an input is edited', () => {
    const { result } = renderHook(() => useScenarioInterpretation(''), { wrapper });

    act(() => {
      result.current.interpretWithDemo('Compound growth test');
    });
    act(() => {
      vi.advanceTimersByTime(500);
    });

    expect(result.current.hasUserEdits).toBe(false);

    // User edits initialAmount
    act(() => {
      result.current.updateInput('initialAmount', 90000);
    });

    expect(result.current.editedInputs.initialAmount).toBe(90000);
    expect(result.current.inputSources.initialAmount).toBe('provided');
    expect(result.current.hasUserEdits).toBe(true);
  });

  it('4. ensures workspace handoff query parameters contain ONLY active model variables', () => {
    const { result } = renderHook(() => useScenarioInterpretation(''), { wrapper });

    act(() => {
      result.current.interpretWithDemo('Compound growth test');
    });
    act(() => {
      vi.advanceTimersByTime(500);
    });

    act(() => {
      result.current.createSimulation();
    });

    expect(mockNavigate).toHaveBeenCalledTimes(1);
    const navUrl = mockNavigate.mock.calls[0][0];
    expect(navUrl).toContain('/simulate/compound-growth?');

    // Parse URL params
    const queryString = navUrl.split('?')[1];
    const params = new URLSearchParams(queryString);

    // Verify valid variables present
    expect(params.has('initialAmount')).toBe(true);
    expect(params.has('monthlyContribution')).toBe(true);
    expect(params.has('annualGrowthRate')).toBe(true);
    expect(params.has('duration')).toBe(true);

    // Verify foreign variables or prompt content are NOT in the URL
    expect(params.has('sellingPrice')).toBe(false);
    expect(params.has('durationWeeks')).toBe(false);
    expect(params.has('prompt')).toBe(false);
    expect(params.has('apiKey')).toBe(false);
  });
});
