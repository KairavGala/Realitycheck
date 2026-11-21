import React from 'react';
import {
  BookOpen,
  Calendar,
  Clock,
  Target,
  Percent,
  AlertTriangle,
  History,
  CheckCircle2,
} from 'lucide-react';
import { SimulationResult } from '@/types/simulation';
import { formatHours, formatDays, formatWeeks, formatPercent } from '@/lib/formatters';
import { MetricCard } from './MetricCard';
import { StudyProductivityChart } from './StudyProductivityChart';
import { StudyProductivityTable } from './StudyProductivityTable';
import { AssumptionsPanel } from './AssumptionsPanel';

export interface StudyProductivityResultsViewProps {
  result: SimulationResult;
  isOutdated: boolean;
}

export const StudyProductivityResultsView: React.FC<StudyProductivityResultsViewProps> = ({
  result,
  isOutdated,
}) => {
  const getMetric = (id: string) => result.metrics.find((m) => m.id === id);

  const completedHoursMetric = getMetric('expectedCompletedHours');
  const totalPlannedMetric = getMetric('totalPlannedHours');
  const missedHoursMetric = getMetric('missedHours');
  const expectedWeeklyMetric = getMetric('expectedWeeklyHours');
  const plannedWeeklyMetric = getMetric('plannedWeeklyHours');
  const completedDaysMetric = getMetric('expectedCompletedStudyDays');
  const plannedDaysMetric = getMetric('plannedStudyDays');
  const consistencyMetric = getMetric('consistencyRate');
  const durationMetric = getMetric('durationWeeks');

  const completedHours = Number(completedHoursMetric?.value ?? 0);
  const totalPlannedHours = Number(totalPlannedMetric?.value ?? 0);
  const missedHours = Number(missedHoursMetric?.value ?? 0);
  const expectedWeekly = Number(expectedWeeklyMetric?.value ?? 0);
  const plannedWeekly = Number(plannedWeeklyMetric?.value ?? 0);
  const completedDays = Number(completedDaysMetric?.value ?? 0);
  const plannedDays = Number(plannedDaysMetric?.value ?? 0);
  const consistency = Number(consistencyMetric?.value ?? 80);
  const duration = Number(durationMetric?.value ?? 12);

  const completionPercent =
    totalPlannedHours > 0
      ? Math.min(100, Math.round((completedHours / totalPlannedHours) * 100))
      : 100;
  const missedPercent = Math.max(0, 100 - completionPercent);

  const primarySeries = result.series[0];

  return (
    <div className="space-y-6 min-w-0 w-full">
      {/* Outdated Result Warning Banner */}
      {isOutdated && (
        <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 shadow-sm flex items-start gap-3.5">
          <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="text-sm font-semibold text-amber-300 font-sans">
              Outdated Projection View
            </h4>
            <p className="text-xs text-amber-300/80 leading-relaxed">
              You adjusted parameters in the configuration panel. The projection metrics and charts shown below correspond to your previous run. Click <strong className="font-semibold text-amber-200">"Re-run Simulation"</strong> to update with current values.
            </p>
          </div>
        </div>
      )}

      {/* Hero Metric: Expected Completed Study Hours */}
      <MetricCard
        label="Expected Completed Study Hours"
        value={formatHours(completedHours)}
        subValue={`Across ${formatWeeks(duration)} under ${consistency}% consistency`}
        description="The estimated total focused study hours successfully accumulated across the projection period accounting for realistic consistency and recovery variance."
        isHero
        changeDirection={completedHours > 0 ? 'positive' : 'neutral'}
        badge="Primary Outcome"
      />

      {/* Progress Breakdown Bar */}
      {totalPlannedHours > 0 && (
        <div className="rounded-xl border border-border bg-surface p-4 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-muted-foreground">Study Time Allocation</span>
            <div className="flex items-center gap-3">
              <span className="text-[#35C99A]">
                Expected Completed: {completionPercent}%
              </span>
              <span className="text-amber-400">
                Estimated Missed: {missedPercent}%
              </span>
            </div>
          </div>

          <div className="h-3 w-full overflow-hidden rounded-full bg-surface-elevated flex">
            <div
              className="h-full bg-[#35C99A] transition-all duration-300"
              style={{ width: `${completionPercent}%` }}
              title={`Completed: ${formatHours(completedHours)}`}
            />
            <div
              className="h-full bg-amber-500/80 transition-all duration-300"
              style={{ width: `${missedPercent}%` }}
              title={`Missed: ${formatHours(missedHours)}`}
            />
          </div>
        </div>
      )}

      {/* Key Supporting Metrics Grid */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <MetricCard
          label="Total Planned Target"
          value={formatHours(totalPlannedHours)}
          subValue="Target at 100% adherence"
          icon={Target}
          description="Total hours that would be completed if every planned study session occurred without disruption."
        />

        <MetricCard
          label="Estimated Missed Time"
          value={formatHours(missedHours)}
          subValue={`${missedPercent}% of scheduled time`}
          icon={Clock}
          changeDirection={missedHours > 0 ? 'negative' : 'neutral'}
          description="Estimated uncompleted study hours resulting from the consistency rate assumption."
        />

        <MetricCard
          label="Effective Weekly Study"
          value={`${formatHours(expectedWeekly)}/wk`}
          subValue={`Target: ${formatHours(plannedWeekly)}/wk`}
          icon={BookOpen}
          description="Average weekly focused study hours expected to be completed."
        />

        <MetricCard
          label="Expected Active Study Days"
          value={formatDays(completedDays)}
          subValue={`Out of ${formatDays(plannedDays)} planned`}
          icon={Calendar}
          description="Estimated full study sessions completed across the projection horizon."
        />

        <MetricCard
          label="Adherence Consistency"
          value={formatPercent(consistency, 0)}
          subValue="Assumed completion probability"
          icon={Percent}
          changeDirection={consistency >= 80 ? 'positive' : consistency >= 50 ? 'neutral' : 'negative'}
          description="Assumed percentage of scheduled study sessions completed."
        />

        <MetricCard
          label="Projection Horizon"
          value={formatWeeks(duration)}
          subValue={`${plannedDays} scheduled days`}
          icon={CheckCircle2}
          description="Total preparation or study timeframe evaluated by the engine."
        />
      </div>

      {/* Trajectory Chart */}
      {primarySeries && (
        <StudyProductivityChart dataPoints={primarySeries.dataPoints} />
      )}

      {/* Projection Schedule Table */}
      {primarySeries && (
        <StudyProductivityTable dataPoints={primarySeries.dataPoints} />
      )}

      {/* Underlying Assumptions and Limitations */}
      <AssumptionsPanel
        assumptions={result.assumptions}
        limitations={result.limitations}
      />

      {/* Provenance Footer */}
      <div className="flex flex-col sm:flex-row items-center justify-between border-t border-border/60 pt-4 text-[11px] font-mono text-muted-foreground gap-2">
        <div className="flex items-center gap-1.5">
          <History className="h-3.5 w-3.5" />
          <span>Executed at {new Date(result.metadata.executedAt).toLocaleTimeString()}</span>
        </div>
        <div>
          Engine v{result.metadata.engineVersion} • Duration: {result.metadata.executionDurationMs}ms
        </div>
      </div>
    </div>
  );
};
