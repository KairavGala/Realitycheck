import React, { useState } from 'react';
import { useModalFocusTrap } from '@/components/shared/useModalFocusTrap';
import { SavedSimulation } from '../types/savedSimulation';
import { Button } from '@/components/ui/button';
import { Trash2, AlertTriangle, X, RefreshCw } from 'lucide-react';

interface DeleteSimulationDialogProps {
  isOpen: boolean;
  onClose: () => void;
  simulation: SavedSimulation | null;
  onConfirmDelete: (id: string) => Promise<void>;
}

export const DeleteSimulationDialog: React.FC<DeleteSimulationDialogProps> = ({
  isOpen,
  onClose,
  simulation,
  onConfirmDelete,
}) => {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dialogRef = useModalFocusTrap(isOpen, onClose);

  if (!isOpen || !simulation) return null;

  const handleDelete = async () => {
    setIsDeleting(true);
    setError(null);
    try {
      await onConfirmDelete(simulation.id);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to delete simulation.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Delete Simulation Dialog"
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

        <div className="flex items-start gap-3.5 mb-4">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/20 shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-foreground">
              Delete Saved Simulation?
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              This action cannot be undone. The simulation record will be removed permanently from your local IndexedDB storage.
            </p>
          </div>
        </div>

        <div className="rounded-lg border border-border/80 bg-background/50 p-3 mb-5 text-xs">
          <span className="font-semibold text-foreground block truncate">
            {simulation.name}
          </span>
          <span className="text-[11px] text-muted-foreground">
            {simulation.scenarioTitle} • Created {new Date(simulation.createdAt).toLocaleDateString()}
          </span>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-300">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={isDeleting}
          >
            Cancel
          </Button>

          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={handleDelete}
            disabled={isDeleting}
            className="gap-1.5"
          >
            {isDeleting ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Trash2 className="w-3.5 h-3.5" />
            )}
            <span>{isDeleting ? 'Deleting...' : 'Delete Simulation'}</span>
          </Button>
        </div>
      </div>
    </div>
  );
};
