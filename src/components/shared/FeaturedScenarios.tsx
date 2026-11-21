import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, ArrowRight } from 'lucide-react';
import { Scenario } from '@/types/scenarios';
import { ScenarioGrid } from './ScenarioGrid';

export interface FeaturedScenariosProps {
  scenarios: Scenario[];
  onPreview: (scenario: Scenario) => void;
}

export const FeaturedScenarios: React.FC<FeaturedScenariosProps> = ({
  scenarios,
  onPreview,
}) => {
  return (
    <div className="mb-10">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-lg font-bold text-foreground sm:text-xl flex items-center gap-2">
            <Compass className="h-5 w-5 text-primary" />
            <span>Featured Scenarios</span>
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Curated simulation templates grounded in empirical mathematical models.
          </p>
        </div>

        <Link
          to="/explore"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:text-primary/80 transition-colors"
        >
          <span>View All ({scenarios.length})</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <ScenarioGrid scenarios={scenarios} onPreview={onPreview} />
    </div>
  );
};
