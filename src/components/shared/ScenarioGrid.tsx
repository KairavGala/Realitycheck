import React from 'react';
import { Scenario } from '@/types/scenarios';
import { ScenarioCard } from './ScenarioCard';
import { cn } from '@/lib/utils';

export interface ScenarioGridProps {
  scenarios: Scenario[];
  onPreview: (scenario: Scenario) => void;
  className?: string;
}

export const ScenarioGrid: React.FC<ScenarioGridProps> = ({
  scenarios,
  onPreview,
  className,
}) => {
  return (
    <div
      className={cn(
        'grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3',
        className
      )}
    >
      {scenarios.map((scenario) => (
        <ScenarioCard
          key={scenario.id}
          scenario={scenario}
          onPreview={onPreview}
        />
      ))}
    </div>
  );
};
