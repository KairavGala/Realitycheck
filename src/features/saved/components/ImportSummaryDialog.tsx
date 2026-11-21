import React from 'react';
import { useModalFocusTrap } from '@/components/shared/useModalFocusTrap';
import { ImportSummaryReport } from '../types/savedSimulation';
import { Button } from '@/components/ui/button';
import { FileCheck, CheckCircle2, AlertTriangle, XCircle, X } from 'lucide-react';

interface ImportSummaryDialogProps {
  isOpen: boolean;
  onClose: () => void;
  report: ImportSummaryReport | null;
}

export const ImportSummaryDialog: React.FC<ImportSummaryDialogProps> = ({
  isOpen,
  onClose,
  report,
}) => {
  const dialogRef = useModalFocusTrap(isOpen, onClose);

  if (!isOpen || !report) return null;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Import Summary Dialog"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-lg rounded-2xl border border-border bg-surface p-6 shadow-2xl">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-surface-elevated transition-colors"
          title="Close dialog"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary/10 text-primary border border-primary/20">
            <FileCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-foreground">
              Simulation Import Complete
            </h3>
            <p className="text-xs text-muted-foreground">
              Processed {report.totalFound} simulation record{report.totalFound === 1 ? '' : 's'} from backup file.
            </p>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-3 gap-3 mb-5 text-center">
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3">
            <span className="text-xl font-bold text-emerald-400 block font-mono">
              {report.importedCount}
            </span>
            <span className="text-[11px] text-emerald-300 font-medium">
              Imported
            </span>
          </div>

          <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-3">
            <span className="text-xl font-bold text-amber-400 block font-mono">
              {report.duplicateCount}
            </span>
            <span className="text-[11px] text-amber-300 font-medium">
              Re-keyed
            </span>
          </div>

          <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-3">
            <span className="text-xl font-bold text-rose-400 block font-mono">
              {report.invalidCount}
            </span>
            <span className="text-[11px] text-rose-300 font-medium">
              Rejected
            </span>
          </div>
        </div>

        {/* Explanatory notes */}
        <div className="space-y-2 text-xs text-muted-foreground mb-5">
          {report.duplicateCount > 0 && (
            <div className="flex items-start gap-2 text-amber-300/90 rounded-lg bg-amber-500/5 p-2.5 border border-amber-500/15">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
              <span>
                {report.duplicateCount} record{report.duplicateCount === 1 ? ' was' : 's were'} detected with conflicting IDs. New unique IDs were assigned to prevent overwriting your existing library.
              </span>
            </div>
          )}

          {report.errors.length > 0 && (
            <div className="rounded-lg bg-rose-500/5 p-2.5 border border-rose-500/15 text-rose-300 space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-rose-400">
                <XCircle className="w-4 h-4" />
                <span>Rejected Records Notice:</span>
              </div>
              <ul className="list-disc pl-5 space-y-0.5 text-[11px]">
                {report.errors.map((err, idx) => (
                  <li key={idx}>
                    {err.name ? `"${err.name}": ` : ''}{err.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {report.importedCount > 0 && report.invalidCount === 0 && (
            <div className="flex items-center gap-2 text-emerald-300 rounded-lg bg-emerald-500/5 p-2.5 border border-emerald-500/15">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              <span>All records were validated and restored successfully.</span>
            </div>
          )}
        </div>

        <div className="flex justify-end">
          <Button size="sm" onClick={onClose} className="px-5">
            Done
          </Button>
        </div>
      </div>
    </div>
  );
};
