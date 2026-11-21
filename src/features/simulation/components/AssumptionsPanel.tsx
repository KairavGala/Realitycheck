import React from 'react';
import { CheckCircle2, AlertTriangle, ShieldAlert } from 'lucide-react';

export interface AssumptionsPanelProps {
  assumptions: string[];
  limitations: string[];
  className?: string;
}

export const AssumptionsPanel: React.FC<AssumptionsPanelProps> = ({
  assumptions,
  limitations,
  className,
}) => {
  return (
    <div className={`space-y-4 ${className || ''}`}>
      <div className="grid gap-4 sm:grid-cols-2">
        {/* Underlying Assumptions */}
        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-5 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400 font-mono mb-3">
            <CheckCircle2 className="h-4 w-4" />
            <span>Model Assumptions</span>
          </div>
          <ul className="space-y-2 text-xs text-muted-foreground leading-relaxed">
            {assumptions.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="text-emerald-400 font-bold mt-0.5">•</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Limitations & Scope */}
        <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-5 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-400 font-mono mb-3">
            <AlertTriangle className="h-4 w-4" />
            <span>Scope &amp; Limitations</span>
          </div>
          <ul className="space-y-2 text-xs text-muted-foreground leading-relaxed">
            {limitations.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="text-amber-400 font-bold mt-0.5">•</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Illustrative Disclaimer */}
      <div className="rounded-xl border border-border/80 bg-surface-elevated/40 p-4 flex items-start gap-3">
        <ShieldAlert className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
        <p className="text-[11px] text-muted-foreground leading-relaxed">
          <strong className="text-foreground font-medium font-sans">Illustrative Projection Only: </strong>
          This model provides deterministic calculations under constant return assumptions. Market yields are volatile, experience sequence-of-returns variance, and are not guaranteed. Past benchmarks and illustrative compounding curves do not constitute investment advice or a financial guarantee.
        </p>
      </div>
    </div>
  );
};
