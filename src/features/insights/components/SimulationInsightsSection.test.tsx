import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { SimulationInsightsSection } from './SimulationInsightsSection';
import { runSimulation } from '@/engine';

vi.mock('../services/insightsClient', () => {
  return {
    requestSimulationInsights: vi.fn(),
    requestOfflineInsights: vi.fn().mockImplementation((_scenarioId, _inputs, _result) => {
      return {
        summary: 'Compound returns dominate your portfolio.',
        keyTakeaway: 'Duration provides the highest exponential leverage.',
        drivers: [
          {
            variableId: 'duration',
            label: 'Duration',
            rank: 1,
            impactTier: 'High',
            direction: 'positive',
            explanation: 'Time exponentially multiplies compounding.',
          },
          {
            variableId: 'annualGrowthRate',
            label: 'Annual Growth Rate',
            rank: 2,
            impactTier: 'Medium',
            direction: 'positive',
            explanation: 'Higher returns accelerate doubling time.',
          },
        ],
        sensitivities: [
          {
            variableId: 'duration',
            label: 'Duration',
            baselineValue: 10,
            unit: 'yrs',
            lowVariant: {
              inputValue: 8,
              inputDeltaFormatted: '-2 yrs',
              outcomeValue: 270000,
              outcomeDeltaFormatted: '-₹95,000',
              percentChange: -26.1,
            },
            highVariant: {
              inputValue: 12,
              inputDeltaFormatted: '+2 yrs',
              outcomeValue: 490000,
              outcomeDeltaFormatted: '+₹124,000',
              percentChange: 33.9,
            },
            insight: 'Late years deliver steep velocity.',
          },
        ],
        whatIfScenarios: [
          {
            title: 'Extend Horizon by 2 Years',
            description: 'Allow portfolio to compound for 2 additional years.',
            change: '+2 yrs',
            expectedImpact: '+₹124,000 (+33.9%)',
            tradeoffOrObservation: 'Requires waiting longer to draw down capital.',
          },
        ],
        assumptionsAndLimitations: [
          {
            category: 'Assumption',
            title: 'Constant Annual Rate',
            description: 'Steady returns without market drawdown cycles.',
          },
        ],
        mode: 'offline',
        modelUsed: 'deterministic-rules',
        generatedAt: '2026-11-21T12:00:00.000Z',
      };
    }),
  };
});

import { requestSimulationInsights } from '../services/insightsClient';

describe('SimulationInsightsSection Integration (Module M9)', () => {
  const inputs = {
    initialAmount: 10000,
    monthlyContribution: 2000,
    annualGrowthRate: 8,
    duration: 10,
  };

  const simulationRun = runSimulation('compound-growth', inputs);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('1. renders initial ready state with prompt and action buttons', () => {
    render(
      <SimulationInsightsSection
        scenarioId="compound-growth"
        scenarioTitle="Compound Growth"
        inputs={inputs}
        result={simulationRun.result!}
        isOutdated={false}
      />
    );

    expect(screen.getByText('AI Analytical Insights')).toBeInTheDocument();
    expect(screen.getByText('Ready to Generate Analytical Insights')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /analyze with ai/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /use offline mode/i })).toBeInTheDocument();
  });

  it('2. generates deterministic offline insights when Use Offline Mode is clicked', async () => {
    render(
      <SimulationInsightsSection
        scenarioId="compound-growth"
        scenarioTitle="Compound Growth"
        inputs={inputs}
        result={simulationRun.result!}
        isOutdated={false}
      />
    );

    const offlineBtn = screen.getByRole('button', { name: /use offline mode/i });
    fireEvent.click(offlineBtn);

    await waitFor(() => {
      expect(screen.getByText('Deterministic Offline Analysis')).toBeInTheDocument();
    });

    expect(screen.getByText('Compound returns dominate your portfolio.')).toBeInTheDocument();
    expect(screen.getByText('Key Outcome Drivers')).toBeInTheDocument();
    expect(screen.getByText('Bounded Sensitivity Matrix')).toBeInTheDocument();
    expect(screen.getByText('What-If Scenarios & Tradeoffs')).toBeInTheDocument();
    expect(screen.getByText('Modeling Assumptions & Limitations')).toBeInTheDocument();
  });

  it('3. handles API_KEY_MISSING by showing error and offering deterministic offline analysis', async () => {
    (requestSimulationInsights as any).mockResolvedValueOnce({
      success: false,
      error: {
        code: 'API_KEY_MISSING',
        message: 'Gemini API key is not configured.',
      },
    });

    render(
      <SimulationInsightsSection
        scenarioId="compound-growth"
        scenarioTitle="Compound Growth"
        inputs={inputs}
        result={simulationRun.result!}
        isOutdated={false}
      />
    );

    const aiBtn = screen.getByRole('button', { name: /analyze with ai/i });
    fireEvent.click(aiBtn);

    await waitFor(() => {
      expect(screen.getByText('Gemini API Key Required for Live AI')).toBeInTheDocument();
    });

    expect(screen.getByRole('button', { name: /run deterministic offline analysis/i })).toBeInTheDocument();

    // Click offline fallback
    fireEvent.click(screen.getByRole('button', { name: /run deterministic offline analysis/i }));

    await waitFor(() => {
      expect(screen.getByText('Deterministic Offline Analysis')).toBeInTheDocument();
    });
  });

  it('4. displays AI synthesis badge and model name when live AI succeeds', async () => {
    (requestSimulationInsights as any).mockResolvedValueOnce({
      success: true,
      insights: {
        summary: 'Live AI analysis generated by Gemini.',
        keyTakeaway: 'High returns compound exponentially.',
        drivers: [
          {
            variableId: 'annualGrowthRate',
            label: 'Annual Growth Rate',
            rank: 1,
            impactTier: 'High',
            direction: 'positive',
            explanation: 'Drives compounding velocity.',
          },
        ],
        sensitivities: [],
        whatIfScenarios: [],
        assumptionsAndLimitations: [],
        mode: 'ai',
        modelUsed: 'gemini-3.5-flash-lite',
        generatedAt: '2026-11-21T12:00:00.000Z',
      },
    });

    render(
      <SimulationInsightsSection
        scenarioId="compound-growth"
        scenarioTitle="Compound Growth"
        inputs={inputs}
        result={simulationRun.result!}
        isOutdated={false}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /analyze with ai/i }));

    await waitFor(() => {
      expect(screen.getByText(/AI Synthesis \(gemini-3.5-flash-lite\)/i)).toBeInTheDocument();
    });

    expect(screen.getByText('Live AI analysis generated by Gemini.')).toBeInTheDocument();
  });

  it('5. displays warning banner and disables regenerate when inputs are outdated', async () => {
    const { rerender } = render(
      <SimulationInsightsSection
        scenarioId="compound-growth"
        scenarioTitle="Compound Growth"
        inputs={inputs}
        result={simulationRun.result!}
        isOutdated={false}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /use offline mode/i }));

    await waitFor(() => {
      expect(screen.getByText('Deterministic Offline Analysis')).toBeInTheDocument();
    });

    // Rerender with isOutdated = true
    rerender(
      <SimulationInsightsSection
        scenarioId="compound-growth"
        scenarioTitle="Compound Growth"
        inputs={inputs}
        result={simulationRun.result!}
        isOutdated={true}
      />
    );

    expect(screen.getByText('Simulation Inputs Outdated')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /regenerate/i })).toBeDisabled();
  });
});
