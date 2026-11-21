import React from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronRight,
  ArrowLeft,
  TrendingUp,
  BookOpen,
  Briefcase,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  BookmarkCheck,
  BookmarkPlus,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SavedSimulation } from '@/features/saved/types/savedSimulation';

export interface SimulationWorkspaceHeaderProps {
  scenarioTitle: string;
  category: string;
  description: string;
  hasRun: boolean;
  isOutdated: boolean;
  savedRecord?: SavedSimulation | null;
  onSaveClick?: () => void;
  onExploreClick?: () => void;
}

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  Finance: TrendingUp,
  'Education & Productivity': BookOpen,
  Business: Briefcase,
};

export const SimulationWorkspaceHeader: React.FC<SimulationWorkspaceHeaderProps> = ({
  scenarioTitle,
  category,
  description,
  hasRun,
  isOutdated,
  savedRecord,
  onSaveClick,
}) => {
  const CategoryIcon = CATEGORY_ICONS[category] || TrendingUp;

  return (
    <div className="mb-8 space-y-4">
      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs font-mono text-muted-foreground">
        <Link to="/" className="hover:text-foreground transition-colors">
          Overview
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link to="/explore" className="hover:text-foreground transition-colors">
          Explore Scenarios
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-foreground font-medium">{scenarioTitle}</span>
      </nav>

      {/* Main Header Row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between min-w-0">
        <div className="space-y-1.5 max-w-2xl min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
              <CategoryIcon className="h-4 w-4" />
            </div>

            <span className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-xs font-mono text-primary font-medium">
              {category}
            </span>

            {/* Saved Snapshot Badge */}
            {savedRecord && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 text-xs font-mono text-cyan-300">
                <BookmarkCheck className="h-3 w-3 text-cyan-400" />
                <span className="max-w-[180px] sm:max-w-xs truncate">
                  Saved: {savedRecord.name}
                </span>
              </span>
            )}

            {/* Status Indicator Pill */}
            {!hasRun ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-elevated px-2.5 py-0.5 text-xs font-mono text-muted-foreground">
                <Sparkles className="h-3 w-3 text-primary" />
                <span>Ready to Simulate</span>
              </span>
            ) : isOutdated ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-xs font-mono text-amber-300">
                <AlertTriangle className="h-3 w-3 text-amber-400" />
                <span>Inputs Modified</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-positive/30 bg-positive/10 px-2.5 py-0.5 text-xs font-mono text-positive">
                <CheckCircle2 className="h-3 w-3 text-positive" />
                <span>Simulation Active</span>
              </span>
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground font-sans">
            {scenarioTitle}
          </h1>

          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            {description}
          </p>
        </div>

        {/* Action Buttons: Save & Back to Explore */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {onSaveClick && (
            <Button
              variant={savedRecord ? 'outline' : 'default'}
              size="sm"
              onClick={onSaveClick}
              disabled={!hasRun || isOutdated}
              className="gap-2 font-medium"
              title={
                !hasRun
                  ? 'Run a simulation before saving'
                  : isOutdated
                  ? 'Inputs modified. Re-run simulation before saving'
                  : savedRecord
                  ? 'Update saved simulation'
                  : 'Save simulation to local storage'
              }
            >
              <BookmarkPlus className="h-4 w-4" />
              <span>{savedRecord ? 'Update Saved' : 'Save Simulation'}</span>
            </Button>
          )}

          <Link to="/explore">
            <Button variant="outline" size="sm" className="gap-2 font-medium">
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Explore</span>
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
};
