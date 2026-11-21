import React from 'react';
import { SupportedModelId, SimulationResult } from '@/types/simulation';
import { useSimulationInsights } from '../hooks/useSimulationInsights';
import { InsightsOverviewCard } from './InsightsOverviewCard';
import { InsightsDriversCard } from './InsightsDriversCard';
import { InsightsSensitivityCard } from './InsightsSensitivityCard';
import { InsightsWhatIfCard } from './InsightsWhatIfCard';
import { InsightsAssumptionsCard } from './InsightsAssumptionsCard';
import { Button } from '@/components/ui/button';
import {
  Sparkles,
  Cpu,
  RefreshCw,
  AlertCircle,
  AlertTriangle,
  Loader2,
  Info,
} from 'lucide-react';

interface SimulationInsightsSectionProps {
  scenarioId: SupportedModelId;
  scenarioTitle: string;
  inputs: Record<string, number>;
  result: SimulationResult;
  isOutdated?: boolean;
}

export const SimulationInsightsSection: React.FC<SimulationInsightsSectionProps> = ({
  scenarioId,
  scenarioTitle,
  inputs,
  result,
  isOutdated = false,
}) => {
  const {
    insights,
    isLoading,
    error,
    isApiKeyMissing,
    generateInsights,
    switchToOffline,
  } = useSimulationInsights({
    scenarioId,
    scenarioTitle,
    inputs,
    result,
  });

  return (
    <div className="mt-8 pt-8 border-t border-border">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-primary/10 text-primary border border-primary/20">
              <Sparkles className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-bold text-foreground tracking-tight">
              AI Analytical Insights
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Understand what drives your results, evaluate input sensitivity, and review tradeoffs.
          </p>
        </div>

        {insights && !isLoading && (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => generateInsights()}
              disabled={isOutdated}
              className="text-xs h-8 gap-1.5"
              title="Regenerate analytical insights"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Regenerate</span>
            </Button>
            {insights.mode === 'ai' ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={switchToOffline}
                className="text-xs h-8 text-muted-foreground hover:text-foreground gap-1.5"
              >
                <Cpu className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Offline Mode</span>
              </Button>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => generateInsights()}
                disabled={isOutdated}
                className="text-xs h-8 text-muted-foreground hover:text-foreground gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                <span className="hidden sm:inline">Try AI Mode</span>
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Outdated Warning Banner */}
      {isOutdated && insights && (
        <div className="mb-6 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-200 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold block mb-0.5 text-amber-300">
              Simulation Inputs Outdated
            </span>
            <p className="text-muted-foreground text-[11px] sm:text-xs">
              Simulation inputs were modified after this analysis was computed. Please click "Run Simulation" in the input panel and regenerate insights to reflect your latest configuration.
            </p>
          </div>
        </div>
      )}

      {/* 1. INITIAL / READY STATE (Not yet generated) */}
      {!insights && !isLoading && !error && (
        <div className="rounded-xl border border-dashed border-border/80 bg-surface/40 p-6 sm:p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 text-primary mb-3.5">
            <Sparkles className="h-6 w-6" />
          </div>

          <h3 className="text-base font-semibold text-foreground mb-1.5">
            Ready to Generate Analytical Insights
          </h3>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto mb-6 leading-relaxed">
            Synthesize key simulation metrics, compute mathematical sensitivity rankings, and explore what-if trade-offs for this scenario.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button
              onClick={() => generateInsights()}
              disabled={isOutdated}
              className="gap-2 text-xs sm:text-sm"
            >
              <Sparkles className="w-4 h-4" />
              <span>Analyze with AI</span>
            </Button>

            <Button
              variant="outline"
              onClick={() => generateInsights({ forceOffline: true })}
              disabled={isOutdated}
              className="gap-2 text-xs sm:text-sm"
            >
              <Cpu className="w-4 h-4" />
              <span>Use Offline Mode</span>
            </Button>
          </div>

          {isOutdated && (
            <p className="text-[11px] text-amber-400/90 mt-3 font-medium">
              Please click "Run Simulation" to update results before generating insights.
            </p>
          )}
        </div>
      )}

      {/* 2. LOADING STATE */}
      {isLoading && (
        <div className="rounded-xl border border-border bg-surface p-8 text-center space-y-4">
          <div className="flex items-center justify-center gap-3">
            <Loader2 className="w-6 h-6 text-primary animate-spin" />
            <span className="text-sm font-medium text-foreground">
              Evaluating drivers and calculating sensitivity bounds...
            </span>
          </div>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            Computing deterministic input perturbations and synthesizing strategic takeaways.
          </p>
          <div className="w-full max-w-xs mx-auto h-1.5 bg-border rounded-full overflow-hidden">
            <div className="h-full bg-primary animate-pulse w-3/4 rounded-full" />
          </div>
        </div>
      )}

      {/* 3. ERROR STATE */}
      {error && !isLoading && (
        <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 shrink-0">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div className="space-y-2 flex-1">
              <h4 className="text-sm font-semibold text-foreground">
                {isApiKeyMissing ? 'Gemini API Key Required for Live AI' : 'Insights Generation Failed'}
              </h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {error.message}
              </p>

              {isApiKeyMissing ? (
                <div className="pt-2 flex flex-wrap gap-2.5">
                  <Button
                    size="sm"
                    onClick={() => generateInsights({ forceOffline: true })}
                    className="gap-1.5 text-xs"
                  >
                    <Cpu className="w-3.5 h-3.5" />
                    <span>Run Deterministic Offline Analysis</span>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => generateInsights()}
                    className="gap-1.5 text-xs"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Retry Live AI</span>
                  </Button>
                </div>
              ) : (
                <div className="pt-2 flex flex-wrap gap-2.5">
                  <Button
                    size="sm"
                    onClick={() => generateInsights()}
                    className="gap-1.5 text-xs"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Try Again</span>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => generateInsights({ forceOffline: true })}
                    className="gap-1.5 text-xs"
                  >
                    <Cpu className="w-3.5 h-3.5" />
                    <span>Switch to Offline Mode</span>
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 4. SUCCESS / LOADED INSIGHTS STATE */}
      {insights && !isLoading && (
        <div className="space-y-6">
          <InsightsOverviewCard
            summary={insights.summary}
            keyTakeaway={insights.keyTakeaway}
            mode={insights.mode}
            modelUsed={insights.modelUsed}
            generatedAt={insights.generatedAt}
          />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <InsightsDriversCard drivers={insights.drivers} />
            <InsightsSensitivityCard sensitivities={insights.sensitivities} />
          </div>

          <InsightsWhatIfCard whatIfScenarios={insights.whatIfScenarios} />

          <InsightsAssumptionsCard
            assumptionsAndLimitations={insights.assumptionsAndLimitations}
          />

          {/* Model integrity footnote */}
          <div className="flex items-center gap-2 text-[11px] text-muted-foreground/80 px-1">
            <Info className="w-3.5 h-3.5 text-primary shrink-0" />
            <span>
              All sensitivity figures are computed deterministically via the RealityCheck simulation engine. The AI analyst layer does not formulate or estimate numerical results independently.
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
