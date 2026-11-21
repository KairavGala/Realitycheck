import React from 'react';
import { SlidersHorizontal, UserCheck, Settings2, AlertTriangle } from 'lucide-react';
import { SupportedModelId, InputSource } from '../types/interpretation';
import { SimulationInputField } from '@/features/simulation/components/SimulationInputField';

export interface ExtractedInputsCardProps {
  modelId: SupportedModelId;
  inputs: Record<string, number | ''>;
  inputSources: Record<string, InputSource>;
  errors: Record<string, string>;
  onInputChange: (fieldId: string, val: number | '') => void;
}

const SOURCE_BADGES: Record<
  InputSource,
  { label: string; icon: React.FC<{ className?: string }>; className: string }
> = {
  provided: {
    label: 'Provided by you',
    icon: UserCheck,
    className: 'border-[#35C99A]/40 bg-[#35C99A]/10 text-[#35C99A]',
  },
  default: {
    label: 'Suggested default',
    icon: Settings2,
    className: 'border-primary/40 bg-primary/10 text-primary',
  },
  clarification: {
    label: 'Needs clarification',
    icon: AlertTriangle,
    className: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
  },
};

export const ExtractedInputsCard: React.FC<ExtractedInputsCardProps> = ({
  modelId,
  inputs,
  inputSources,
  errors,
  onInputChange,
}) => {
  const renderSourceBadge = (source: InputSource = 'default') => {
    const badge = SOURCE_BADGES[source] || SOURCE_BADGES.default;
    const Icon = badge.icon;
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.2 text-[10px] font-mono shrink-0 ${badge.className}`}
        title={`Source: ${badge.label}`}
      >
        <Icon className="h-2.5 w-2.5" />
        <span>{badge.label}</span>
      </span>
    );
  };

  return (
    <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-sm space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/70 pb-4">
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-foreground font-mono flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-primary" />
            <span>Extracted Simulation Parameters</span>
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5 font-sans">
            Review and adjust parameters. Each field indicates whether it came directly from your prompt or uses a model default.
          </p>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono shrink-0">
          <span className="flex items-center gap-1 text-[#35C99A]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#35C99A]" />
            <span>User Provided</span>
          </span>
          <span className="flex items-center gap-1 text-primary">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            <span>Default</span>
          </span>
        </div>
      </div>

      {/* Model-Specific Form Inputs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {modelId === 'compound-growth' && (
          <>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono text-muted-foreground uppercase">Initial Principal</span>
                {renderSourceBadge(inputSources.initialAmount)}
              </div>
              <SimulationInputField
                id="nl-initialAmount"
                label="Initial Amount"
                unit="INR"
                value={inputs.initialAmount ?? ''}
                onChange={(val) => onInputChange('initialAmount', val)}
                min={0}
                max={1_000_000_000}
                step={1000}
                placeholder="10000"
                error={errors.initialAmount}
                helperFormat="inr"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono text-muted-foreground uppercase">Monthly Savings</span>
                {renderSourceBadge(inputSources.monthlyContribution)}
              </div>
              <SimulationInputField
                id="nl-monthlyContribution"
                label="Monthly Contribution"
                unit="INR / mo"
                value={inputs.monthlyContribution ?? ''}
                onChange={(val) => onInputChange('monthlyContribution', val)}
                min={0}
                max={100_000_000}
                step={500}
                placeholder="2000"
                error={errors.monthlyContribution}
                helperFormat="inr"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono text-muted-foreground uppercase">Annual Return</span>
                {renderSourceBadge(inputSources.annualGrowthRate)}
              </div>
              <SimulationInputField
                id="nl-annualGrowthRate"
                label="Annual Growth Rate"
                unit="%"
                value={inputs.annualGrowthRate ?? ''}
                onChange={(val) => onInputChange('annualGrowthRate', val)}
                min={-99.9}
                max={1000}
                step={0.5}
                placeholder="8"
                error={errors.annualGrowthRate}
                helperFormat="percent"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono text-muted-foreground uppercase">Time Horizon</span>
                {renderSourceBadge(inputSources.duration)}
              </div>
              <SimulationInputField
                id="nl-duration"
                label="Investment Duration"
                unit="Years"
                value={inputs.duration ?? ''}
                onChange={(val) => onInputChange('duration', val)}
                min={1}
                max={100}
                step={1}
                placeholder="10"
                error={errors.duration}
                helperFormat="years"
              />
            </div>
          </>
        )}

        {modelId === 'study-productivity' && (
          <>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono text-muted-foreground uppercase">Daily Target</span>
                {renderSourceBadge(inputSources.dailyStudyHours)}
              </div>
              <SimulationInputField
                id="nl-dailyStudyHours"
                label="Daily Study Hours"
                unit="Hours/day"
                value={inputs.dailyStudyHours ?? ''}
                onChange={(val) => onInputChange('dailyStudyHours', val)}
                min={0.5}
                max={16}
                step={0.5}
                placeholder="4"
                error={errors.dailyStudyHours}
                helperFormat="hours"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono text-muted-foreground uppercase">Weekly Frequency</span>
                {renderSourceBadge(inputSources.studyDaysPerWeek)}
              </div>
              <SimulationInputField
                id="nl-studyDaysPerWeek"
                label="Study Days per Week"
                unit="Days/week"
                value={inputs.studyDaysPerWeek ?? ''}
                onChange={(val) => onInputChange('studyDaysPerWeek', val)}
                min={1}
                max={7}
                step={1}
                placeholder="6"
                error={errors.studyDaysPerWeek}
                helperFormat="days"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono text-muted-foreground uppercase">Adherence</span>
                {renderSourceBadge(inputSources.consistencyRate)}
              </div>
              <SimulationInputField
                id="nl-consistencyRate"
                label="Consistency Rate (%)"
                unit="%"
                value={inputs.consistencyRate ?? ''}
                onChange={(val) => onInputChange('consistencyRate', val)}
                min={0}
                max={100}
                step={1}
                placeholder="80"
                error={errors.consistencyRate}
                helperFormat="percent"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono text-muted-foreground uppercase">Timeline</span>
                {renderSourceBadge(inputSources.durationWeeks)}
              </div>
              <SimulationInputField
                id="nl-durationWeeks"
                label="Duration (Weeks)"
                unit="Weeks"
                value={inputs.durationWeeks ?? ''}
                onChange={(val) => onInputChange('durationWeeks', val)}
                min={1}
                max={520}
                step={1}
                placeholder="12"
                error={errors.durationWeeks}
                helperFormat="weeks"
              />
            </div>
          </>
        )}

        {modelId === 'business-pricing' && (
          <>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono text-muted-foreground uppercase">Price</span>
                {renderSourceBadge(inputSources.sellingPrice)}
              </div>
              <SimulationInputField
                id="nl-sellingPrice"
                label="Selling Price per Unit"
                unit="INR"
                value={inputs.sellingPrice ?? ''}
                onChange={(val) => onInputChange('sellingPrice', val)}
                min={1}
                max={100_000_000}
                step={25}
                placeholder="500"
                error={errors.sellingPrice}
                helperFormat="inr"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono text-muted-foreground uppercase">Volume</span>
                {renderSourceBadge(inputSources.customersPerMonth)}
              </div>
              <SimulationInputField
                id="nl-customersPerMonth"
                label="Expected Units Sold / Month"
                unit="Units"
                value={inputs.customersPerMonth ?? ''}
                onChange={(val) => onInputChange('customersPerMonth', val)}
                min={0}
                max={10_000_000}
                step={10}
                placeholder="100"
                error={errors.customersPerMonth}
                helperFormat="units"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono text-muted-foreground uppercase">Direct Unit Cost</span>
                {renderSourceBadge(inputSources.variableCostPerUnit)}
              </div>
              <SimulationInputField
                id="nl-variableCostPerUnit"
                label="Variable Cost per Unit"
                unit="INR"
                value={inputs.variableCostPerUnit ?? ''}
                onChange={(val) => onInputChange('variableCostPerUnit', val)}
                min={0}
                max={100_000_000}
                step={10}
                placeholder="200"
                error={errors.variableCostPerUnit}
                helperFormat="inr"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono text-muted-foreground uppercase">Monthly Overhead</span>
                {renderSourceBadge(inputSources.fixedMonthlyCosts)}
              </div>
              <SimulationInputField
                id="nl-fixedMonthlyCosts"
                label="Monthly Fixed Costs"
                unit="INR"
                value={inputs.fixedMonthlyCosts ?? ''}
                onChange={(val) => onInputChange('fixedMonthlyCosts', val)}
                min={0}
                max={1_000_000_000}
                step={1000}
                placeholder="15000"
                error={errors.fixedMonthlyCosts}
                helperFormat="inr"
              />
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono text-muted-foreground uppercase">Volume Adjustment</span>
                {renderSourceBadge(inputSources.demandAdjustmentPercent)}
              </div>
              <SimulationInputField
                id="nl-demandAdjustmentPercent"
                label="Expected Demand Adjustment (%)"
                unit="%"
                value={inputs.demandAdjustmentPercent ?? ''}
                onChange={(val) => onInputChange('demandAdjustmentPercent', val)}
                min={-100}
                max={100}
                step={5}
                placeholder="0"
                error={errors.demandAdjustmentPercent}
                helperFormat="percent"
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
};
