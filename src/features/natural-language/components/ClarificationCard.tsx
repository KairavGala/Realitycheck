import React from 'react';
import { AlertCircle, HelpCircle, CheckCircle2, ArrowRight } from 'lucide-react';
import { MissingInputItem, AmbiguousFieldItem } from '../types/interpretation';

export interface ClarificationCardProps {
  missingInputs: MissingInputItem[];
  ambiguousFields: AmbiguousFieldItem[];
  onSupplyMissingValue?: (fieldId: string, val: number) => void;
}

export const ClarificationCard: React.FC<ClarificationCardProps> = ({
  missingInputs,
  ambiguousFields,
}) => {
  const hasIssues = missingInputs.length > 0 || ambiguousFields.length > 0;

  if (!hasIssues) {
    return (
      <div className="rounded-2xl border border-[#35C99A]/30 bg-[#35C99A]/5 p-4 sm:p-5 flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#35C99A]/10 text-[#35C99A] border border-[#35C99A]/20 shrink-0">
          <CheckCircle2 className="h-5 w-5" />
        </div>
        <div className="space-y-0.5">
          <h4 className="text-xs font-semibold text-foreground font-mono uppercase tracking-wider">
            All Key Parameters Accounted For
          </h4>
          <p className="text-xs text-muted-foreground font-sans">
            Your situation description provided sufficient information. Any omitted non-essential inputs have been set to standard baseline defaults.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5 shadow-sm space-y-4">
      {/* Header */}
      <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-amber-400 border-b border-amber-500/20 pb-3">
        <HelpCircle className="h-4 w-4 shrink-0" />
        <span>Clarification & Missing Information</span>
      </div>

      <p className="text-xs text-muted-foreground font-sans">
        The description was missing certain parameters. RealityCheck assigned standard defaults, which you can adjust in the configuration panel above:
      </p>

      {/* Missing Inputs List */}
      {missingInputs.length > 0 && (
        <div className="space-y-2.5">
          {missingInputs.map((item) => (
            <div
              key={item.fieldId}
              className="rounded-xl border border-amber-500/20 bg-surface/80 p-3.5 space-y-1.5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                <span className="font-semibold text-foreground font-mono">
                  {item.label}
                </span>
                <span className="text-[11px] font-mono text-amber-300">
                  Assumed Default: {String(item.defaultValue)} {item.unit || ''}
                </span>
              </div>

              <p className="text-xs text-muted-foreground font-sans">
                {item.description}
              </p>

              {item.suggestedPrompt && (
                <div className="pt-1 text-[11px] font-mono text-muted-foreground/80 flex items-center gap-1">
                  <ArrowRight className="h-3 w-3 text-primary shrink-0" />
                  <span>Example phrasing: "{item.suggestedPrompt}"</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Ambiguous Fields List */}
      {ambiguousFields.length > 0 && (
        <div className="space-y-2.5 pt-2 border-t border-amber-500/20">
          <span className="text-xs font-mono uppercase tracking-wider text-amber-400 block">
            Ambiguous Phrasing:
          </span>
          {ambiguousFields.map((item) => (
            <div
              key={item.fieldId}
              className="rounded-xl border border-amber-500/20 bg-surface/80 p-3.5 space-y-1"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                <AlertCircle className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                <span className="font-mono">{item.label}</span>
                <span className="text-muted-foreground font-normal">
                  ("{item.userStatedValue}")
                </span>
              </div>
              <p className="text-xs text-amber-200/90 font-sans">
                {item.clarificationQuestion}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
