import React, { useState, useMemo } from 'react';
import { PageContainer } from '@/components/layout/PageContainer';
import { PageHeader } from '@/components/layout/PageHeader';
import { ScenarioSearch } from '@/components/shared/ScenarioSearch';
import { CategoryFilter } from '@/components/shared/CategoryFilter';
import { ScenarioGrid } from '@/components/shared/ScenarioGrid';
import { ScenarioPreview } from '@/components/shared/ScenarioPreview';
import { EmptyState } from '@/components/shared/EmptyState';
import {
  SCENARIO_CATALOGUE,
  filterScenarios
} from '@/features/scenarios/catalogue';
import { Scenario, ScenarioCategory } from '@/types/scenarios';
import { SearchX, RotateCcw } from 'lucide-react';

export const ExplorePage: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | ScenarioCategory>('All');
  const [previewScenario, setPreviewScenario] = useState<Scenario | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  // Filter scenarios based on category and search query
  const filteredScenarios = useMemo(() => {
    return filterScenarios(SCENARIO_CATALOGUE, searchQuery, selectedCategory);
  }, [searchQuery, selectedCategory]);

  // Compute category counts
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {
      All: SCENARIO_CATALOGUE.length,
      Finance: 0,
      'Education & Productivity': 0,
      Business: 0,
    };
    SCENARIO_CATALOGUE.forEach((s) => {
      if (counts[s.category] !== undefined) {
        counts[s.category] += 1;
      }
    });
    return counts;
  }, []);

  const handleOpenPreview = (scenario: Scenario) => {
    setPreviewScenario(scenario);
    setPreviewOpen(true);
  };

  const handleClosePreview = () => {
    setPreviewOpen(false);
    setPreviewScenario(null);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
  };

  return (
    <PageContainer>
      <PageHeader
        title="Explore Scenarios"
        description="Browse, filter, and inspect pre-configured benchmark scenarios across wealth accumulation, skill acquisition, and venture pricing."
        badge={
          <span className="inline-flex items-center rounded-full border border-primary/20 bg-primary/10 px-2.5 py-0.5 text-xs font-mono font-medium text-primary">
            {filteredScenarios.length} of {SCENARIO_CATALOGUE.length} Available
          </span>
        }
      />

      {/* Filter and Search Bar */}
      <div className="mb-8 space-y-4 rounded-xl border border-border bg-surface p-4 sm:p-5 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="w-full sm:max-w-md">
            <ScenarioSearch
              value={searchQuery}
              onChange={setSearchQuery}
            />
          </div>

          <div className="text-xs font-mono text-muted-foreground self-start sm:self-center">
            Showing {filteredScenarios.length} {filteredScenarios.length === 1 ? 'scenario' : 'scenarios'}
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="pt-2 border-t border-border/60">
          <CategoryFilter
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            categoryCounts={categoryCounts}
          />
        </div>
      </div>

      {/* Scenarios Grid or Empty Search State */}
      {filteredScenarios.length > 0 ? (
        <ScenarioGrid
          scenarios={filteredScenarios}
          onPreview={handleOpenPreview}
        />
      ) : (
        <EmptyState
          icon={SearchX}
          title="No Scenarios Match Your Search"
          description={`No scenarios were found matching "${searchQuery}" in category "${selectedCategory}". Try adjusting your keywords or clearing active filters.`}
          badge="0 Results"
          action={{
            label: "Reset Search & Filters",
            onClick: handleResetFilters,
            icon: RotateCcw,
            variant: "outline",
          }}
        />
      )}

      {/* Scenario Preview Modal */}
      <ScenarioPreview
        scenario={previewScenario}
        isOpen={previewOpen}
        onClose={handleClosePreview}
      />
    </PageContainer>
  );
};
