import React from 'react';
import { InsightDriverItem } from '../types/insights';
import { TrendingUp, TrendingDown, Minus, Sliders } from 'lucide-react';

interface InsightsDriversCardProps {
  drivers: InsightDriverItem[];
}

export const InsightsDriversCard: React.FC<InsightsDriversCardProps> = ({ drivers }) => {
  return (
    <div className="rounded-xl border border-border bg-surface p-5 sm:p-6 shadow-sm">
      <div className="flex items-center gap-2 mb-1">
        <Sliders className="w-4 h-4 text-primary" />
        <h3 className="text-sm font-semibold text-foreground tracking-wide">
          Key Outcome Drivers
        </h3>
      </div>
      <p className="text-xs text-muted-foreground mb-4">
        Ranked in descending order of sensitivity impact on your primary simulation outcome.
      </p>

      <div className="space-y-3">
        {drivers.map((driver) => {
          const isHigh = driver.impactTier === 'High';
          const isMedium = driver.impactTier === 'Medium';

          return (
            <div
              key={driver.variableId}
              className="rounded-lg border border-border/70 bg-background/50 p-3.5 transition-colors hover:border-border"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex items-center justify-center w-5 h-5 rounded-full text-xs font-bold bg-primary/10 text-primary border border-primary/20">
                    {driver.rank}
                  </span>
                  <span className="text-sm font-medium text-foreground">
                    {driver.label}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {/* Impact Tier Badge */}
                  <span
                    className={`px-2 py-0.5 rounded text-xs font-medium border ${
                      isHigh
                        ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                        : isMedium
                        ? 'bg-sky-500/10 text-sky-400 border-sky-500/20'
                        : 'bg-slate-500/10 text-slate-400 border-slate-500/20'
                    }`}
                  >
                    {driver.impactTier} Impact
                  </span>

                  {/* Direction Badge */}
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                    {driver.direction === 'positive' ? (
                      <span className="flex items-center text-emerald-400 gap-0.5" title="Increasing this input increases outcome">
                        <TrendingUp className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline text-[11px]">Direct</span>
                      </span>
                    ) : driver.direction === 'negative' ? (
                      <span className="flex items-center text-rose-400 gap-0.5" title="Increasing this input decreases outcome">
                        <TrendingDown className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline text-[11px]">Inverse</span>
                      </span>
                    ) : (
                      <span className="flex items-center text-muted-foreground gap-0.5">
                        <Minus className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline text-[11px]">Neutral</span>
                      </span>
                    )}
                  </span>
                </div>
              </div>

              <p className="text-xs text-muted-foreground leading-relaxed pl-7">
                {driver.explanation}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
};
