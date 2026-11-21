import React from 'react';
import { Sparkles, Quote, ShieldCheck, Cpu } from 'lucide-react';
import { ScenarioInterpretation } from '../types/interpretation';

export interface InterpretationSummaryCardProps {
  interpretation: ScenarioInterpretation;
  originalPrompt: string;
  isDemoMode?: boolean;
}

export const InterpretationSummaryCard: React.FC<InterpretationSummaryCardProps> = ({
  interpretation,
  originalPrompt,
  isDemoMode = false,
}) => {
  const confidencePercent = Math.round(interpretation.confidence * 100);

  return (
    <div className="rounded-2xl border border-primary/25 bg-gradient-to-b from-primary/10 via-surface to-surface p-5 sm:p-6 shadow-sm space-y-4">
      {/* Top Meta Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-primary/20 pb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/20 text-primary border border-primary/30">
            <Sparkles className="h-4 w-4" />
          </div>
          <div className="flex items-center gap-2 text-xs font-mono">
            <span className="font-semibold text-foreground uppercase tracking-wider">
              Interpretation Complete
            </span>
            <span className="text-muted-foreground">•</span>
            <span className="text-primary font-medium">Ready for Review</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isDemoMode && (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[10px] font-mono text-amber-300">
              <Cpu className="h-3 w-3" />
              <span>Offline / Demo Mode</span>
            </span>
          )}

          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-mono ${
              confidencePercent >= 80
                ? 'border-[#35C99A]/40 bg-[#35C99A]/10 text-[#35C99A]'
                : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
            }`}
          >
            <ShieldCheck className="h-3 w-3" />
            <span>{confidencePercent}% Confidence</span>
          </span>
        </div>
      </div>

      {/* Summary Narrative */}
      <div className="space-y-1">
        <h3 className="text-base sm:text-lg font-bold text-foreground font-sans leading-snug">
          {interpretation.interpretationSummary}
        </h3>
        <p className="text-xs text-muted-foreground font-sans">
          Review the extracted configuration parameters below. You have complete control to modify any field before launching your simulation.
        </p>
      </div>

      {/* Original Prompt Quote */}
      <div className="rounded-xl border border-border/80 bg-surface-elevated/40 p-3.5 space-y-1 text-xs">
        <div className="flex items-center gap-1.5 text-[10px] font-mono text-muted-foreground uppercase tracking-wider">
          <Quote className="h-3 w-3 text-primary" />
          <span>Your Original Prompt</span>
        </div>
        <p className="font-mono text-foreground/90 italic pl-2 border-l-2 border-primary/50">
          "{originalPrompt}"
        </p>
      </div>
    </div>
  );
};
