import React from 'react';
import { Sparkles, Scale, AlertTriangle, ArrowRight } from 'lucide-react';
import { ComparisonSummary } from '../types/comparison';

export interface ComparisonSummaryViewProps {
  summary: ComparisonSummary | null;
}

export const ComparisonSummaryView: React.FC<ComparisonSummaryViewProps> = ({ summary }) => {
  if (!summary) return null;

  return (
    <div className="rounded-2xl border border-primary/25 bg-gradient-to-b from-primary/5 to-surface p-5 sm:p-6 shadow-sm space-y-4">
      {/* Summary Header */}
      <div className="flex items-center gap-2.5 text-xs font-mono uppercase tracking-wider text-primary">
        <Sparkles className="h-4 w-4" />
        <span className="font-semibold">Deterministic Comparative Analysis</span>
      </div>

      {/* Top Performer Headline */}
      <h3 className="text-base sm:text-lg font-bold text-foreground font-sans leading-snug">
        {summary.headline}
      </h3>

      {/* Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
        <div className="rounded-xl border border-border/70 bg-surface-elevated/50 p-4 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-mono text-muted-foreground">
            <Scale className="h-3.5 w-3.5 text-primary" />
            <span className="font-semibold text-foreground">Performance Variance</span>
          </div>
          <p className="text-xs sm:text-sm text-foreground/90 leading-relaxed font-sans">
            {summary.metricComparison}
          </p>
        </div>

        <div className="rounded-xl border border-border/70 bg-surface-elevated/50 p-4 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-mono text-muted-foreground">
            <ArrowRight className="h-3.5 w-3.5 text-amber-400" />
            <span className="font-semibold text-foreground">Trade-Off Analysis</span>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed font-sans">
            {summary.tradeoffAnalysis}
          </p>
        </div>
      </div>

      {/* Risk Notice */}
      {summary.riskNotice && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex items-start gap-3 text-xs text-amber-200">
          <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-0.5 font-mono">
            <span className="font-semibold text-amber-300 block font-sans">
              Structural Risk Detected
            </span>
            <span className="text-[11px] text-amber-300/90 leading-normal block">
              {summary.riskNotice}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
