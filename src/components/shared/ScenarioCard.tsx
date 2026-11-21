import React from 'react';
import { TrendingUp, BookOpen, Briefcase, ArrowRight, LucideIcon } from 'lucide-react';
import { Scenario } from '@/types/scenarios';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface ScenarioCardProps {
  scenario: Scenario;
  onPreview: (scenario: Scenario) => void;
  className?: string;
}

const CATEGORY_STYLES: Record<string, { badge: string; iconColor: string }> = {
  Finance: {
    badge: 'border-blue-500/30 bg-blue-500/10 text-blue-400',
    iconColor: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
  },
  'Education & Productivity': {
    badge: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400',
    iconColor: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  },
  Business: {
    badge: 'border-amber-500/30 bg-amber-500/10 text-amber-400',
    iconColor: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
  },
};

const ICON_MAP: Record<string, LucideIcon> = {
  'trending-up': TrendingUp,
  'book-open': BookOpen,
  briefcase: Briefcase,
};

export const ScenarioCard: React.FC<ScenarioCardProps> = ({
  scenario,
  onPreview,
  className,
}) => {
  const IconComponent = ICON_MAP[scenario.icon] || TrendingUp;
  const style = CATEGORY_STYLES[scenario.category] || {
    badge: 'border-primary/30 bg-primary/10 text-primary',
    iconColor: 'text-primary bg-primary/10 border-primary/20',
  };

  return (
    <div
      className={cn(
        'group flex flex-col justify-between rounded-xl border border-border bg-surface p-6 shadow-sm transition-all duration-200 hover:border-primary/40 hover:bg-surface/90 hover:shadow-md',
        className
      )}
    >
      <div>
        {/* Card Header: Icon & Category Badge */}
        <div className="flex items-center justify-between mb-4">
          <div
            className={cn(
              'flex h-10 w-10 items-center justify-center rounded-lg border shadow-sm',
              style.iconColor
            )}
          >
            <IconComponent className="h-5 w-5" aria-hidden="true" />
          </div>
          <span
            className={cn(
              'rounded-full border px-2.5 py-0.5 text-[11px] font-medium font-sans',
              style.badge
            )}
          >
            {scenario.category}
          </span>
        </div>

        {/* Title & Description */}
        <h3 className="text-base font-semibold text-foreground group-hover:text-primary transition-colors mb-2">
          {scenario.title}
        </h3>
        <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3 mb-5">
          {scenario.description}
        </p>

        {/* Variables Section */}
        <div className="space-y-1.5 mb-6">
          <span className="block text-[11px] font-mono uppercase tracking-wider text-muted-foreground/70">
            Variables
          </span>
          <div className="flex flex-wrap gap-1.5">
            {scenario.variables.map((v) => (
              <span
                key={v.name}
                className="inline-flex items-center rounded-md border border-border/80 bg-surface-elevated px-2 py-0.5 font-mono text-[11px] text-muted-foreground"
                title={v.description}
              >
                {v.name}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Footer Action */}
      <div className="pt-4 border-t border-border/60">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onPreview(scenario)}
          className="w-full justify-between group-hover:bg-primary group-hover:text-primary-foreground transition-all"
        >
          <span>Explore Scenario</span>
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </Button>
      </div>
    </div>
  );
};
