import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Calendar } from 'lucide-react';
import { TimeSeriesPoint } from '@/types/simulation';
import { formatHours, formatPercent } from '@/lib/formatters';
import { Button } from '@/components/ui/button';

export interface StudyProductivityTableProps {
  dataPoints: TimeSeriesPoint[];
}

export const StudyProductivityTable: React.FC<StudyProductivityTableProps> = ({ dataPoints }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!dataPoints || dataPoints.length === 0) return null;

  // By default, display up to 6 milestone rows or full set if expanded
  const shouldTruncate = dataPoints.length > 8 && !isExpanded;
  const displayedPoints = shouldTruncate
    ? [
        ...dataPoints.slice(0, 5),
        dataPoints[dataPoints.length - 1],
      ]
    : dataPoints;

  return (
    <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5 shadow-sm space-y-4 min-w-0 max-w-full overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-3">
        <div>
          <h3 className="text-sm font-semibold text-foreground font-mono uppercase tracking-wider flex items-center gap-2">
            <Calendar className="h-4 w-4 text-primary" />
            <span>Weekly Study Schedule Projection</span>
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Cumulative planned vs. expected completed study time across each week
          </p>
        </div>

        {dataPoints.length > 8 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-xs font-mono text-muted-foreground hover:text-foreground gap-1.5 h-8 shrink-0 self-start sm:self-auto"
          >
            {isExpanded ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                <span>Collapse Table</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                <span>Show All {dataPoints.length} Weeks</span>
              </>
            )}
          </Button>
        )}
      </div>

      <div className="w-full max-w-full overflow-x-auto rounded-xl border border-border/80">
        <table className="w-full text-left font-mono text-xs">
          <thead className="bg-surface-elevated/70 text-muted-foreground border-b border-border/80">
            <tr>
              <th className="px-4 py-3 font-medium">Timeline</th>
              <th className="px-4 py-3 font-medium">Cumulative Planned</th>
              <th className="px-4 py-3 font-medium text-[#35C99A]">Expected Completed</th>
              <th className="px-4 py-3 font-medium text-amber-400">Estimated Missed</th>
              <th className="px-4 py-3 font-medium text-right">Adherence</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/40">
            {displayedPoints.map((point) => {
              const planned = Number(point.plannedHours);
              const completed = Number(point.completedHours);
              const missed = Number(point.missedHours);
              const percent = planned > 0 ? (completed / planned) * 100 : 100;

              return (
                <tr
                  key={point.period}
                  className="hover:bg-surface-elevated/40 transition-colors"
                >
                  <td className="px-4 py-3 font-semibold text-foreground whitespace-nowrap">
                    {point.label}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                    {formatHours(planned)}
                  </td>
                  <td className="px-4 py-3 font-semibold text-[#35C99A] whitespace-nowrap">
                    {formatHours(completed)}
                  </td>
                  <td className="px-4 py-3 text-amber-400/90 whitespace-nowrap">
                    {formatHours(missed)}
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-foreground whitespace-nowrap">
                    {point.period === 0 ? '—' : formatPercent(percent, 0)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {shouldTruncate && (
        <div className="text-center pt-1">
          <button
            type="button"
            onClick={() => setIsExpanded(true)}
            className="text-xs font-mono text-primary hover:underline inline-flex items-center gap-1"
          >
            <span>Showing sample milestones. Click to expand all {dataPoints.length} weeks</span>
            <ChevronDown className="h-3 w-3" />
          </button>
        </div>
      )}
    </div>
  );
};
