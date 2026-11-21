import React from 'react';
import { Sliders, Activity, Scale, Compass } from 'lucide-react';

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Describe a Situation',
    description: 'Select a benchmark scenario or outline your life or career decision.',
    icon: Compass,
  },
  {
    step: '02',
    title: 'Adjust Variables',
    description: 'Fine-tune income assumptions, savings rates, overhead, and time horizon.',
    icon: Sliders,
  },
  {
    step: '03',
    title: 'Explore Possible Outcomes',
    description: 'Observe compounding trajectories, liquid milestones, and downside boundaries.',
    icon: Activity,
  },
  {
    step: '04',
    title: 'Compare Alternatives',
    description: 'Stack trajectories side-by-side to quantify opportunity costs and trade-offs.',
    icon: Scale,
  },
];

export const HowItWorks: React.FC = () => {
  return (
    <div className="rounded-xl border border-border bg-surface p-6 sm:p-8 shadow-sm mb-10">
      <div className="mb-6">
        <span className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground block mb-1">
          Methodology
        </span>
        <h2 className="text-base font-semibold text-foreground sm:text-lg">
          How RealityCheck Works
        </h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Deterministic simulation grounded in mathematical rigor, transparency, and sensitivity analysis.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {WORKFLOW_STEPS.map((s) => {
          const Icon = s.icon;
          return (
            <div
              key={s.step}
              className="relative flex flex-col justify-between rounded-lg border border-border/70 bg-surface-elevated/40 p-4 transition-all hover:bg-surface-elevated/70"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-mono text-xs font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded border border-primary/20">
                    {s.step}
                  </span>
                  <Icon className="h-4 w-4 text-muted-foreground" />
                </div>
                <h3 className="text-xs font-semibold text-foreground mb-1.5">
                  {s.title}
                </h3>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  {s.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
