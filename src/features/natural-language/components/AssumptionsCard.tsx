import React from 'react';
import { Scale, CheckCircle2 } from 'lucide-react';

export interface AssumptionsCardProps {
  assumptions: string[];
}

export const AssumptionsCard: React.FC<AssumptionsCardProps> = ({ assumptions }) => {
  if (assumptions.length === 0) return null;

  return (
    <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm space-y-3">
      <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-muted-foreground border-b border-border/70 pb-3">
        <Scale className="h-4 w-4 text-primary" />
        <span>Modeling Assumptions & Scope</span>
      </div>

      <ul className="space-y-2 text-xs text-muted-foreground font-sans">
        {assumptions.map((assumption, idx) => (
          <li key={idx} className="flex items-start gap-2.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
            <span className="leading-relaxed">{assumption}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};
