import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Table as TableIcon } from 'lucide-react';
import { TimeSeriesPoint } from '@/types/simulation';
import { formatINR } from '@/lib/formatters';
import { Button } from '@/components/ui/button';

export interface ProjectionTableProps {
  dataPoints: TimeSeriesPoint[];
  className?: string;
}

export const ProjectionTable: React.FC<ProjectionTableProps> = ({ dataPoints, className }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!dataPoints || dataPoints.length === 0) return null;

  // By default show first 5 rows unless expanded
  const displayRows = isExpanded ? dataPoints : dataPoints.slice(0, 5);

  return (
    <div className={`rounded-2xl border border-border bg-surface p-4 sm:p-5 shadow-sm min-w-0 overflow-hidden w-full ${className || ''}`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-border/60 pb-3 mb-4 gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
            <TableIcon className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-foreground font-mono uppercase tracking-wider">
              Yearly Projection Schedule
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Tabular breakdown of annual cumulative deposits and compounded portfolio values
            </p>
          </div>
        </div>

        {dataPoints.length > 5 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-xs font-mono text-muted-foreground hover:text-foreground gap-1.5 h-8 px-2.5"
          >
            <span>{isExpanded ? 'Collapse' : `Show All (${dataPoints.length})`}</span>
            {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </Button>
        )}
      </div>

      {/* Responsive Table Container */}
      <div className="w-full max-w-full overflow-x-auto rounded-xl border border-border/70">
        <table className="w-full min-w-[500px] text-left text-xs font-mono">
          <thead className="border-b border-border/80 bg-surface-elevated/70 text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium uppercase tracking-wider">
                Year
              </th>
              <th scope="col" className="px-4 py-3 font-medium uppercase tracking-wider text-right">
                Portfolio Value
              </th>
              <th scope="col" className="px-4 py-3 font-medium uppercase tracking-wider text-right">
                Cumulative Contributed
              </th>
              <th scope="col" className="px-4 py-3 font-medium uppercase tracking-wider text-right">
                Compounded Growth
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/50 bg-surface/30">
            {displayRows.map((pt) => {
              const portfolio = Number(pt.portfolioValue);
              const contrib = Number(pt.cumulativeContributions);
              const growth = Number(pt.cumulativeGrowth);

              return (
                <tr
                  key={pt.period}
                  className="transition-colors hover:bg-surface-elevated/40"
                >
                  <td className="px-4 py-2.5 font-medium text-foreground whitespace-nowrap">
                    {pt.label}
                  </td>
                  <td className="px-4 py-2.5 text-right font-bold text-primary whitespace-nowrap">
                    {formatINR(portfolio, { maximumFractionDigits: 0 })}
                  </td>
                  <td className="px-4 py-2.5 text-right text-muted-foreground whitespace-nowrap">
                    {formatINR(contrib, { maximumFractionDigits: 0 })}
                  </td>
                  <td className="px-4 py-2.5 text-right font-medium text-positive whitespace-nowrap">
                    {formatINR(growth, { maximumFractionDigits: 0, showSign: true })}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {!isExpanded && dataPoints.length > 5 && (
        <div className="mt-3 text-center">
          <button
            type="button"
            onClick={() => setIsExpanded(true)}
            className="text-xs font-mono text-primary hover:underline focus:outline-none"
          >
            + {dataPoints.length - 5} more yearly periods available. Click to expand full schedule.
          </button>
        </div>
      )}
    </div>
  );
};
