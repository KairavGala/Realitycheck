import React, { useState, useEffect } from 'react';
import { useModalFocusTrap } from '@/components/shared/useModalFocusTrap';
import { SupportedModelId, SimulationResult } from '@/types/simulation';
import { SimulationInsights } from '@/features/insights/types/insights';
import { SavedSimulation } from '../types/savedSimulation';
import { savedSimulationRepository } from '../services/savedSimulationRepository';
import { Button } from '@/components/ui/button';
import {
  BookmarkPlus,
  RefreshCw,
  X,
  CopyPlus,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
} from 'lucide-react';

interface SaveSimulationDialogProps {
  isOpen: boolean;
  onClose: () => void;
  scenarioId: SupportedModelId;
  scenarioTitle: string;
  inputs: Record<string, number>;
  result: SimulationResult;
  insights?: SimulationInsights | null;
  existingSaved?: SavedSimulation | null;
  onSaveSuccess: (saved: SavedSimulation) => void;
}

export const SaveSimulationDialog: React.FC<SaveSimulationDialogProps> = ({
  isOpen,
  onClose,
  scenarioId,
  scenarioTitle,
  inputs,
  result,
  insights,
  existingSaved,
  onSaveSuccess,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [saveMode, setSaveMode] = useState<'update' | 'new'>(existingSaved ? 'update' : 'new');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isPersistent = savedSimulationRepository.isPersistent();
  const dialogRef = useModalFocusTrap(isOpen, onClose);

  useEffect(() => {
    if (isOpen) {
      if (existingSaved) {
        setName(existingSaved.name);
        setDescription(existingSaved.description || '');
        setSaveMode('update');
      } else {
        const dateStr = new Date().toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        });
        setName(`${scenarioTitle} (${dateStr})`);
        setDescription('');
        setSaveMode('new');
      }
      setError(null);
    }
  }, [isOpen, existingSaved, scenarioTitle]);

  if (!isOpen) return null;

  const primaryMetric = result.metrics[0];

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please provide a name for this simulation.');
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      let saved: SavedSimulation;

      if (existingSaved && saveMode === 'update') {
        saved = await savedSimulationRepository.update(existingSaved.id, {
          name: name.trim(),
          description: description.trim() || undefined,
          inputs,
          result,
          insights: insights || undefined,
          assumptions: result.assumptions,
          limitations: result.limitations,
        });
      } else {
        saved = await savedSimulationRepository.create({
          name: name.trim(),
          description: description.trim() || undefined,
          scenarioId,
          scenarioTitle,
          inputs,
          result,
          insights: insights || undefined,
          assumptions: result.assumptions,
          limitations: result.limitations,
        });
      }

      onSaveSuccess(saved);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to save simulation to local storage.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Save Simulation Dialog"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-lg rounded-2xl border border-border bg-surface p-6 shadow-2xl">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-surface-elevated transition-colors"
          title="Close dialog"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Dialog Header */}
        <div className="flex items-center gap-3 mb-5">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary/10 text-primary border border-primary/20">
            <BookmarkPlus className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-foreground">
              {existingSaved && saveMode === 'update'
                ? isPersistent
                  ? 'Update Saved Simulation'
                  : 'Update Session Simulation'
                : isPersistent
                ? 'Save Simulation'
                : 'Save to Session Memory'}
            </h3>
            <p className="text-xs text-muted-foreground">
              {isPersistent
                ? 'Persist this scenario configuration and result snapshot to IndexedDB.'
                : 'Save scenario configuration to temporary session memory (IndexedDB unavailable).'}
            </p>
          </div>
        </div>

        {/* Temporary Storage Warning if IndexedDB Unavailable */}
        {!isPersistent && (
          <div className="mb-4 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <span className="font-semibold text-amber-300 block">Notice: Temporary Session Memory</span>
              <span className="text-amber-200/90 leading-relaxed block">
                IndexedDB is disabled or unavailable. This simulation will only be retained in memory for the current browser session and will be lost if the page is refreshed.
              </span>
            </div>
          </div>
        )}

        {/* Summary Chip */}
        <div className="mb-5 rounded-lg border border-border/80 bg-background/50 p-3.5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs font-semibold text-foreground block">
              {scenarioTitle}
            </span>
            <span className="text-[11px] text-muted-foreground">
              Model: <span className="font-mono">{scenarioId}</span>
            </span>
          </div>

          {primaryMetric && (
            <div className="text-right">
              <span className="text-xs font-bold text-primary block">
                {primaryMetric.formattedValue}
              </span>
              <span className="text-[11px] text-muted-foreground">
                {primaryMetric.label}
              </span>
            </div>
          )}
        </div>

        {/* Mode selector if loaded from existing record */}
        {existingSaved && (
          <div className="mb-4 grid grid-cols-2 gap-2 p-1 rounded-lg bg-background border border-border text-xs">
            <button
              type="button"
              onClick={() => setSaveMode('update')}
              className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md font-medium transition-colors ${
                saveMode === 'update'
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Update Existing</span>
            </button>

            <button
              type="button"
              onClick={() => setSaveMode('new')}
              className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md font-medium transition-colors ${
                saveMode === 'new'
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <CopyPlus className="w-3.5 h-3.5" />
              <span>Save as New</span>
            </button>
          </div>
        )}

        {/* Error message */}
        {error && (
          <div className="mb-4 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Save Form */}
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="save-sim-name" className="text-xs font-semibold text-foreground block mb-1.5">
              Simulation Name <span className="text-rose-400">*</span>
            </label>
            <input
              id="save-sim-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Aggressive Retirement SIP 2035"
              className="w-full px-3.5 py-2 rounded-lg border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              maxLength={100}
              required
              autoFocus
            />
          </div>

          <div>
            <label htmlFor="save-sim-desc" className="text-xs font-semibold text-foreground block mb-1.5">
              Description <span className="text-muted-foreground font-normal">(Optional)</span>
            </label>
            <textarea
              id="save-sim-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add key notes, assumptions, or personal context..."
              rows={3}
              className="w-full px-3.5 py-2 rounded-lg border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary resize-none"
              maxLength={500}
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border/50">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={isSaving}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              size="sm"
              disabled={isSaving || !name.trim()}
              className="gap-1.5"
            >
              {isSaving ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" />
              )}
              <span>
                {isSaving
                  ? 'Saving...'
                  : existingSaved && saveMode === 'update'
                  ? isPersistent
                    ? 'Update Simulation'
                    : 'Update Session Memory'
                  : isPersistent
                  ? 'Save Simulation'
                  : 'Save to Session Memory'}
              </span>
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
