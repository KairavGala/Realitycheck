import React, { useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Download, Upload, Database, AlertTriangle } from 'lucide-react';

interface SavedSimulationOverviewProps {
  totalCount: number;
  onExport: () => void;
  onImportFile: (file: File) => void;
  isStorageAvailable: boolean;
  isPersistent?: boolean;
}

export const SavedSimulationOverview: React.FC<SavedSimulationOverviewProps> = ({
  totalCount,
  onExport,
  onImportFile,
  isStorageAvailable,
  isPersistent = isStorageAvailable,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportFile(file);
      e.target.value = ''; // Reset for re-selection
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6 mb-6 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-xl sm:text-2xl font-bold text-foreground font-mono">
              {totalCount}
            </span>
            <span className="text-sm font-semibold text-foreground">
              Saved Simulation{totalCount === 1 ? '' : 's'}
            </span>
            {isPersistent ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 ml-2">
                <Database className="w-3 h-3" />
                IndexedDB Local Storage
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20 ml-2">
                <AlertTriangle className="w-3 h-3" />
                Temporary Session Memory
              </span>
            )}
          </div>

          <p className="text-xs text-muted-foreground">
            {isPersistent
              ? 'Stored securely in your browser\'s IndexedDB. All computations, inputs, and snapshots remain 100% private and offline across sessions.'
              : 'IndexedDB is blocked or unavailable in this environment. Simulations persist in temporary memory only for the current session and will be lost on page refresh or browser restart.'}
          </p>
        </div>

        {/* Action Buttons: Export & Import */}
        <div className="flex items-center gap-2.5 shrink-0">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept=".json,application/json"
            aria-label="Upload simulation backup JSON file"
            className="hidden"
          />

          <Button
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            className="text-xs h-9 gap-1.5"
            title="Import simulations from a backup JSON file"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import Backup</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={onExport}
            disabled={totalCount === 0}
            className="text-xs h-9 gap-1.5"
            title="Export all saved simulations to a JSON file"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export All</span>
          </Button>
        </div>
      </div>
    </div>
  );
};
