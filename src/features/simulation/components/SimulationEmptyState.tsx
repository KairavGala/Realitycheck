import React from 'react';
import { Play, LineChart, Sparkles, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface SimulationEmptyStateProps {
  onRunDefault: () => void;
  modelTitle?: string;
  description?: string;
  pipelineDescription?: string;
}

export const SimulationEmptyState: React.FC<SimulationEmptyStateProps> = ({
  onRunDefault,
  modelTitle = 'Compound Growth',
  description = 'Configure your initial starting capital, monthly deposits, assumed growth rate, and duration on the left, or run with standard benchmark defaults to see instant projections.',
  pipelineDescription = 'Deterministic monthly compounding pipeline.',
}) => {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface/60 p-8 sm:p-12 text-center shadow-sm">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary shadow-inner mb-4">
        <LineChart className="h-7 w-7" />
      </div>

      <div className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-2.5 py-0.5 text-xs font-mono text-primary mb-2">
        <Sparkles className="h-3.5 w-3.5" />
        <span>Ready to Simulate</span>
      </div>

      <h3 className="text-lg font-bold text-foreground sm:text-xl font-sans mb-2">
        Launch Your {modelTitle} Simulation
      </h3>

      <p className="max-w-md text-xs sm:text-sm text-muted-foreground leading-relaxed mb-6">
        {description}
      </p>

      <div className="flex flex-col sm:flex-row items-center gap-3">
        <Button
          onClick={onRunDefault}
          size="default"
          className="gap-2 px-5 font-medium shadow-md"
        >
          <Play className="h-4 w-4 fill-current" />
          <span>Run Default Simulation</span>
        </Button>
      </div>

      <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-border/60 pt-6 text-left w-full max-w-lg">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <SlidersHorizontal className="h-3.5 w-3.5 text-primary" />
            <span>1. Configure</span>
          </div>
          <p className="text-[11px] text-muted-foreground leading-normal">
            Adjust numerical parameters.
          </p>
        </div>

        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <Play className="h-3.5 w-3.5 text-primary" />
            <span>2. Calculate</span>
          </div>
          <p className="text-[11px] text-muted-foreground leading-normal">
            {pipelineDescription}
          </p>
        </div>

        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <LineChart className="h-3.5 w-3.5 text-primary" />
            <span>3. Inspect</span>
          </div>
          <p className="text-[11px] text-muted-foreground leading-normal">
            Explore interactive trajectories and schedules.
          </p>
        </div>
      </div>
    </div>
  );
};
