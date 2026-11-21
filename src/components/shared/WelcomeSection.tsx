import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, SlidersHorizontal, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';

export const WelcomeSection: React.FC = () => {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-b from-surface-elevated/40 via-surface to-surface p-6 sm:p-10 shadow-sm mb-10">
      <div className="max-w-3xl space-y-4">
        {/* Architecture Badge */}
        <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-mono font-medium text-primary">
          <Sparkles className="h-3.5 w-3.5" />
          <span>RealityCheck Architecture v1.0 • Module M2</span>
        </div>

        {/* Headline */}
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl lg:text-5xl leading-tight">
          Ground your life &amp; financial decisions in mathematical reality.
        </h1>

        {/* Narrative Description */}
        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-2xl">
          RealityCheck simulates long-term career moves, compounding capital, and lifestyle trade-offs
          using deterministic models, sensitivity analysis, and multi-scenario comparisons.
        </p>

        {/* Call to Actions */}
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Link to="/create">
            <Button size="default" className="gap-2 font-medium shadow-sm">
              <SlidersHorizontal className="h-4 w-4" />
              <span>Create Simulation</span>
            </Button>
          </Link>

          <Link to="/explore">
            <Button variant="outline" size="default" className="gap-2 font-medium">
              <Compass className="h-4 w-4 text-primary" />
              <span>Explore Scenarios</span>
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
};
