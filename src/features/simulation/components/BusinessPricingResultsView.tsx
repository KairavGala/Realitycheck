import React from 'react';
import {
  DollarSign,
  TrendingUp,
  Layers,
  Percent,
  Users,
  AlertTriangle,
  History,
  Target,
} from 'lucide-react';
import { SimulationResult } from '@/types/simulation';
import { formatINR, formatPercent, formatUnits } from '@/lib/formatters';
import { MetricCard } from './MetricCard';
import { BusinessPricingChart } from './BusinessPricingChart';
import { BusinessPricingTable } from './BusinessPricingTable';
import { AssumptionsPanel } from './AssumptionsPanel';

export interface BusinessPricingResultsViewProps {
  result: SimulationResult;
  isOutdated: boolean;
}

export const BusinessPricingResultsView: React.FC<BusinessPricingResultsViewProps> = ({
  result,
  isOutdated,
}) => {
  const getMetric = (id: string) => result.metrics.find((m) => m.id === id);

  const profitMetric = getMetric('profit');
  const revenueMetric = getMetric('revenue');
  const totalCostsMetric = getMetric('totalCosts');
  const variableCostsMetric = getMetric('variableCosts');
  const fixedCostsMetric = getMetric('fixedMonthlyCosts');
  const contributionPerUnitMetric = getMetric('contributionPerUnit');
  const marginPercentMetric = getMetric('contributionMarginPercent');
  const breakEvenMetric = getMetric('breakEvenCustomers');
  const customersMetric = getMetric('effectiveCustomers');

  const profit = Number(profitMetric?.value ?? 0);
  const revenue = Number(revenueMetric?.value ?? 0);
  const totalCosts = Number(totalCostsMetric?.value ?? 0);
  const variableCosts = Number(variableCostsMetric?.value ?? 0);
  const fixedCosts = Number(fixedCostsMetric?.value ?? 0);
  const contributionPerUnit = Number(contributionPerUnitMetric?.value ?? 0);
  const marginPercent = Number(marginPercentMetric?.value ?? 0);
  const customers = Number(customersMetric?.value ?? 100);

  const isBreakEvenAchievable = breakEvenMetric?.value !== 'Not Achievable';
  const breakEvenCustomers = isBreakEvenAchievable ? Number(breakEvenMetric?.value) : null;

  // Breakdown percentages of revenue
  const variableCostPercent = revenue > 0 ? Math.min(100, Math.round((variableCosts / revenue) * 100)) : 0;
  const fixedCostPercent = revenue > 0 ? Math.min(100, Math.round((fixedCosts / revenue) * 100)) : 0;
  const profitMarginPercent = revenue > 0 ? Math.round((profit / revenue) * 100) : 0;

  const sellingPrice = customers > 0 ? revenue / customers : 500;
  const unitVariableCost = customers > 0 ? variableCosts / customers : 200;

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
              You adjusted variables in the left panel. The unit economics and metrics shown below correspond to your previous execution. Click <strong className="font-semibold text-amber-200">"Re-run Simulation"</strong> to update with current values.
            </p>
          </div>
        </div>
      )}

      {/* Hero Metric: Estimated Monthly Profit / Loss */}
      <MetricCard
        label="Estimated Monthly Operating Profit / Loss"
        value={formatINR(profit, { showSign: true, maximumFractionDigits: 0 })}
        subValue={`Revenue: ${formatINR(revenue)} • Margin: ${formatPercent(profitMarginPercent, 1)}`}
        description="Estimated net monthly earnings after absorbing all variable unit fulfillment expenses and fixed operating overhead."
        isHero
        changeDirection={profit > 0 ? 'positive' : profit < 0 ? 'negative' : 'neutral'}
        badge="Primary Outcome"
      />

      {/* Revenue Absorption Bar */}
      {revenue > 0 && (
        <div className="rounded-xl border border-border bg-surface p-4 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-muted-foreground">Monthly Revenue Absorption</span>
            <div className="flex items-center gap-3">
              <span className="text-[#F0B65A]">
                Variable: {variableCostPercent}%
              </span>
              <span className="text-[#A78BFA]">
                Fixed: {fixedCostPercent}%
              </span>
              <span className={profit >= 0 ? 'text-[#35C99A]' : 'text-red-400'}>
                Profit: {profitMarginPercent}%
              </span>
            </div>
          </div>

          <div className="h-3 w-full overflow-hidden rounded-full bg-surface-elevated flex">
            <div
              className="h-full bg-[#F0B65A] transition-all duration-300"
              style={{ width: `${Math.min(100, variableCostPercent)}%` }}
              title={`Variable Costs: ${formatINR(variableCosts)}`}
            />
            <div
              className="h-full bg-[#A78BFA] transition-all duration-300"
              style={{ width: `${Math.min(100 - variableCostPercent, fixedCostPercent)}%` }}
              title={`Fixed Costs: ${formatINR(fixedCosts)}`}
            />
            {profit > 0 && (
              <div
                className="h-full bg-[#35C99A] transition-all duration-300"
                style={{ width: `${Math.max(0, 100 - variableCostPercent - fixedCostPercent)}%` }}
                title={`Operating Profit: ${formatINR(profit)}`}
              />
            )}
          </div>
        </div>
      )}

      {/* Key Supporting Metrics Grid */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <MetricCard
          label="Gross Monthly Revenue"
          value={formatINR(revenue, { maximumFractionDigits: 0 })}
          subValue={`${formatUnits(customers)} @ ${formatINR(sellingPrice)}`}
          icon={DollarSign}
          description="Total top-line gross receipts generated from customer unit sales."
        />

        <MetricCard
          label="Total Operating Costs"
          value={formatINR(totalCosts, { maximumFractionDigits: 0 })}
          subValue={`Fixed + Variable Expenses`}
          icon={Layers}
          description="Sum of direct fulfillment variable costs and fixed overhead expenses."
        />

        <MetricCard
          label="Contribution Margin"
          value={formatPercent(marginPercent, 1)}
          subValue={`${formatINR(contributionPerUnit, { showSign: true })} / unit`}
          icon={Percent}
          changeDirection={marginPercent > 0 ? 'positive' : marginPercent < 0 ? 'negative' : 'neutral'}
          description="Percentage of revenue contributing to covering fixed overhead and profit."
        />

        <MetricCard
          label="Break-Even Customer Volume"
          value={isBreakEvenAchievable && breakEvenCustomers !== null ? formatUnits(breakEvenCustomers) : 'Not Achievable'}
          subValue={
            isBreakEvenAchievable
              ? `${customers >= (breakEvenCustomers ?? 0) ? 'Currently profitable' : 'Currently operating at a loss'}`
              : 'Loss per unit sold'
          }
          icon={Target}
          changeDirection={isBreakEvenAchievable ? 'neutral' : 'negative'}
          description="Minimum customer unit volume required per month to reach zero net operating loss."
        />

        <MetricCard
          label="Unit Contribution"
          value={formatINR(contributionPerUnit, { showSign: true, maximumFractionDigits: 0 })}
          subValue={`Price − Variable Cost`}
          icon={TrendingUp}
          changeDirection={contributionPerUnit > 0 ? 'positive' : contributionPerUnit < 0 ? 'negative' : 'neutral'}
          description="Gross margin earned on each individual unit to cover fixed overhead."
        />

        <MetricCard
          label="Effective Customer Volume"
          value={formatUnits(customers)}
          subValue="Active monthly sales volume"
          icon={Users}
          description="Expected billable unit sales evaluated by the simulation engine."
        />
      </div>

      {/* Cost & Revenue Structure Chart */}
      <BusinessPricingChart
        revenue={revenue}
        variableCosts={variableCosts}
        fixedCosts={fixedCosts}
        profit={profit}
      />

      {/* Unit Economics Breakdown Table */}
      <BusinessPricingTable
        sellingPrice={sellingPrice}
        customers={customers}
        variableCost={unitVariableCost}
        fixedCosts={fixedCosts}
        revenue={revenue}
        totalVariableCosts={variableCosts}
        totalCosts={totalCosts}
        profit={profit}
        contributionPerUnit={contributionPerUnit}
        contributionMarginPercent={marginPercent}
        breakEvenCustomers={breakEvenCustomers}
        isBreakEvenAchievable={isBreakEvenAchievable}
      />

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
