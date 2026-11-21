import React from 'react';
import { Briefcase, AlertCircle, CheckCircle2 } from 'lucide-react';
import { formatINR, formatPercent, formatUnits } from '@/lib/formatters';

export interface BusinessPricingTableProps {
  sellingPrice: number;
  customers: number;
  variableCost: number;
  fixedCosts: number;
  revenue: number;
  totalVariableCosts: number;
  totalCosts: number;
  profit: number;
  contributionPerUnit: number;
  contributionMarginPercent: number;
  breakEvenCustomers: number | null;
  isBreakEvenAchievable: boolean;
}

export const BusinessPricingTable: React.FC<BusinessPricingTableProps> = ({
  sellingPrice,
  customers,
  variableCost,
  fixedCosts,
  revenue,
  totalVariableCosts,
  totalCosts,
  profit,
  contributionPerUnit,
  contributionMarginPercent,
  breakEvenCustomers,
  isBreakEvenAchievable,
}) => {
  return (
    <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5 shadow-sm space-y-4 min-w-0 max-w-full overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-3">
        <div>
          <h3 className="text-sm font-semibold text-foreground font-mono uppercase tracking-wider flex items-center gap-2">
            <Briefcase className="h-4 w-4 text-primary" />
            <span>Unit Economics & Cost Structure Breakdown</span>
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Single-month itemized accounting of revenue, variable margins, and overhead absorption
          </p>
        </div>
      </div>

      <div className="w-full max-w-full overflow-x-auto rounded-xl border border-border/80">
        <table className="w-full text-left font-mono text-xs">
          <thead className="bg-surface-elevated/70 text-muted-foreground border-b border-border/80">
            <tr>
              <th className="px-4 py-3 font-medium">Economic Parameter</th>
              <th className="px-4 py-3 font-medium">Per Unit Rate</th>
              <th className="px-4 py-3 font-medium text-right">Monthly Total</th>
              <th className="px-4 py-3 font-medium text-right">% of Revenue</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/40">
            {/* Revenue */}
            <tr className="hover:bg-surface-elevated/40 transition-colors">
              <td className="px-4 py-3 font-semibold text-foreground whitespace-nowrap">
                Gross Monthly Revenue
              </td>
              <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                {formatINR(sellingPrice)} / unit
              </td>
              <td className="px-4 py-3 font-semibold text-[#648CFF] text-right whitespace-nowrap">
                {formatINR(revenue)}
              </td>
              <td className="px-4 py-3 text-right text-muted-foreground whitespace-nowrap">
                100.0%
              </td>
            </tr>

            {/* Variable Costs */}
            <tr className="hover:bg-surface-elevated/40 transition-colors">
              <td className="px-4 py-3 text-foreground whitespace-nowrap">
                Variable Fulfillment Costs
              </td>
              <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                {formatINR(variableCost)} / unit
              </td>
              <td className="px-4 py-3 text-amber-400 text-right whitespace-nowrap">
                {formatINR(totalVariableCosts)}
              </td>
              <td className="px-4 py-3 text-right text-muted-foreground whitespace-nowrap">
                {revenue > 0 ? formatPercent((totalVariableCosts / revenue) * 100, 1) : '—'}
              </td>
            </tr>

            {/* Unit Contribution */}
            <tr className="hover:bg-surface-elevated/40 transition-colors bg-surface-elevated/20">
              <td className="px-4 py-3 font-medium text-foreground whitespace-nowrap">
                Contribution Margin
              </td>
              <td className="px-4 py-3 font-semibold text-[#35C99A] whitespace-nowrap">
                {formatINR(contributionPerUnit, { showSign: true })} / unit
              </td>
              <td className="px-4 py-3 font-semibold text-[#35C99A] text-right whitespace-nowrap">
                {formatINR(revenue - totalVariableCosts)}
              </td>
              <td className="px-4 py-3 text-right font-semibold text-[#35C99A] whitespace-nowrap">
                {formatPercent(contributionMarginPercent, 1)}
              </td>
            </tr>

            {/* Fixed Overhead */}
            <tr className="hover:bg-surface-elevated/40 transition-colors">
              <td className="px-4 py-3 text-foreground whitespace-nowrap">
                Fixed Operating Overhead
              </td>
              <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                Fixed Expense
              </td>
              <td className="px-4 py-3 text-purple-400 text-right whitespace-nowrap">
                {formatINR(fixedCosts)}
              </td>
              <td className="px-4 py-3 text-right text-muted-foreground whitespace-nowrap">
                {revenue > 0 ? formatPercent((fixedCosts / revenue) * 100, 1) : '—'}
              </td>
            </tr>

            {/* Total Costs */}
            <tr className="hover:bg-surface-elevated/40 transition-colors">
              <td className="px-4 py-3 font-medium text-foreground whitespace-nowrap">
                Total Operating Costs
              </td>
              <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                Variable + Fixed
              </td>
              <td className="px-4 py-3 font-semibold text-foreground text-right whitespace-nowrap">
                {formatINR(totalCosts)}
              </td>
              <td className="px-4 py-3 text-right text-muted-foreground whitespace-nowrap">
                {revenue > 0 ? formatPercent((totalCosts / revenue) * 100, 1) : '—'}
              </td>
            </tr>

            {/* Operating Profit */}
            <tr className="hover:bg-surface-elevated/40 transition-colors font-bold bg-surface-elevated/40">
              <td className="px-4 py-3.5 text-foreground whitespace-nowrap">
                Net Operating Profit / Loss
              </td>
              <td className="px-4 py-3.5 text-muted-foreground whitespace-nowrap">
                Revenue − Costs
              </td>
              <td
                className={`px-4 py-3.5 text-right whitespace-nowrap text-sm ${
                  profit >= 0 ? 'text-[#35C99A]' : 'text-red-400'
                }`}
              >
                {formatINR(profit, { showSign: true })}
              </td>
              <td
                className={`px-4 py-3.5 text-right whitespace-nowrap ${
                  profit >= 0 ? 'text-[#35C99A]' : 'text-red-400'
                }`}
              >
                {revenue > 0 ? formatPercent((profit / revenue) * 100, 1) : '—'}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Break-Even Callout Banner */}
      <div
        className={`rounded-xl border p-3.5 flex items-start gap-3 text-xs ${
          isBreakEvenAchievable
            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
            : 'border-red-500/30 bg-red-500/10 text-red-300'
        }`}
      >
        {isBreakEvenAchievable ? (
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
        ) : (
          <AlertCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
        )}
        <div className="space-y-0.5 font-mono">
          <span className="font-semibold block font-sans">
            {isBreakEvenAchievable
              ? `Break-Even Sales Volume: ${formatUnits(breakEvenCustomers ?? 0)}`
              : 'Break-Even Not Achievable'}
          </span>
          <span className="text-[11px] opacity-90 leading-normal block">
            {isBreakEvenAchievable
              ? `At current pricing, selling ${breakEvenCustomers} units/month covers all fixed and variable operating expenses. Current volume is ${customers} units (${
                  customers >= (breakEvenCustomers ?? 0) ? 'profitable' : 'operating at a loss'
                }).`
              : 'Selling price does not exceed unit variable cost. Every unit sold generates a loss, preventing fixed cost coverage.'}
          </span>
        </div>
      </div>
    </div>
  );
};
