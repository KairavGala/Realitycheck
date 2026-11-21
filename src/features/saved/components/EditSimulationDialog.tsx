import React, { useState, useEffect } from 'react';
import { useModalFocusTrap } from '@/components/shared/useModalFocusTrap';
import { SavedSimulation } from '../types/savedSimulation';
import { Button } from '@/components/ui/button';
import { Edit3, X, Check, RefreshCw } from 'lucide-react';

interface EditSimulationDialogProps {
  isOpen: boolean;
  onClose: () => void;
  simulation: SavedSimulation | null;
  onConfirmEdit: (id: string, updates: { name: string; description?: string }) => Promise<void>;
}

export const EditSimulationDialog: React.FC<EditSimulationDialogProps> = ({
  isOpen,
  onClose,
  simulation,
  onConfirmEdit,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dialogRef = useModalFocusTrap(isOpen, onClose);

  useEffect(() => {
    if (simulation) {
      setName(simulation.name);
      setDescription(simulation.description || '');
      setError(null);
    }
  }, [simulation, isOpen]);

  if (!isOpen || !simulation) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Simulation name cannot be empty.');
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      await onConfirmEdit(simulation.id, {
        name: name.trim(),
        description: description.trim() || undefined,
      });
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to update simulation metadata.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Edit Simulation Dialog"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-2xl">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-surface-elevated transition-colors"
          title="Close dialog"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary/10 text-primary border border-primary/20">
            <Edit3 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-foreground">
              Edit Simulation Details
            </h3>
            <p className="text-xs text-muted-foreground">
              Update name and personal notes without changing underlying simulation parameters.
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="edit-sim-name" className="text-xs font-semibold text-foreground block mb-1.5">
              Simulation Name <span className="text-rose-400">*</span>
            </label>
            <input
              id="edit-sim-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              maxLength={100}
              required
              autoFocus
            />
          </div>

          <div>
            <label htmlFor="edit-sim-desc" className="text-xs font-semibold text-foreground block mb-1.5">
              Description <span className="text-muted-foreground font-normal">(Optional)</span>
            </label>
            <textarea
              id="edit-sim-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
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
                <Check className="w-3.5 h-3.5" />
              )}
              <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
