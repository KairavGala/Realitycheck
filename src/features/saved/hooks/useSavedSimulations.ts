import { useState, useEffect, useCallback } from 'react';
import {
  SavedSimulation,
  CreateSavedSimulationParams,
  UpdateSavedSimulationParams,
  ImportSummaryReport,
} from '../types/savedSimulation';
import { savedSimulationRepository } from '../services/savedSimulationRepository';
import { downloadBackupFile, importBackupFile } from '../utils/exportImport';

export interface UseSavedSimulationsReturn {
  simulations: SavedSimulation[];
  isLoading: boolean;
  error: string | null;
  isStorageAvailable: boolean;
  isPersistent: boolean;
  storageType: 'indexeddb' | 'memory';
  refresh: () => Promise<void>;
  saveSimulation: (params: CreateSavedSimulationParams) => Promise<SavedSimulation>;
  updateSimulation: (id: string, params: UpdateSavedSimulationParams) => Promise<SavedSimulation>;
  duplicateSimulation: (id: string, customName?: string) => Promise<SavedSimulation>;
  deleteSimulation: (id: string) => Promise<void>;
  exportAll: () => Promise<void>;
  importFile: (file: File) => Promise<ImportSummaryReport>;
}

export function useSavedSimulations(): UseSavedSimulationsReturn {
  const [simulations, setSimulations] = useState<SavedSimulation[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const isStorageAvailable = savedSimulationRepository.isAvailable();
  const isPersistent = savedSimulationRepository.isPersistent();
  const storageType = savedSimulationRepository.getStorageType();

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const records = await savedSimulationRepository.list();
      setSimulations(records);
    } catch (err: any) {
      setError(err?.message || 'Failed to load saved simulations.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const saveSimulation = useCallback(
    async (params: CreateSavedSimulationParams): Promise<SavedSimulation> => {
      setError(null);
      const created = await savedSimulationRepository.create(params);
      await refresh();
      return created;
    },
    [refresh]
  );

  const updateSimulation = useCallback(
    async (id: string, params: UpdateSavedSimulationParams): Promise<SavedSimulation> => {
      setError(null);
      const updated = await savedSimulationRepository.update(id, params);
      await refresh();
      return updated;
    },
    [refresh]
  );

  const duplicateSimulation = useCallback(
    async (id: string, customName?: string): Promise<SavedSimulation> => {
      setError(null);
      const duplicated = await savedSimulationRepository.duplicate(id, customName);
      await refresh();
      return duplicated;
    },
    [refresh]
  );

  const deleteSimulation = useCallback(
    async (id: string): Promise<void> => {
      setError(null);
      await savedSimulationRepository.delete(id);
      await refresh();
    },
    [refresh]
  );

  const exportAll = useCallback(async (): Promise<void> => {
    setError(null);
    const backup = await savedSimulationRepository.exportBackup();
    downloadBackupFile(backup);
  }, []);

  const importFile = useCallback(
    async (file: File): Promise<ImportSummaryReport> => {
      setError(null);
      const report = await importBackupFile(file);
      await refresh();
      return report;
    },
    [refresh]
  );

  return {
    simulations,
    isLoading,
    error,
    isStorageAvailable,
    isPersistent,
    storageType,
    refresh,
    saveSimulation,
    updateSimulation,
    duplicateSimulation,
    deleteSimulation,
    exportAll,
    importFile,
  };
}
