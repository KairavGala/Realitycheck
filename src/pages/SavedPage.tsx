import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageContainer } from '@/components/layout/PageContainer';
import { PageHeader } from '@/components/layout/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import {
  useSavedSimulations,
  SavedSimulation,
  SavedSimulationCard,
  SavedSimulationFilters,
  SavedSimulationOverview,
  EditSimulationDialog,
  DeleteSimulationDialog,
  ImportSummaryDialog,
  ImportSummaryReport,
} from '@/features/saved';
import { BookmarkCheck, PlusCircle, FolderSearch, Loader2, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';

export const SavedPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    simulations,
    isLoading,
    isStorageAvailable,
    isPersistent,
    deleteSimulation,
    duplicateSimulation,
    updateSimulation,
    exportAll,
    importFile,
  } = useSavedSimulations();

  // Search, filter, and sort state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedModel, setSelectedModel] = useState('all');
  const [sortBy, setSortBy] = useState('updated');

  // Modal dialog states
  const [editingSimulation, setEditingSimulation] = useState<SavedSimulation | null>(null);
  const [deletingSimulation, setDeletingSimulation] = useState<SavedSimulation | null>(null);
  const [importReport, setImportReport] = useState<ImportSummaryReport | null>(null);

  // Model breakdown counts
  const counts = useMemo(() => {
    return {
      all: simulations.length,
      'compound-growth': simulations.filter((s) => s.scenarioId === 'compound-growth').length,
      'study-productivity': simulations.filter((s) => s.scenarioId === 'study-productivity').length,
      'business-pricing': simulations.filter((s) => s.scenarioId === 'business-pricing').length,
    };
  }, [simulations]);

  // Filter and sort simulations
  const filteredSimulations = useMemo(() => {
    return simulations
      .filter((sim) => {
        // Model filter
        if (selectedModel !== 'all' && sim.scenarioId !== selectedModel) {
          return false;
        }

        // Search query filter
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const nameMatch = sim.name.toLowerCase().includes(q);
          const descMatch = sim.description ? sim.description.toLowerCase().includes(q) : false;
          const modelMatch = sim.scenarioTitle.toLowerCase().includes(q);
          return nameMatch || descMatch || modelMatch;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'newest') {
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        }
        if (sortBy === 'oldest') {
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        }
        if (sortBy === 'name') {
          return a.name.localeCompare(b.name);
        }
        // Default: 'updated'
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
  }, [simulations, selectedModel, searchQuery, sortBy]);

  // Card action handlers
  const handleOpen = (simulation: SavedSimulation) => {
    navigate(`/simulate/${simulation.scenarioId}?savedId=${simulation.id}`);
  };

  const handleEdit = (simulation: SavedSimulation) => {
    setEditingSimulation(simulation);
  };

  const handleDuplicate = async (simulation: SavedSimulation) => {
    await duplicateSimulation(simulation.id);
  };

  const handleDelete = (simulation: SavedSimulation) => {
    setDeletingSimulation(simulation);
  };

  const handleConfirmEdit = async (id: string, updates: { name: string; description?: string }) => {
    await updateSimulation(id, updates);
  };

  const handleConfirmDelete = async (id: string) => {
    await deleteSimulation(id);
  };

  const handleImportFile = async (file: File) => {
    const report = await importFile(file);
    setImportReport(report);
  };

  return (
    <PageContainer>
      <PageHeader
        title="Saved Simulations"
        description="Access, organize, export, and review your previously calculated simulation snapshots and custom scenarios."
        badge={
          <span className="inline-flex items-center rounded-full border border-border bg-surface-elevated px-2.5 py-0.5 text-xs font-mono font-medium text-muted-foreground">
            {simulations.length} {simulations.length === 1 ? 'Record' : 'Records'}
          </span>
        }
      />

      {/* Persistent Storage Warning if IndexedDB Unavailable */}
      {!isPersistent && (
        <div className="mb-6 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 sm:p-5 text-xs text-amber-200 flex items-start gap-3.5 shadow-sm">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="font-semibold text-amber-300 text-sm font-sans">
              Persistent Storage Unavailable — Temporary Session Storage Active
            </h4>
            <p className="text-amber-200/90 leading-relaxed">
              Your browser has disabled or restricted IndexedDB (e.g. private browsing restrictions or blocked storage permissions). Simulations saved during this session will remain available in memory, but <strong>will be permanently lost when this tab or browser is closed or refreshed</strong>.
            </p>
            <p className="text-amber-200/80">
              To keep your work across sessions, click <strong className="text-amber-100 font-semibold">"Export All"</strong> to download a local JSON backup file to your computer.
            </p>
          </div>
        </div>
      )}

      {/* Top Overview & Actions Bar */}
      <SavedSimulationOverview
        totalCount={simulations.length}
        onExport={exportAll}
        onImportFile={handleImportFile}
        isStorageAvailable={isStorageAvailable}
        isPersistent={isPersistent}
      />

      {/* Loading indicator */}
      {isLoading ? (
        <div className="rounded-2xl border border-border bg-surface p-12 text-center">
          <Loader2 className="w-8 h-8 text-primary animate-spin mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">Loading saved simulations from IndexedDB...</p>
        </div>
      ) : simulations.length === 0 ? (
        /* Empty Library State */
        <EmptyState
          icon={BookmarkCheck}
          title="No Saved Simulations Yet"
          description="Simulations you save from the workspace will be stored locally in IndexedDB, completely private and available offline."
          badge="Local Library"
          action={{
            label: "Explore Scenarios",
            to: "/explore",
            icon: PlusCircle,
            variant: "default",
          }}
        />
      ) : (
        /* Populated Library State */
        <>
          <SavedSimulationFilters
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            selectedModel={selectedModel}
            onModelChange={setSelectedModel}
            sortBy={sortBy}
            onSortChange={setSortBy}
            counts={counts}
          />

          {filteredSimulations.length === 0 ? (
            /* Search with 0 matches */
            <div className="rounded-2xl border border-dashed border-border/80 bg-surface/50 p-10 text-center">
              <FolderSearch className="w-10 h-10 text-muted-foreground/60 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-foreground mb-1">
                No matching simulations found
              </h3>
              <p className="text-xs text-muted-foreground mb-4">
                No saved simulations match your current search query or model filter.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedModel('all');
                }}
              >
                Reset Filters
              </Button>
            </div>
          ) : (
            /* Grid of Simulation Cards */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredSimulations.map((sim) => (
                <SavedSimulationCard
                  key={sim.id}
                  simulation={sim}
                  onOpen={handleOpen}
                  onEdit={handleEdit}
                  onDuplicate={handleDuplicate}
                  onDelete={handleDelete}
                  isPersistent={isPersistent}
                />
              ))}
            </div>
          )}
        </>
      )}

      {/* Modals & Dialogs */}
      <EditSimulationDialog
        isOpen={Boolean(editingSimulation)}
        onClose={() => setEditingSimulation(null)}
        simulation={editingSimulation}
        onConfirmEdit={handleConfirmEdit}
      />

      <DeleteSimulationDialog
        isOpen={Boolean(deletingSimulation)}
        onClose={() => setDeletingSimulation(null)}
        simulation={deletingSimulation}
        onConfirmDelete={handleConfirmDelete}
      />

      <ImportSummaryDialog
        isOpen={Boolean(importReport)}
        onClose={() => setImportReport(null)}
        report={importReport}
      />
    </PageContainer>
  );
};
