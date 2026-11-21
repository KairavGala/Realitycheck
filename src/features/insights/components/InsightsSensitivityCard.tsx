import React from 'react';
import { InsightSensitivityItem } from '../types/insights';
import { Activity, ArrowDownRight, ArrowUpRight } from 'lucide-react';

interface InsightsSensitivityCardProps {
  sensitivities: InsightSensitivityItem[];
}

export const InsightsSensitivityCard: React.FC<InsightsSensitivityCardProps> = ({
  sensitivities,
}) => {
  return (
    <div className="rounded-xl border border-border bg-surface p-5 sm:p-6 shadow-sm">
      <div className="flex items-center gap-2 mb-1">
        <Activity className="w-4 h-4 text-primary" />
        <h3 className="text-sm font-semibold text-foreground tracking-wide">
          Bounded Sensitivity Matrix
        </h3>
      </div>
      <p className="text-xs text-muted-foreground mb-4">
        Deterministic outcome shifts when individual inputs are perturbed within reasonable bounds.
      </p>

      <div className="space-y-4">
        {sensitivities.map((item) => {
          return (
            <div
              key={item.variableId}
              className="rounded-lg border border-border/70 bg-background/40 p-4 transition-colors hover:border-border"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-2 border-b border-border/40">
                <span className="text-sm font-medium text-foreground">
                  {item.label}
                </span>
                <span className="text-xs text-muted-foreground font-mono">
                  Baseline: {item.baselineValue} {item.unit || ''}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                {/* Low Variant */}
                <div className="rounded-md border border-border/50 bg-surface/50 p-3">
                  <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
                    <span className="font-semibold text-rose-400 flex items-center gap-1">
                      <ArrowDownRight className="w-3.5 h-3.5" />
                      Downside ({item.lowVariant.inputDeltaFormatted})
                    </span>
                    <span className="font-mono text-[11px]">
                      {item.lowVariant.inputValue} {item.unit || ''}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between text-sm">
                    <span className="text-xs text-muted-foreground">Impact:</span>
                    <div className="text-right">
                      {item.lowVariant.percentChange !== 0 ? (
                        <>
                          <span
                            className={`font-semibold font-mono text-xs ${
                              item.lowVariant.percentChange > 0
                                ? 'text-emerald-400'
                                : 'text-rose-400'
                            }`}
                          >
                            {item.lowVariant.percentChange > 0 ? '+' : ''}
                            {item.lowVariant.percentChange}%
                          </span>
                          <span className="text-[11px] text-muted-foreground block font-mono">
                            ({item.lowVariant.outcomeDeltaFormatted})
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="font-semibold font-mono text-xs text-foreground">
                            {item.lowVariant.outcomeDeltaFormatted}
                          </span>
                          <span className="text-[11px] text-muted-foreground block font-mono">
                            (shift from zero baseline)
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* High Variant */}
                <div className="rounded-md border border-border/50 bg-surface/50 p-3">
                  <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
                    <span className="font-semibold text-emerald-400 flex items-center gap-1">
                      <ArrowUpRight className="w-3.5 h-3.5" />
                      Upside ({item.highVariant.inputDeltaFormatted})
                    </span>
                    <span className="font-mono text-[11px]">
                      {item.highVariant.inputValue} {item.unit || ''}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between text-sm">
                    <span className="text-xs text-muted-foreground">Impact:</span>
                    <div className="text-right">
                      {item.highVariant.percentChange !== 0 ? (
                        <>
                          <span
                            className={`font-semibold font-mono text-xs ${
                              item.highVariant.percentChange > 0
                                ? 'text-emerald-400'
                                : 'text-rose-400'
                            }`}
                          >
                            {item.highVariant.percentChange > 0 ? '+' : ''}
                            {item.highVariant.percentChange}%
                          </span>
                          <span className="text-[11px] text-muted-foreground block font-mono">
                            ({item.highVariant.outcomeDeltaFormatted})
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="font-semibold font-mono text-xs text-foreground">
                            {item.highVariant.outcomeDeltaFormatted}
                          </span>
                          <span className="text-[11px] text-muted-foreground block font-mono">
                            (shift from zero baseline)
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {item.insight && (
                <p className="text-xs text-muted-foreground leading-relaxed italic border-t border-border/30 pt-2">
                  💡 {item.insight}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
