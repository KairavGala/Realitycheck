import React from 'react';
import {
  Wallet,
  PiggyBank,
  TrendingUp,
  Clock,
  Percent,
  Calendar,
  AlertTriangle,
  History,
} from 'lucide-react';
import { SimulationResult } from '@/types/simulation';
import { formatINR, formatPercent, formatYears } from '@/lib/formatters';
import { MetricCard } from './MetricCard';
import { ProjectionChart } from './ProjectionChart';
import { ProjectionTable } from './ProjectionTable';
import { AssumptionsPanel } from './AssumptionsPanel';

export interface SimulationResultsPanelProps {
  result: SimulationResult;
  isOutdated: boolean;
}

export const SimulationResultsPanel: React.FC<SimulationResultsPanelProps> = ({
  result,
  isOutdated,
}) => {
  // Extract values from metrics safely
  const getMetric = (id: string) => result.metrics.find((m) => m.id === id);

  const finalValueMetric = getMetric('finalValue');
  const totalContributionsMetric = getMetric('totalContributions');
  const growthEarnedMetric = getMetric('growthEarned');
  const initialAmountMetric = getMetric('initialAmount');
  const monthlyContribMetric = getMetric('totalMonthlyContributions');
  const rateMetric = getMetric('annualGrowthRate');
  const durationMetric = getMetric('durationYears');

  const finalValueNum = Number(finalValueMetric?.value ?? 0);
  const totalContribNum = Number(totalContributionsMetric?.value ?? 0);
  const growthEarnedNum = Number(growthEarnedMetric?.value ?? 0);
  const initialAmountNum = Number(initialAmountMetric?.value ?? 0);
  const monthlyContribNum = Number(monthlyContribMetric?.value ?? 0);
  const rateNum = Number(rateMetric?.value ?? 8);
  const durationNum = Number(durationMetric?.value ?? 10);

  // Compute breakdown percentages
  const contribPercentage =
    finalValueNum > 0 ? Math.min(100, Math.round((totalContribNum / finalValueNum) * 100)) : 100;
  const growthPercentage = Math.max(0, 100 - contribPercentage);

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
              You adjusted variables in the left panel. The projection metrics and charts shown below correspond to your previous execution. Click <strong className="font-semibold text-amber-200">"Re-run Simulation"</strong> to update with current values.
            </p>
          </div>
        </div>
      )}

      {/* Hero Metric: Final Projected Value */}
      <MetricCard
        label="Final Projected Portfolio Value"
        value={formatINR(finalValueNum, { maximumFractionDigits: 0 })}
        subValue={`After ${durationNum} years of monthly compounding`}
        description="The estimated total future balance calculated at the end of the investment timeframe based on the specified regular deposits and annualized compound rate."
        isHero
        changeDirection={growthEarnedNum >= 0 ? 'positive' : 'negative'}
        badge="Primary Outcome"
      />

      {/* Composition Breakdown Bar */}
      {finalValueNum > 0 && growthEarnedNum >= 0 && (
        <div className="rounded-xl border border-border bg-surface p-4 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-muted-foreground">Portfolio Composition</span>
            <div className="flex items-center gap-3">
              <span className="text-[#35C99A]">
                Contributions: {contribPercentage}%
              </span>
              <span className="text-[#648CFF]">
                Growth: {growthPercentage}%
              </span>
            </div>
          </div>

          <div className="h-3 w-full overflow-hidden rounded-full bg-surface-elevated flex">
            <div
              className="h-full bg-[#35C99A] transition-all duration-300"
              style={{ width: `${contribPercentage}%` }}
              title={`Contributions: ${formatINR(totalContribNum)}`}
            />
            <div
              className="h-full bg-[#648CFF] transition-all duration-300"
              style={{ width: `${growthPercentage}%` }}
              title={`Growth Earned: ${formatINR(growthEarnedNum)}`}
            />
          </div>
        </div>
      )}

      {/* Key Supporting Metrics Grid */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <MetricCard
          label="Total Contributions"
          value={formatINR(totalContribNum, { maximumFractionDigits: 0 })}
          subValue={`Initial + ${formatYears(durationNum)} deposits`}
          icon={Wallet}
          description="Cumulative capital invested over the entire period."
        />

        <MetricCard
          label="Projected Growth Earned"
          value={formatINR(growthEarnedNum, { maximumFractionDigits: 0, showSign: true })}
          subValue={`${growthPercentage}% of final value`}
          icon={TrendingUp}
          changeDirection={growthEarnedNum > 0 ? 'positive' : growthEarnedNum < 0 ? 'negative' : 'neutral'}
          description="Net return generated through monthly compound growth."
        />

        <MetricCard
          label="Starting Principal"
          value={formatINR(initialAmountNum, { maximumFractionDigits: 0 })}
          subValue="Deposited at inception"
          icon={PiggyBank}
          description="Initial amount invested before compounding begins."
        />

        <MetricCard
          label="Total Monthly Deposits"
          value={formatINR(monthlyContribNum, { maximumFractionDigits: 0 })}
          subValue="Excludes starting principal"
          icon={Clock}
          description="Sum of all monthly deposits made at the end of each month."
        />

        <MetricCard
          label="Assumed Growth Rate"
          value={formatPercent(rateNum)}
          subValue="Effective annual benchmark"
          icon={Percent}
          changeDirection={rateNum > 0 ? 'positive' : rateNum < 0 ? 'negative' : 'neutral'}
          description="Assumed annual rate compounded monthly."
        />

        <MetricCard
          label="Investment Horizon"
          value={formatYears(durationNum)}
          subValue={`${durationNum * 12} monthly periods`}
          icon={Calendar}
          description="Total projection timeframe evaluated by the engine."
        />
      </div>

      {/* Projection Chart */}
      {primarySeries && (
        <ProjectionChart dataPoints={primarySeries.dataPoints} />
      )}

      {/* Projection Schedule Table */}
      {primarySeries && (
        <ProjectionTable dataPoints={primarySeries.dataPoints} />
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
