import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useModalFocusTrap } from './useModalFocusTrap';
import {
  X,
  ArrowRight,
  SlidersHorizontal,
  Info,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  BookOpen,
  Briefcase,
  Play,
  LucideIcon
} from 'lucide-react';
import { Scenario } from '@/types/scenarios';
import { Button } from '@/components/ui/button';

export interface ScenarioPreviewProps {
  scenario: Scenario | null;
  isOpen: boolean;
  onClose: () => void;
}

const ICON_MAP: Record<string, LucideIcon> = {
  'trending-up': TrendingUp,
  'book-open': BookOpen,
  briefcase: Briefcase,
};

export const ScenarioPreview: React.FC<ScenarioPreviewProps> = ({
  scenario,
  isOpen,
  onClose,
}) => {
  const navigate = useNavigate();
  const dialogRef = useModalFocusTrap(isOpen, onClose);

  if (!isOpen || !scenario) return null;

  const IconComponent = ICON_MAP[scenario.icon] || TrendingUp;

  const handleConfigureTemplate = () => {
    navigate(`/create?scenario=${scenario.id}`, {
      state: {
        scenarioId: scenario.id,
        scenarioTitle: scenario.title,
        category: scenario.category,
      },
    });
    onClose();
  };

  const handleOpenWorkspace = () => {
    navigate(`/simulate/${scenario.id}`, {
      state: {
        scenarioId: scenario.id,
        scenarioTitle: scenario.title,
        category: scenario.category,
      },
    });
    onClose();
  };

  return (
    <div
      ref={dialogRef}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scenario-preview-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-background/80 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Card */}
      <div className="relative flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-border bg-surface shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-border/80 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary shadow-sm">
              <IconComponent className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-full border border-border bg-surface-elevated px-2 py-0.5 text-[11px] font-mono text-muted-foreground">
                  {scenario.category}
                </span>
                <span className="text-xs text-muted-foreground font-mono">
                  ID: {scenario.id}
                </span>
              </div>
              <h2
                id="scenario-preview-title"
                className="text-lg font-bold text-foreground sm:text-xl mt-0.5"
              >
                {scenario.title}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-surface-elevated hover:text-foreground transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            aria-label="Close preview"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Overview & What it Explores */}
          <div>
            <h4 className="text-xs font-mono uppercase tracking-wider text-muted-foreground mb-1.5">
              Overview
            </h4>
            <p className="text-sm text-foreground/90 leading-relaxed">
              {scenario.description}
            </p>
          </div>

          <div className="rounded-xl border border-border/80 bg-surface-elevated/40 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-primary mb-1.5">
              <Info className="h-4 w-4" />
              <span>What this scenario explores</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {scenario.whatItExplores}
            </p>
          </div>

          {/* Model Variables */}
          <div>
            <h4 className="text-xs font-mono uppercase tracking-wider text-muted-foreground mb-2.5">
              Model Variables &amp; Inputs
            </h4>
            <div className="grid gap-2 sm:grid-cols-2">
              {scenario.variables.map((v) => (
                <div
                  key={v.name}
                  className="rounded-lg border border-border/80 bg-surface-elevated/60 p-3"
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-foreground mb-0.5">
                    <span>{v.name}</span>
                    {v.defaultUnit && (
                      <span className="font-mono text-[10px] text-primary bg-primary/10 px-1.5 py-0.2 rounded border border-primary/20">
                        {v.defaultUnit}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-normal">
                    {v.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Assumptions & Limitations Grid */}
          <div className="grid gap-4 sm:grid-cols-2">
            {/* Assumptions */}
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 mb-2">
                <CheckCircle2 className="h-4 w-4" />
                <span>Underlying Assumptions</span>
              </div>
              <ul className="space-y-1.5 text-xs text-muted-foreground">
                {scenario.assumptions.map((a, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <span className="text-emerald-400 font-bold mt-0.5">•</span>
                    <span>{a}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Limitations */}
            <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-400 mb-2">
                <AlertTriangle className="h-4 w-4" />
                <span>Scope &amp; Limitations</span>
              </div>
              <ul className="space-y-1.5 text-xs text-muted-foreground">
                {scenario.limitations.map((l, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <span className="text-amber-400 font-bold mt-0.5">•</span>
                    <span>{l}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between border-t border-border/80 bg-surface-elevated/30 px-6 py-4 gap-3">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Close
          </Button>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleConfigureTemplate}
              className="gap-2 font-medium"
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span>Configure This Simulation</span>
            </Button>

            {['compound-growth', 'study-productivity', 'business-pricing'].includes(scenario.id) && (
              <Button
                size="sm"
                onClick={handleOpenWorkspace}
                className="gap-2 font-medium shadow-sm bg-primary text-primary-foreground hover:bg-primary/90"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Open Simulation Workspace</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
