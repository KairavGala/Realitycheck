import React from 'react';
import { InsightWhatIfItem } from '../types/insights';
import { HelpCircle, ArrowRight, Scale } from 'lucide-react';

interface InsightsWhatIfCardProps {
  whatIfScenarios: InsightWhatIfItem[];
}

export const InsightsWhatIfCard: React.FC<InsightsWhatIfCardProps> = ({ whatIfScenarios }) => {
  return (
    <div className="rounded-xl border border-border bg-surface p-5 sm:p-6 shadow-sm">
      <div className="flex items-center gap-2 mb-1">
        <HelpCircle className="w-4 h-4 text-primary" />
        <h3 className="text-sm font-semibold text-foreground tracking-wide">
          What-If Scenarios & Tradeoffs
        </h3>
      </div>
      <p className="text-xs text-muted-foreground mb-4">
        Hypothetical decision paths and behavioral tradeoffs suggested by the model.
      </p>

      <div className="space-y-3.5">
        {whatIfScenarios.map((item, idx) => (
          <div
            key={idx}
            className="rounded-lg border border-border/70 bg-background/40 p-4 transition-colors hover:border-border"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <h4 className="text-sm font-semibold text-foreground">
                {item.title}
              </h4>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-xs font-mono font-medium bg-primary/10 text-primary border border-primary/20">
                Change: {item.change}
              </span>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed mb-3">
              {item.description}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="rounded-md border border-emerald-500/20 bg-emerald-500/5 p-2.5">
                <span className="font-semibold text-emerald-400 block mb-1 flex items-center gap-1">
                  <ArrowRight className="w-3.5 h-3.5" />
                  Expected Impact
                </span>
                <p className="text-foreground/90 leading-snug">
                  {item.expectedImpact}
                </p>
              </div>

              <div className="rounded-md border border-amber-500/20 bg-amber-500/5 p-2.5">
                <span className="font-semibold text-amber-400 block mb-1 flex items-center gap-1">
                  <Scale className="w-3.5 h-3.5" />
                  Tradeoff / Consideration
                </span>
                <p className="text-foreground/90 leading-snug">
                  {item.tradeoffOrObservation}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
