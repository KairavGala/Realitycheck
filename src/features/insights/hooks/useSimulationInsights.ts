import { useState, useCallback } from 'react';
import { SupportedModelId, SimulationResult } from '@/types/simulation';
import { SimulationInsights, InsightsErrorCode } from '../types/insights';
import {
  requestSimulationInsights,
  requestOfflineInsights,
} from '../services/insightsClient';

export interface UseSimulationInsightsProps {
  scenarioId: SupportedModelId;
  scenarioTitle: string;
  inputs: Record<string, number>;
  result: SimulationResult | null;
}

export interface UseSimulationInsightsReturn {
  insights: SimulationInsights | null;
  isLoading: boolean;
  error: { code: InsightsErrorCode; message: string } | null;
  isApiKeyMissing: boolean;
  generateInsights: (options?: { forceOffline?: boolean }) => Promise<void>;
  switchToOffline: () => void;
  reset: () => void;
}

export function useSimulationInsights({
  scenarioId,
  scenarioTitle,
  inputs,
  result,
}: UseSimulationInsightsProps): UseSimulationInsightsReturn {
  const [insights, setInsights] = useState<SimulationInsights | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<{ code: InsightsErrorCode; message: string } | null>(null);
  const [isApiKeyMissing, setIsApiKeyMissing] = useState<boolean>(false);

  const generateInsights = useCallback(
    async (options?: { forceOffline?: boolean }) => {
      if (!result) return;

      setIsLoading(true);
      setError(null);

      // Deterministic offline mode requested directly
      if (options?.forceOffline) {
        try {
          const offlineData = requestOfflineInsights(scenarioId, inputs, result);
          setInsights(offlineData);
          setIsApiKeyMissing(false);
        } catch (err: any) {
          setError({
            code: 'GENERAL_ERROR',
            message: 'Failed to generate offline insights: ' + (err?.message || String(err)),
          });
        } finally {
          setIsLoading(false);
        }
        return;
      }

      // Live AI request via serverless backend
      try {
        const metricsPayload = result.metrics.map((m) => ({
          id: m.id,
          label: m.label,
          value: Number(m.value),
          formattedValue: m.formattedValue,
          unit: m.unit,
        }));

        const response = await requestSimulationInsights({
          scenarioId,
          scenarioTitle,
          inputs,
          metrics: metricsPayload,
        });

        if (response.success && response.insights) {
          setInsights(response.insights);
          setIsApiKeyMissing(false);
          setError(null);
        } else {
          const err = response.error || {
            code: 'API_UNAVAILABLE',
            message: 'Unable to retrieve AI insights.',
          };
          setError(err);
          if (err.code === 'API_KEY_MISSING') {
            setIsApiKeyMissing(true);
          }
        }
      } catch (err: any) {
        setError({
          code: 'API_UNAVAILABLE',
          message: 'Network or client error: ' + (err?.message || String(err)),
        });
      } finally {
        setIsLoading(false);
      }
    },
    [scenarioId, scenarioTitle, inputs, result]
  );

  const switchToOffline = useCallback(() => {
    if (!result) return;
    const offlineData = requestOfflineInsights(scenarioId, inputs, result);
    setInsights(offlineData);
    setIsApiKeyMissing(false);
    setError(null);
  }, [scenarioId, inputs, result]);

  const reset = useCallback(() => {
    setInsights(null);
    setIsLoading(false);
    setError(null);
    setIsApiKeyMissing(false);
  }, []);

  return {
    insights,
    isLoading,
    error,
    isApiKeyMissing,
    generateInsights,
    switchToOffline,
    reset,
  };
}
