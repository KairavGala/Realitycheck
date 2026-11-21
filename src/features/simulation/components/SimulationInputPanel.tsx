import React from 'react';
import { Play, RotateCcw, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SimulationInputField } from './SimulationInputField';

export interface CompoundGrowthFormInputs {
  initialAmount: number | '';
  monthlyContribution: number | '';
  annualGrowthRate: number | '';
  duration: number | '';
}

export interface SimulationInputPanelProps {
  inputs: CompoundGrowthFormInputs;
  errors: Record<string, string>;
  isOutdated: boolean;
  hasRun: boolean;
  onInputChange: (field: keyof CompoundGrowthFormInputs, val: number | '') => void;
  onRunSimulation: () => void;
  onResetDefaults: () => void;
}

export const SimulationInputPanel: React.FC<SimulationInputPanelProps> = ({
  inputs,
  errors,
  isOutdated,
  hasRun,
  onInputChange,
  onRunSimulation,
  onResetDefaults,
}) => {
  const hasErrors = Object.keys(errors).length > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onRunSimulation();
  };

  return (
    <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Panel Header */}
        <div className="flex items-center justify-between border-b border-border/70 pb-4">
          <div>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-foreground font-mono">
              Configuration
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Adjust numerical variables and boundaries
            </p>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onResetDefaults}
            className="text-xs font-mono text-muted-foreground hover:text-foreground gap-1.5 h-8 px-2.5"
            title="Reset variables to suggested defaults"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </Button>
        </div>

        {/* Input Fields */}
        <div className="space-y-4">
          <SimulationInputField
            id="initialAmount"
            label="Initial Amount"
            description="Starting principal balance invested at inception"
            unit="INR"
            value={inputs.initialAmount}
            onChange={(val) => onInputChange('initialAmount', val)}
            min={0}
            max={1_000_000_000}
            step={1000}
            placeholder="10000"
            error={errors.initialAmount}
            helperFormat="inr"
          />

          <SimulationInputField
            id="monthlyContribution"
            label="Monthly Contribution"
            description="Recurring savings added at the end of each month"
            unit="INR / mo"
            value={inputs.monthlyContribution}
            onChange={(val) => onInputChange('monthlyContribution', val)}
            min={0}
            max={100_000_000}
            step={500}
            placeholder="2000"
            error={errors.monthlyContribution}
            helperFormat="inr"
          />

          <SimulationInputField
            id="annualGrowthRate"
            label="Annual Growth Rate"
            description="Assumed constant yearly compound return"
            unit="%"
            value={inputs.annualGrowthRate}
            onChange={(val) => onInputChange('annualGrowthRate', val)}
            min={-99.99}
            max={1000}
            step={0.5}
            placeholder="8"
            error={errors.annualGrowthRate}
            helperFormat="percent"
          />

          <SimulationInputField
            id="duration"
            label="Investment Duration"
            description="Total investment horizon in whole years"
            unit="Years"
            value={inputs.duration}
            onChange={(val) => onInputChange('duration', val)}
            min={1}
            max={100}
            step={1}
            placeholder="10"
            error={errors.duration}
            helperFormat="years"
          />
        </div>

        {/* Outdated Notice Banner */}
        {isOutdated && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex items-start gap-3 text-xs text-amber-200">
            <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <span className="font-semibold text-amber-300 block font-sans">
                Inputs Modified
              </span>
              <span className="text-[11px] text-amber-300/80 leading-normal">
                Displayed results correspond to your previous run. Click "Run Simulation" to recalculate with current values.
              </span>
            </div>
          </div>
        )}

        {/* Action Trigger */}
        <div className="pt-2">
          <Button
            type="submit"
            onClick={(e) => {
              e.preventDefault();
              if (!hasErrors) {
                onRunSimulation();
              }
            }}
            className="w-full h-11 text-sm font-semibold tracking-wide shadow-md gap-2"
            disabled={hasErrors}
          >
            <Play className="h-4 w-4 fill-current" />
            <span>{hasRun ? (isOutdated ? 'Re-run Simulation' : 'Run Simulation') : 'Run Simulation'}</span>
          </Button>

          <div className="mt-3 flex items-center justify-center gap-1.5 text-[11px] font-mono text-muted-foreground/70">
            <CheckCircle2 className="h-3 w-3 text-positive" />
            <span>Deterministic engine v1.0 • Monthly compounding</span>
          </div>
        </div>
      </form>
    </div>
  );
};
