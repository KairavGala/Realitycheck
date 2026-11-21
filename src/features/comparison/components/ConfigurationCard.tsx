import React, { useState } from 'react';
import { Trash2, Edit2, Check, AlertTriangle, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ComparisonConfig, ComparisonModelId } from '../types/comparison';
import { SimulationInputField } from '@/features/simulation/components/SimulationInputField';
import { MIN_CONFIGS } from '../utils/comparisonDefaults';

export interface ConfigurationCardProps {
  config: ComparisonConfig;
  modelId: ComparisonModelId;
  configIndex: number;
  totalConfigs: number;
  onUpdateName: (id: string, name: string) => void;
  onUpdateInput: (id: string, field: string, value: number | '') => void;
  onRemove: (id: string) => void;
}

export const ConfigurationCard: React.FC<ConfigurationCardProps> = ({
  config,
  modelId,
  configIndex: _configIndex,
  totalConfigs,
  onUpdateName,
  onUpdateInput,
  onRemove,
}) => {
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(config.name);

  const handleSaveName = () => {
    const trimmed = nameInput.trim();
    if (trimmed) {
      onUpdateName(config.id, trimmed);
    } else {
      setNameInput(config.name);
    }
    setIsEditingName(false);
  };

  const hasErrors = Object.keys(config.errors).length > 0;
  const canRemove = totalConfigs > MIN_CONFIGS;

  return (
    <div
      className="flex flex-col rounded-2xl border bg-surface p-5 shadow-sm transition-all duration-200 min-w-0"
      style={{ borderTopColor: config.color, borderTopWidth: '4px' }}
    >
      {/* Card Header */}
      <div className="flex items-center justify-between border-b border-border/70 pb-3 mb-4 gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span
            className="h-2.5 w-2.5 rounded-full shrink-0"
            style={{ backgroundColor: config.color }}
          />

          {isEditingName ? (
            <div className="flex items-center gap-1.5 flex-1 min-w-0">
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveName();
                  if (e.key === 'Escape') {
                    setNameInput(config.name);
                    setIsEditingName(false);
                  }
                }}
                className="w-full rounded border border-primary bg-surface-elevated px-2 py-0.5 text-xs font-mono text-foreground focus:outline-none"
                autoFocus
              />
              <button
                type="button"
                onClick={handleSaveName}
                className="text-primary hover:text-primary/80 p-1"
                title="Save name"
              >
                <Check className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 min-w-0">
              <h3 className="font-mono text-xs sm:text-sm font-bold text-foreground truncate">
                {config.name}
              </h3>
              <button
                type="button"
                onClick={() => setIsEditingName(true)}
                className="text-muted-foreground hover:text-foreground opacity-60 hover:opacity-100 transition-opacity p-0.5"
                title="Rename configuration"
              >
                <Edit2 className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {config.isStale && (
            <span
              className="inline-flex items-center gap-1 rounded bg-amber-500/10 border border-amber-500/30 px-1.5 py-0.5 text-[10px] font-mono text-amber-300"
              title="Inputs modified since last execution"
            >
              <AlertTriangle className="h-2.5 w-2.5 text-amber-400" />
              <span>Stale</span>
            </span>
          )}

          {hasErrors && (
            <span
              className="inline-flex items-center gap-1 rounded bg-red-500/10 border border-red-500/30 px-1.5 py-0.5 text-[10px] font-mono text-red-300"
              title="Invalid input values"
            >
              <AlertCircle className="h-2.5 w-2.5 text-red-400" />
              <span>Invalid</span>
            </span>
          )}

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onRemove(config.id)}
            disabled={!canRemove}
            className="h-7 w-7 p-0 text-muted-foreground hover:text-red-400 disabled:opacity-30"
            title={canRemove ? 'Remove this configuration' : 'Minimum 2 configurations required'}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Model-Specific Input Fields */}
      <div className="space-y-3.5 flex-1">
        {modelId === 'compound-growth' && (
          <>
            <SimulationInputField
              id={`${config.id}-initialAmount`}
              label="Initial Amount"
              unit="INR"
              value={config.inputs.initialAmount ?? ''}
              onChange={(val) => onUpdateInput(config.id, 'initialAmount', val)}
              min={0}
              max={1_000_000_000}
              step={1000}
              placeholder="10000"
              error={config.errors.initialAmount}
              helperFormat="inr"
            />

            <SimulationInputField
              id={`${config.id}-monthlyContribution`}
              label="Monthly Contribution"
              unit="INR / mo"
              value={config.inputs.monthlyContribution ?? ''}
              onChange={(val) => onUpdateInput(config.id, 'monthlyContribution', val)}
              min={0}
              max={100_000_000}
              step={500}
              placeholder="2000"
              error={config.errors.monthlyContribution}
              helperFormat="inr"
            />

            <SimulationInputField
              id={`${config.id}-annualGrowthRate`}
              label="Annual Growth Rate"
              unit="%"
              value={config.inputs.annualGrowthRate ?? ''}
              onChange={(val) => onUpdateInput(config.id, 'annualGrowthRate', val)}
              min={-99.99}
              max={1000}
              step={0.5}
              placeholder="8"
              error={config.errors.annualGrowthRate}
              helperFormat="percent"
            />

            <SimulationInputField
              id={`${config.id}-duration`}
              label="Investment Duration"
              unit="Years"
              value={config.inputs.duration ?? ''}
              onChange={(val) => onUpdateInput(config.id, 'duration', val)}
              min={1}
              max={100}
              step={1}
              placeholder="10"
              error={config.errors.duration}
              helperFormat="years"
            />
          </>
        )}

        {modelId === 'study-productivity' && (
          <>
            <SimulationInputField
              id={`${config.id}-dailyStudyHours`}
              label="Daily Study Hours"
              unit="Hours/day"
              value={config.inputs.dailyStudyHours ?? ''}
              onChange={(val) => onUpdateInput(config.id, 'dailyStudyHours', val)}
              min={0.5}
              max={16}
              step={0.5}
              placeholder="4"
              error={config.errors.dailyStudyHours}
              helperFormat="hours"
            />

            <SimulationInputField
              id={`${config.id}-studyDaysPerWeek`}
              label="Study Days per Week"
              unit="Days/week"
              value={config.inputs.studyDaysPerWeek ?? ''}
              onChange={(val) => onUpdateInput(config.id, 'studyDaysPerWeek', val)}
              min={1}
              max={7}
              step={1}
              placeholder="6"
              error={config.errors.studyDaysPerWeek}
              helperFormat="days"
            />

            <SimulationInputField
              id={`${config.id}-consistencyRate`}
              label="Consistency Rate (%)"
              unit="%"
              value={config.inputs.consistencyRate ?? ''}
              onChange={(val) => onUpdateInput(config.id, 'consistencyRate', val)}
              min={0}
              max={100}
              step={1}
              placeholder="80"
              error={config.errors.consistencyRate}
              helperFormat="percent"
            />

            <SimulationInputField
              id={`${config.id}-durationWeeks`}
              label="Duration (Weeks)"
              unit="Weeks"
              value={config.inputs.durationWeeks ?? ''}
              onChange={(val) => onUpdateInput(config.id, 'durationWeeks', val)}
              min={1}
              max={520}
              step={1}
              placeholder="12"
              error={config.errors.durationWeeks}
              helperFormat="weeks"
            />
          </>
        )}

        {modelId === 'business-pricing' && (
          <>
            <SimulationInputField
              id={`${config.id}-sellingPrice`}
              label="Selling Price per Unit"
              unit="INR"
              value={config.inputs.sellingPrice ?? ''}
              onChange={(val) => onUpdateInput(config.id, 'sellingPrice', val)}
              min={1}
              max={100_000_000}
              step={25}
              placeholder="500"
              error={config.errors.sellingPrice}
              helperFormat="inr"
            />

            <SimulationInputField
              id={`${config.id}-customersPerMonth`}
              label="Expected Units Sold / Month"
              unit="Units"
              value={config.inputs.customersPerMonth ?? ''}
              onChange={(val) => onUpdateInput(config.id, 'customersPerMonth', val)}
              min={0}
              max={10_000_000}
              step={10}
              placeholder="100"
              error={config.errors.customersPerMonth}
              helperFormat="units"
            />

            <SimulationInputField
              id={`${config.id}-variableCostPerUnit`}
              label="Variable Cost per Unit"
              unit="INR"
              value={config.inputs.variableCostPerUnit ?? ''}
              onChange={(val) => onUpdateInput(config.id, 'variableCostPerUnit', val)}
              min={0}
              max={100_000_000}
              step={10}
              placeholder="200"
              error={config.errors.variableCostPerUnit}
              helperFormat="inr"
            />

            <SimulationInputField
              id={`${config.id}-fixedMonthlyCosts`}
              label="Monthly Fixed Costs"
              unit="INR"
              value={config.inputs.fixedMonthlyCosts ?? ''}
              onChange={(val) => onUpdateInput(config.id, 'fixedMonthlyCosts', val)}
              min={0}
              max={1_000_000_000}
              step={1000}
              placeholder="15000"
              error={config.errors.fixedMonthlyCosts}
              helperFormat="inr"
            />

            <SimulationInputField
              id={`${config.id}-demandAdjustmentPercent`}
              label="Expected Demand Adjustment (%)"
              unit="%"
              value={config.inputs.demandAdjustmentPercent ?? ''}
              onChange={(val) => onUpdateInput(config.id, 'demandAdjustmentPercent', val)}
              min={-100}
              max={100}
              step={1}
              placeholder="0"
              error={config.errors.demandAdjustmentPercent}
              helperFormat="percent"
            />
          </>
        )}
      </div>
    </div>
  );
};
