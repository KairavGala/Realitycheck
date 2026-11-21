import React, { useState, useMemo, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageContainer } from '@/components/layout/PageContainer';
import { runSimulation } from '@/engine';
import {
  ComparisonModelId,
  ComparisonConfig,
} from '@/features/comparison/types/comparison';
import {
  getInitialConfigs,
  createNewConfig,
  MIN_CONFIGS,
  MAX_CONFIGS,
} from '@/features/comparison/utils/comparisonDefaults';
import { validateConfigInputs } from '@/features/comparison/utils/comparisonValidation';
import {
  prepareComparisonKPIs,
  prepareChartData,
  generateComparisonSummary,
} from '@/features/comparison/utils/comparisonMath';
import { ComparisonHeader } from '@/features/comparison/components/ComparisonHeader';
import { ConfigurationCard } from '@/features/comparison/components/ConfigurationCard';
import { ComparisonKPIView } from '@/features/comparison/components/ComparisonKPIView';
import { ComparisonChartView } from '@/features/comparison/components/ComparisonChartView';
import { ComparisonSummaryView } from '@/features/comparison/components/ComparisonSummaryView';
import { Button } from '@/components/ui/button';
import { GitCompare, Play, SlidersHorizontal } from 'lucide-react';

export const ComparePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  // Model selection (from URL query param or default to compound-growth)
  const initialModel = useMemo((): ComparisonModelId => {
    const param = searchParams.get('model') || searchParams.get('scenario');
    if (
      param === 'compound-growth' ||
      param === 'study-productivity' ||
      param === 'business-pricing'
    ) {
      return param;
    }
    return 'compound-growth';
  }, [searchParams]);

  const [selectedModel, setSelectedModel] = useState<ComparisonModelId>(initialModel);
  const [configs, setConfigs] = useState<ComparisonConfig[]>(() =>
    getInitialConfigs(initialModel)
  );
  const [hasRun, setHasRun] = useState<boolean>(false);

  // Switch model handler
  const handleSelectModel = (newModel: ComparisonModelId) => {
    setSelectedModel(newModel);
    setConfigs(getInitialConfigs(newModel));
    setHasRun(false);
    setSearchParams({ model: newModel }, { replace: true });
  };

  // Add new configuration (2 to 4)
  const handleAddConfig = () => {
    const newConfig = createNewConfig(selectedModel, configs);
    if (newConfig) {
      setConfigs((prev) => [...prev, newConfig]);
      // If comparison already ran, mark new config as stale/unrun until next run
      if (hasRun) {
        setHasRun(true);
      }
    }
  };

  // Remove configuration (min 2)
  const handleRemoveConfig = (idToRemove: string) => {
    if (configs.length <= MIN_CONFIGS) return;
    setConfigs((prev) => prev.filter((c) => c.id !== idToRemove));
  };

  // Update configuration name
  const handleUpdateName = (id: string, newName: string) => {
    setConfigs((prev) =>
      prev.map((c) => (c.id === id ? { ...c, name: newName } : c))
    );
  };

  // Update individual input value for a configuration
  const handleUpdateInput = (id: string, field: string, value: number | '') => {
    setConfigs((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;

        const updatedInputs = {
          ...c.inputs,
          [field]: value,
        };

        const validation = validateConfigInputs(selectedModel, updatedInputs);

        return {
          ...c,
          inputs: updatedInputs,
          errors: validation.errors,
          isStale: Boolean(c.result), // mark stale if previous result exists
        };
      })
    );
  };

  // Run all valid configurations
  const handleRunComparison = useCallback(() => {
    setConfigs((prevConfigs) =>
      prevConfigs.map((config) => {
        const validation = validateConfigInputs(selectedModel, config.inputs);

        // If configuration has validation errors, preserve them and skip execution
        if (!validation.isValid) {
          return {
            ...config,
            errors: validation.errors,
          };
        }

        // Clean numeric inputs for runner
        const cleanInputs: Record<string, number> = {};
        Object.entries(config.inputs).forEach(([k, v]) => {
          cleanInputs[k] = Number(v);
        });

        // Execute through engine runner
        const response = runSimulation(selectedModel, cleanInputs);

        if (response.success && response.result) {
          return {
            ...config,
            errors: {},
            result: response.result,
            isStale: false,
            executionError: null,
          };
        } else {
          const errorMsg =
            response.errors && response.errors.length > 0
              ? response.errors.map((e) => e.message).join('; ')
              : 'Execution failed.';

          return {
            ...config,
            errors: {},
            executionError: errorMsg,
          };
        }
      })
    );

    setHasRun(true);
  }, [selectedModel]);

  // Reset all configurations
  const handleResetAll = () => {
    setConfigs(getInitialConfigs(selectedModel));
    setHasRun(false);
  };

  // Derived state
  const isAnyStale = configs.some((c) => c.isStale);
  const hasAnyErrors = configs.some((c) => Object.keys(c.errors).length > 0);
  const hasExecutedResults = configs.some((c) => c.result !== null);

  const kpiRows = useMemo(
    () => prepareComparisonKPIs(selectedModel, configs),
    [selectedModel, configs]
  );

  const { timeSeriesData, businessPricingData } = useMemo(
    () => prepareChartData(selectedModel, configs),
    [selectedModel, configs]
  );

  const summary = useMemo(
    () => generateComparisonSummary(selectedModel, configs),
    [selectedModel, configs]
  );

  return (
    <PageContainer>
      <ComparisonHeader
        modelId={selectedModel}
        onSelectModel={handleSelectModel}
        configCount={configs.length}
        onAddConfig={handleAddConfig}
        onRunComparison={handleRunComparison}
        onResetAll={handleResetAll}
        isAnyStale={isAnyStale}
        hasRun={hasRun}
        hasAnyErrors={hasAnyErrors}
      />

      {/* Main Configurations Grid */}
      <div className="space-y-4 mb-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-semibold uppercase tracking-wider text-foreground font-mono">
              Scenario Configurations
            </h2>
          </div>
          <span className="text-[11px] font-mono text-muted-foreground">
            {configs.length} of {MAX_CONFIGS} parallel variations
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 gap-5 min-w-0 max-w-full">
          {configs.map((config, index) => (
            <ConfigurationCard
              key={config.id}
              config={config}
              modelId={selectedModel}
              configIndex={index}
              totalConfigs={configs.length}
              onUpdateName={handleUpdateName}
              onUpdateInput={handleUpdateInput}
              onRemove={handleRemoveConfig}
            />
          ))}
        </div>
      </div>

      {/* Comparative Results Section */}
      {hasExecutedResults ? (
        <div className="space-y-8 min-w-0 max-w-full">
          {/* Summary View */}
          <ComparisonSummaryView summary={summary} />

          {/* Side-by-Side KPI View */}
          <ComparisonKPIView configs={configs} kpiRows={kpiRows} />

          {/* Comparison Chart */}
          <ComparisonChartView
            modelId={selectedModel}
            configs={configs}
            timeSeriesData={timeSeriesData}
            businessPricingData={businessPricingData}
          />
        </div>
      ) : (
        /* Empty State before Running */
        <div className="rounded-2xl border border-border bg-surface p-8 sm:p-12 text-center shadow-sm space-y-4 max-w-xl mx-auto">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary">
            <GitCompare className="h-7 w-7" />
          </div>

          <div className="space-y-1.5">
            <h3 className="text-base sm:text-lg font-bold text-foreground font-sans">
              Ready to Compare Scenarios
            </h3>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Configure parameters across your {configs.length} scenarios above, then click <strong className="text-foreground">"Run Comparison"</strong> to calculate and evaluate side-by-side trade-offs, KPI deltas, and projections.
            </p>
          </div>

          <div className="pt-2">
            <Button
              type="button"
              onClick={handleRunComparison}
              disabled={hasAnyErrors}
              className="gap-2 font-semibold shadow-md px-6 bg-primary text-primary-foreground hover:bg-primary/90"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Run Comparison Now</span>
            </Button>
          </div>
        </div>
      )}
    </PageContainer>
  );
};
