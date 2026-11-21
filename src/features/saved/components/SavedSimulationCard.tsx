import React from 'react';
import { SavedSimulation } from '../types/savedSimulation';
import { Button } from '@/components/ui/button';
import {
  TrendingUp,
  GraduationCap,
  Briefcase,
  Play,
  Edit3,
  Copy,
  Trash2,
  Clock,
} from 'lucide-react';

interface SavedSimulationCardProps {
  simulation: SavedSimulation;
  onOpen: (simulation: SavedSimulation) => void;
  onEdit: (simulation: SavedSimulation) => void;
  onDuplicate: (simulation: SavedSimulation) => void;
  onDelete: (simulation: SavedSimulation) => void;
  isPersistent?: boolean;
}

export const SavedSimulationCard: React.FC<SavedSimulationCardProps> = ({
  simulation,
  onOpen,
  onEdit,
  onDuplicate,
  onDelete,
  isPersistent = true,
}) => {
  const isFinance = simulation.scenarioId === 'compound-growth';
  const isStudy = simulation.scenarioId === 'study-productivity';

  const primaryMetric = simulation.result?.metrics?.[0];

  const updatedDateFormatted = new Date(simulation.updatedAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="rounded-xl border border-border bg-surface p-5 shadow-sm hover:border-border/80 transition-all flex flex-col justify-between">
      <div>
        {/* Top Header: Badge + Category */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                isFinance
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                  : isStudy
                  ? 'bg-sky-500/10 text-sky-400 border-sky-500/20'
                  : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
              }`}
            >
              {isFinance ? (
                <TrendingUp className="w-3 h-3" />
              ) : isStudy ? (
                <GraduationCap className="w-3 h-3" />
              ) : (
                <Briefcase className="w-3 h-3" />
              )}
              <span>{simulation.scenarioTitle}</span>
            </span>

            {!isPersistent && (
              <span
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-medium bg-amber-500/15 text-amber-400 border border-amber-500/30"
                title="This record is stored in temporary session memory only and will not persist across refresh"
              >
                Session Only
              </span>
            )}
          </div>

          <span className="text-[11px] text-muted-foreground flex items-center gap-1">
            <Clock className="w-3 h-3" />
            <span>Updated {updatedDateFormatted}</span>
          </span>
        </div>

        {/* Name and Description */}
        <h3 className="text-base font-bold text-foreground mb-1 leading-snug line-clamp-1">
          {simulation.name}
        </h3>

        {simulation.description ? (
          <p className="text-xs text-muted-foreground line-clamp-2 mb-4 leading-relaxed">
            {simulation.description}
          </p>
        ) : (
          <p className="text-xs text-muted-foreground/60 italic mb-4">
            No description provided.
          </p>
        )}

        {/* Primary Metric Snapshot */}
        {primaryMetric && (
          <div className="rounded-lg border border-border/70 bg-background/50 p-3 mb-4">
            <span className="text-[11px] text-muted-foreground uppercase tracking-wider block font-medium mb-0.5">
              {primaryMetric.label}
            </span>
            <span className="text-lg font-bold text-primary font-mono block">
              {primaryMetric.formattedValue}
            </span>
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="pt-3 border-t border-border/50 flex items-center justify-between gap-2">
        <Button
          size="sm"
          onClick={() => onOpen(simulation)}
          className="gap-1.5 text-xs flex-1"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          <span>Open Workspace</span>
        </Button>

        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onEdit(simulation)}
            className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
            title="Edit name and notes"
          >
            <Edit3 className="w-3.5 h-3.5" />
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => onDuplicate(simulation)}
            className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
            title="Duplicate simulation"
          >
            <Copy className="w-3.5 h-3.5" />
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => onDelete(simulation)}
            className="h-8 w-8 p-0 text-rose-400 hover:text-rose-300 hover:bg-rose-500/10"
            title="Delete simulation"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
};
