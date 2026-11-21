import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { PageContainer } from '@/components/layout/PageContainer';
import { WelcomeSection } from '@/components/shared/WelcomeSection';
import { QuickCreateInput } from '@/components/shared/QuickCreateInput';
import { FeaturedScenarios } from '@/components/shared/FeaturedScenarios';
import { HowItWorks } from '@/components/shared/HowItWorks';
import { EmptyState } from '@/components/shared/EmptyState';
import { ScenarioPreview } from '@/components/shared/ScenarioPreview';
import { SCENARIO_CATALOGUE } from '@/features/scenarios/catalogue';
import { Scenario } from '@/types/scenarios';
import { useSavedSimulations } from '@/features/saved/hooks/useSavedSimulations';
import { Clock, PlusCircle, ArrowRight, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';

export const OverviewPage: React.FC = () => {
  const [selectedScenario, setSelectedScenario] = useState<Scenario | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const { simulations } = useSavedSimulations();

  const recentSimulations = useMemo(() => simulations.slice(0, 3), [simulations]);

  const handlePreview = (scenario: Scenario) => {
    setSelectedScenario(scenario);
    setPreviewOpen(true);
  };

  const handleClosePreview = () => {
    setPreviewOpen(false);
    setSelectedScenario(null);
  };

  return (
    <PageContainer>
      {/* Welcome Hero */}
      <WelcomeSection />

      {/* Quick Scenario Creation Input */}
      <QuickCreateInput />

      {/* Featured Scenarios Catalogue */}
      <FeaturedScenarios
        scenarios={SCENARIO_CATALOGUE}
        onPreview={handlePreview}
      />

      {/* How RealityCheck Works */}
      <HowItWorks />

      {/* Recent Simulations Section */}
      <div className="mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-semibold text-foreground sm:text-lg flex items-center gap-2">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <span>Recent Simulations</span>
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Your recent calculation runs and model snapshots.
            </p>
          </div>

          {simulations.length > 0 && (
            <Link
              to="/saved"
              className="text-xs font-mono text-primary hover:text-primary/80 transition-colors flex items-center gap-1 self-start sm:self-auto"
            >
              <span>View All Saved ({simulations.length})</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          )}
        </div>

        {recentSimulations.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {recentSimulations.map((sim) => {
              const primaryMetric = sim.result.metrics[0];
              const dateStr = new Date(sim.updatedAt).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              });

              return (
                <div
                  key={sim.id}
                  className="rounded-xl border border-border bg-surface p-5 shadow-sm hover:border-primary/40 transition-colors flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded border border-primary/20 bg-primary/10 text-primary">
                        {sim.scenarioTitle}
                      </span>
                      <span className="text-[11px] font-mono text-muted-foreground">
                        {dateStr}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-semibold text-foreground text-sm tracking-tight truncate">
                        {sim.name}
                      </h3>
                      {sim.description && (
                        <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                          {sim.description}
                        </p>
                      )}
                    </div>

                    {primaryMetric && (
                      <div className="rounded-lg border border-border/60 bg-surface-elevated/50 p-2.5">
                        <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground/70 block">
                          {primaryMetric.label}
                        </span>
                        <span className="text-base font-bold font-mono text-foreground mt-0.5 block">
                          {primaryMetric.formattedValue}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="pt-4 mt-4 border-t border-border/60">
                    <Link
                      to={`/simulate/${sim.scenarioId}?savedId=${sim.id}`}
                      className="w-full block"
                    >
                      <Button
                        variant="secondary"
                        size="sm"
                        className="w-full justify-between text-xs"
                      >
                        <span>Open Workspace</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={Clock}
            title="No Recent Simulations Found"
            description="You haven't run any simulations yet. Choose a benchmark scenario above or create a custom simulation to see your projection history here."
            badge="Zero Local History"
            action={{
              label: "Create First Simulation",
              to: "/create",
              icon: PlusCircle,
              variant: "default",
            }}
          />
        )}
      </div>

      {/* Scenario Detail Preview Modal */}
      <ScenarioPreview
        scenario={selectedScenario}
        isOpen={previewOpen}
        onClose={handleClosePreview}
      />
    </PageContainer>
  );
};
