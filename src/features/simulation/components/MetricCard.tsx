import React from 'react';
import { TrendingUp, TrendingDown, Minus, LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface MetricCardProps {
  label: string;
  value: string;
  subValue?: string;
  description?: string;
  changeDirection?: 'positive' | 'negative' | 'neutral';
  isHero?: boolean;
  icon?: LucideIcon;
  badge?: string;
  className?: string;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  label,
  value,
  subValue,
  description,
  changeDirection,
  isHero = false,
  icon: Icon,
  badge,
  className,
}) => {
  const getDirectionIcon = () => {
    if (changeDirection === 'positive') {
      return <TrendingUp className="h-3.5 w-3.5 text-positive" />;
    }
    if (changeDirection === 'negative') {
      return <TrendingDown className="h-3.5 w-3.5 text-red-400" />;
    }
    if (changeDirection === 'neutral') {
      return <Minus className="h-3.5 w-3.5 text-muted-foreground" />;
    }
    return null;
  };

  if (isHero) {
    return (
      <div
        className={cn(
          'relative overflow-hidden rounded-2xl border border-primary/40 bg-gradient-to-b from-surface-elevated/90 to-surface p-6 shadow-lg',
          className
        )}
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono uppercase tracking-wider text-primary font-medium">
              {label}
            </span>
            {badge && (
              <span className="rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[10px] font-mono text-primary">
                {badge}
              </span>
            )}
          </div>
          {getDirectionIcon()}
        </div>

        <div className="flex flex-wrap items-baseline gap-2 sm:gap-3">
          <span className="font-mono text-2xl sm:text-4xl font-bold tracking-tight text-foreground">
            {value}
          </span>
          {subValue && (
            <span className="font-mono text-xs text-muted-foreground">
              {subValue}
            </span>
          )}
        </div>

        {description && (
          <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
            {description}
          </p>
        )}
      </div>
    );
  }

  return (
    <div
      className={cn(
        'rounded-xl border border-border/80 bg-surface p-4 shadow-sm transition-colors hover:border-border',
        className
      )}
    >
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-xs font-medium text-muted-foreground">
          {label}
        </span>
        <div className="flex items-center gap-1.5">
          {Icon && <Icon className="h-3.5 w-3.5 text-muted-foreground/70" />}
          {getDirectionIcon()}
        </div>
      </div>

      <div className="font-mono text-lg font-bold text-foreground">
        {value}
      </div>

      {subValue && (
        <div className="font-mono text-[11px] text-muted-foreground mt-0.5">
          {subValue}
        </div>
      )}

      {description && (
        <p className="mt-1 text-[11px] text-muted-foreground/80 leading-normal line-clamp-2">
          {description}
        </p>
      )}
    </div>
  );
};
