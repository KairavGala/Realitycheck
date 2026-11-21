import React from 'react';
import {
  GitCompare,
  Plus,
  Play,
  RotateCcw,
  TrendingUp,
  BookOpen,
  Briefcase,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ComparisonModelId } from '../types/comparison';
import { MAX_CONFIGS } from '../utils/comparisonDefaults';

export interface ComparisonHeaderProps {
  modelId: ComparisonModelId;
  onSelectModel: (id: ComparisonModelId) => void;
  configCount: number;
  onAddConfig: () => void;
  onRunComparison: () => void;
  onResetAll: () => void;
  isAnyStale: boolean;
  hasRun: boolean;
  hasAnyErrors: boolean;
}

const MODELS: Array<{
  id: ComparisonModelId;
  name: string;
  category: string;
  icon: React.ElementType;
}> = [
  {
    id: 'compound-growth',
    name: 'Compound Growth',
    category: 'Finance',
    icon: TrendingUp,
  },
  {
    id: 'study-productivity',
    name: 'Study & Productivity',
    category: 'Education & Productivity',
    icon: BookOpen,
  },
  {
    id: 'business-pricing',
    name: 'Business Pricing',
    category: 'Business',
    icon: Briefcase,
  },
];

export const ComparisonHeader: React.FC<ComparisonHeaderProps> = ({
  modelId,
  onSelectModel,
  configCount,
  onAddConfig,
  onRunComparison,
  onResetAll,
  isAnyStale,
  hasRun,
  hasAnyErrors,
}) => {
  const currentModel = MODELS.find((m) => m.id === modelId);

  return (
    <div className="space-y-5 border-b border-border/80 pb-6 mb-8">
      {/* Top Breadcrumb & Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground">
          <span>Overview</span>
          <span>/</span>
          <span className="text-foreground">Compare Scenarios</span>
          <span>/</span>
          <span className="text-primary font-semibold">{currentModel?.name}</span>
        </div>

        <div className="flex items-center gap-2">
          {isAnyStale && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-mono text-amber-300">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
              <span>Inputs Modified</span>
            </span>
          )}

          {hasRun && !isAnyStale && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#35C99A]/40 bg-[#35C99A]/10 px-2.5 py-0.5 text-[11px] font-mono text-[#35C99A]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#35C99A]" />
              <span>Comparison Active</span>
            </span>
          )}

          <span className="inline-flex items-center rounded-full border border-border bg-surface-elevated px-2.5 py-0.5 text-[11px] font-mono text-muted-foreground">
            {configCount} / {MAX_CONFIGS} Scenarios
          </span>
        </div>
      </div>

      {/* Main Title & Description */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-primary">
              <GitCompare className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground font-sans">
                Scenario Comparison
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                Change assumptions. Compare possible outcomes across parallel configurations.
              </p>
            </div>
          </div>
        </div>

        {/* Global Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onResetAll}
            className="text-xs font-mono text-muted-foreground hover:text-foreground gap-1.5 h-9"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset All</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onAddConfig}
            disabled={configCount >= MAX_CONFIGS}
            className="text-xs font-mono gap-1.5 h-9"
            title={configCount >= MAX_CONFIGS ? 'Maximum 4 configurations supported' : 'Add another scenario configuration'}
          >
            <Plus className="h-4 w-4" />
            <span>Add Scenario ({configCount}/{MAX_CONFIGS})</span>
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={onRunComparison}
            disabled={hasAnyErrors}
            className="text-xs font-semibold tracking-wide gap-2 h-9 px-4 bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>{isAnyStale ? 'Re-run Comparison' : 'Run Comparison'}</span>
          </Button>
        </div>
      </div>

      {/* Model Selection Tabs */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <span className="text-xs font-mono text-muted-foreground mr-1">
          Select Model:
        </span>
        {MODELS.map((m) => {
          const Icon = m.icon;
          const isSelected = m.id === modelId;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => onSelectModel(m.id)}
              className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-mono transition-all border ${
                isSelected
                  ? 'border-primary bg-primary/10 text-primary font-semibold shadow-sm'
                  : 'border-border/80 bg-surface text-muted-foreground hover:bg-surface-elevated hover:text-foreground'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{m.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
