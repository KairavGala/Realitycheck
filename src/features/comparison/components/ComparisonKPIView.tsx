import React from 'react';
import { Table, Trophy, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { ComparisonConfig, MetricComparisonRow } from '../types/comparison';

export interface ComparisonKPIViewProps {
  configs: ComparisonConfig[];
  kpiRows: MetricComparisonRow[];
}

export const ComparisonKPIView: React.FC<ComparisonKPIViewProps> = ({
  configs,
  kpiRows,
}) => {
  if (kpiRows.length === 0) return null;

  return (
    <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5 shadow-sm space-y-4 min-w-0 max-w-full overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-3">
        <div>
          <h3 className="text-sm font-semibold text-foreground font-mono uppercase tracking-wider flex items-center gap-2">
            <Table className="h-4 w-4 text-primary" />
            <span>Side-by-Side Metric Comparison</span>
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Key analytical metrics and delta vs. Baseline across all active configurations
          </p>
        </div>
      </div>

      <div className="w-full max-w-full overflow-x-auto rounded-xl border border-border/80">
        <table className="w-full text-left font-mono text-xs">
          <thead className="bg-surface-elevated/70 text-muted-foreground border-b border-border/80">
            <tr>
              <th className="px-4 py-3 font-medium min-w-[180px]">Key Performance Indicator</th>
              {configs.map((c) => (
                <th key={c.id} className="px-4 py-3 font-medium min-w-[160px]">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: c.color }}
                    />
                    <span className="font-bold text-foreground truncate">{c.name}</span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/40">
            {kpiRows.map((row) => (
              <tr key={row.id} className="hover:bg-surface-elevated/40 transition-colors">
                <td className="px-4 py-3.5 font-semibold text-foreground whitespace-nowrap">
                  {row.label}
                </td>

                {configs.map((c) => {
                  const valItem = row.values[c.id];
                  if (!valItem) {
                    return (
                      <td key={c.id} className="px-4 py-3.5 text-muted-foreground whitespace-nowrap">
                        —
                      </td>
                    );
                  }

                  const isBest = valItem.isBest;
                  const delta = valItem.deltaFromBaseline;

                  return (
                    <td key={c.id} className="px-4 py-3.5 whitespace-nowrap">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`font-mono text-sm font-bold ${
                              isBest ? 'text-[#35C99A]' : 'text-foreground'
                            }`}
                          >
                            {valItem.formattedValue}
                          </span>

                          {isBest && (
                            <span
                              className="inline-flex items-center gap-0.5 rounded bg-[#35C99A]/10 border border-[#35C99A]/30 px-1 py-0.2 text-[9px] font-mono text-[#35C99A]"
                              title="Highest projected performance"
                            >
                              <Trophy className="h-2.5 w-2.5" />
                              <span>Best</span>
                            </span>
                          )}
                        </div>

                        {delta && delta.absoluteDelta !== 0 && (
                          <div className="flex items-center gap-1 text-[10px] font-mono">
                            {(() => {
                              const isPositiveNum = delta.absoluteDelta > 0;
                              const colorClass =
                                delta.isFavorable === true
                                  ? 'text-[#35C99A]'
                                  : delta.isFavorable === false
                                  ? 'text-amber-400'
                                  : 'text-muted-foreground';

                              return (
                                <span className={`${colorClass} inline-flex items-center gap-0.5`}>
                                  {isPositiveNum ? (
                                    <ArrowUpRight className="h-3 w-3" />
                                  ) : (
                                    <ArrowDownRight className="h-3 w-3" />
                                  )}
                                  <span>{delta.formattedDelta}</span>
                                  {delta.percentDelta !== undefined && (
                                    <span>({delta.percentDelta >= 0 ? '+' : ''}{delta.percentDelta}%)</span>
                                  )}
                                </span>
                              );
                            })()}
                            <span className="text-muted-foreground/60 text-[9px]">vs Base</span>
                          </div>
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
