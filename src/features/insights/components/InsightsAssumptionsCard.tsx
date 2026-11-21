import React from 'react';
import { InsightAssumptionItem } from '../types/insights';
import { AlertTriangle, ShieldAlert, FileText } from 'lucide-react';

interface InsightsAssumptionsCardProps {
  assumptionsAndLimitations: InsightAssumptionItem[];
}

export const InsightsAssumptionsCard: React.FC<InsightsAssumptionsCardProps> = ({
  assumptionsAndLimitations,
}) => {
  return (
    <div className="rounded-xl border border-border bg-surface p-5 sm:p-6 shadow-sm">
      <div className="flex items-center gap-2 mb-1">
        <AlertTriangle className="w-4 h-4 text-amber-400" />
        <h3 className="text-sm font-semibold text-foreground tracking-wide">
          Modeling Assumptions & Limitations
        </h3>
      </div>
      <p className="text-xs text-muted-foreground mb-4">
        Real-world boundaries, exclusions, and behavioral factors not captured in deterministic equations.
      </p>

      <div className="space-y-3">
        {assumptionsAndLimitations.map((item, idx) => {
          const isRisk = item.category === 'Risk';
          const isLimitation = item.category === 'Limitation';

          return (
            <div
              key={idx}
              className="rounded-lg border border-border/70 bg-background/40 p-3.5 transition-colors hover:border-border"
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-2">
                  {isRisk ? (
                    <ShieldAlert className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  ) : isLimitation ? (
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  ) : (
                    <FileText className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  )}
                  <h4 className="text-xs font-semibold text-foreground">
                    {item.title}
                  </h4>
                </div>

                <span
                  className={`px-2 py-0.5 rounded text-[11px] font-medium border ${
                    isRisk
                      ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                      : isLimitation
                      ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                      : 'bg-sky-500/10 text-sky-400 border-sky-500/20'
                  }`}
                >
                  {item.category}
                </span>
              </div>

              <p className="text-xs text-muted-foreground leading-relaxed pl-5.5">
                {item.description}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
};
