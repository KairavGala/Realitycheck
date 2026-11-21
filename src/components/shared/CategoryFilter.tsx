import React from 'react';
import { ScenarioCategory } from '@/types/scenarios';
import { SCENARIO_CATEGORIES } from '@/features/scenarios/catalogue';
import { cn } from '@/lib/utils';

export interface CategoryFilterProps {
  selectedCategory: 'All' | ScenarioCategory;
  onSelectCategory: (category: 'All' | ScenarioCategory) => void;
  categoryCounts?: Record<string, number>;
  className?: string;
}

export const CategoryFilter: React.FC<CategoryFilterProps> = ({
  selectedCategory,
  onSelectCategory,
  categoryCounts,
  className,
}) => {
  return (
    <div
      className={cn(
        'flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none',
        className
      )}
      role="tablist"
      aria-label="Scenario categories"
    >
      {SCENARIO_CATEGORIES.map((cat) => {
        const isSelected = selectedCategory === cat.id;
        const count = categoryCounts ? categoryCounts[cat.id] : undefined;

        return (
          <button
            key={cat.id}
            role="tab"
            aria-selected={isSelected}
            onClick={() => onSelectCategory(cat.id)}
            className={cn(
              'inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-all duration-150',
              isSelected
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'border border-border/80 bg-surface text-muted-foreground hover:bg-surface-elevated hover:text-foreground'
            )}
          >
            <span>{cat.label}</span>
            {count !== undefined && (
              <span
                className={cn(
                  'rounded px-1.5 py-0.2 font-mono text-[10px]',
                  isSelected
                    ? 'bg-black/20 text-white'
                    : 'bg-surface-elevated text-muted-foreground'
                )}
              >
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};
