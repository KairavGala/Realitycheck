import React from 'react';
import { Play, RotateCcw, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SimulationInputField } from './SimulationInputField';

export interface StudyProductivityFormInputs {
  dailyStudyHours: number | '';
  studyDaysPerWeek: number | '';
  consistencyRate: number | '';
  durationWeeks: number | '';
}

export interface StudyProductivityInputPanelProps {
  inputs: StudyProductivityFormInputs;
  errors: Record<string, string>;
  isOutdated: boolean;
  hasRun: boolean;
  onInputChange: (field: keyof StudyProductivityFormInputs, val: number | '') => void;
  onRunSimulation: () => void;
  onResetDefaults: () => void;
}

export const StudyProductivityInputPanel: React.FC<StudyProductivityInputPanelProps> = ({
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
              Adjust study allocation and schedule consistency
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
            id="dailyStudyHours"
            label="Daily Study Hours"
            description="Planned focused study hours per available day"
            unit="Hours/day"
            value={inputs.dailyStudyHours}
            onChange={(val) => onInputChange('dailyStudyHours', val)}
            min={0.5}
            max={16}
            step={0.5}
            placeholder="4"
            error={errors.dailyStudyHours}
            helperFormat="hours"
          />

          <SimulationInputField
            id="studyDaysPerWeek"
            label="Study Days per Week"
            description="Available dedicated study days committed each week"
            unit="Days/week"
            value={inputs.studyDaysPerWeek}
            onChange={(val) => onInputChange('studyDaysPerWeek', val)}
            min={1}
            max={7}
            step={1}
            placeholder="6"
            error={errors.studyDaysPerWeek}
            helperFormat="days"
          />

          <SimulationInputField
            id="consistencyRate"
            label="Adherence Consistency Rate"
            description="Assumed percentage of scheduled study time completed"
            unit="%"
            value={inputs.consistencyRate}
            onChange={(val) => onInputChange('consistencyRate', val)}
            min={0}
            max={100}
            step={1}
            placeholder="80"
            error={errors.consistencyRate}
            helperFormat="percent"
          />

          <SimulationInputField
            id="durationWeeks"
            label="Projection Duration"
            description="Total preparation or study timeframe in weeks"
            unit="Weeks"
            value={inputs.durationWeeks}
            onChange={(val) => onInputChange('durationWeeks', val)}
            min={1}
            max={520}
            step={1}
            placeholder="12"
            error={errors.durationWeeks}
            helperFormat="weeks"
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
            <span>Deterministic engine v1.0 • Weekly accumulation</span>
          </div>
        </div>
      </form>
    </div>
  );
};
