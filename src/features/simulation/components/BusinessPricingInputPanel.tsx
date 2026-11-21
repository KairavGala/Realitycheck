import React from 'react';
import { Play, RotateCcw, AlertTriangle, CheckCircle2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SimulationInputField } from './SimulationInputField';

export interface BusinessPricingFormInputs {
  sellingPrice: number | '';
  customersPerMonth: number | '';
  variableCostPerUnit: number | '';
  fixedMonthlyCosts: number | '';
  demandAdjustmentPercent: number | '';
}

export interface BusinessPricingInputPanelProps {
  inputs: BusinessPricingFormInputs;
  errors: Record<string, string>;
  isOutdated: boolean;
  hasRun: boolean;
  onInputChange: (field: keyof BusinessPricingFormInputs, val: number | '') => void;
  onRunSimulation: () => void;
  onResetDefaults: () => void;
}

export const BusinessPricingInputPanel: React.FC<BusinessPricingInputPanelProps> = ({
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
    if (!hasErrors) {
      onRunSimulation();
    }
  };

  // Warning if variable cost exceeds or equals selling price
  const isNegativeUnitMargin =
    typeof inputs.sellingPrice === 'number' &&
    typeof inputs.variableCostPerUnit === 'number' &&
    inputs.variableCostPerUnit >= inputs.sellingPrice;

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
              Configure unit economics and cost assumptions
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
            id="sellingPrice"
            label="Selling Price per Unit"
            description="Retail unit price or subscription fee per customer"
            unit="INR"
            value={inputs.sellingPrice}
            onChange={(val) => onInputChange('sellingPrice', val)}
            min={1}
            max={100_000_000}
            step={25}
            placeholder="500"
            error={errors.sellingPrice}
            helperFormat="inr"
          />

          <SimulationInputField
            id="customersPerMonth"
            label="Expected Units Sold / Month"
            description="Monthly sales volume or active paying customer count"
            unit="Units"
            value={inputs.customersPerMonth}
            onChange={(val) => onInputChange('customersPerMonth', val)}
            min={0}
            max={10_000_000}
            step={10}
            placeholder="100"
            error={errors.customersPerMonth}
            helperFormat="units"
          />

          <SimulationInputField
            id="variableCostPerUnit"
            label="Variable Cost per Unit"
            description="Direct fulfillment, materials, or delivery cost per unit"
            unit="INR"
            value={inputs.variableCostPerUnit}
            onChange={(val) => onInputChange('variableCostPerUnit', val)}
            min={0}
            max={100_000_000}
            step={10}
            placeholder="200"
            error={errors.variableCostPerUnit}
            helperFormat="inr"
          />

          {isNegativeUnitMargin && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px] text-amber-300 flex items-start gap-2">
              <AlertCircle className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5" />
              <span>
                Unit variable cost meets or exceeds selling price. Every unit sold will generate an operational loss, making break-even unattainable.
              </span>
            </div>
          )}

          <SimulationInputField
            id="fixedMonthlyCosts"
            label="Monthly Fixed Costs"
            description="Overhead, rent, salaries, software, and administrative expenses"
            unit="INR"
            value={inputs.fixedMonthlyCosts}
            onChange={(val) => onInputChange('fixedMonthlyCosts', val)}
            min={0}
            max={1_000_000_000}
            step={1000}
            placeholder="15000"
            error={errors.fixedMonthlyCosts}
            helperFormat="inr"
          />

          <SimulationInputField
            id="demandAdjustmentPercent"
            label="Expected Demand Adjustment (%)"
            description="User-specified percentage adjustment to baseline customer volume (0% = unchanged)"
            unit="%"
            value={inputs.demandAdjustmentPercent}
            onChange={(val) => onInputChange('demandAdjustmentPercent', val)}
            min={-100}
            max={100}
            step={1}
            placeholder="0"
            error={errors.demandAdjustmentPercent}
            helperFormat="percent"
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
            <span>Deterministic engine v1.0 • Unit economics & margins</span>
          </div>
        </div>
      </form>
    </div>
  );
};
