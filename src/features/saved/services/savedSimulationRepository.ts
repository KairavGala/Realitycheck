import {
  SavedSimulation,
  SavedSimulationSchema,
  CreateSavedSimulationParams,
  UpdateSavedSimulationParams,
  ExportPayload,
  ExportPayloadSchema,
  ExportEnvelopeSchema,
  ImportSummaryReport,
  CURRENT_SCHEMA_VERSION,
} from '../types/savedSimulation';
import {
  getAllRecords,
  getRecordById,
  putRecord,
  deleteRecord,
  clearAllRecords,
  isIndexedDBAvailable,
  isPersistentStorage,
  getStorageMode,
} from './database';
import { getModel, registerBuiltinModels } from '@/engine';

/**
 * Generates a unique, collision-resistant identifier for saved simulations.
 */
export function generateSimulationId(): string {
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).substring(2, 9);
  return `sim_${timestamp}_${randomPart}`;
}

/**
 * Repository for managing saved simulation lifecycles with validation and integrity enforcement.
 */
export const savedSimulationRepository = {
  isAvailable(): boolean {
    return isIndexedDBAvailable();
  },

  isPersistent(): boolean {
    return isPersistentStorage();
  },

  getStorageType(): 'indexeddb' | 'memory' {
    return getStorageMode();
  },

  /**
   * Retrieves all saved simulations ordered by most recently updated.
   */
  async list(): Promise<SavedSimulation[]> {
    return getAllRecords();
  },

  /**
   * Retrieves a single saved simulation by ID.
   */
  async getById(id: string): Promise<SavedSimulation | null> {
    if (!id || typeof id !== 'string') return null;
    return getRecordById(id);
  },

  /**
   * Creates and persists a new simulation record.
   */
  async create(params: CreateSavedSimulationParams): Promise<SavedSimulation> {
    registerBuiltinModels();
    const model = getModel(params.scenarioId);
    if (!model) {
      throw new Error(`Model "${params.scenarioId}" is not registered in the simulation engine.`);
    }

    const trimmedName = params.name.trim();
    if (!trimmedName) {
      throw new Error('Simulation name cannot be empty.');
    }

    const now = new Date().toISOString();
    const record: SavedSimulation = {
      id: generateSimulationId(),
      name: trimmedName,
      description: params.description?.trim() || undefined,
      scenarioId: params.scenarioId,
      scenarioTitle: params.scenarioTitle || model.name,
      inputs: { ...params.inputs },
      result: params.result,
      assumptions: params.assumptions,
      limitations: params.limitations,
      insights: params.insights,
      createdAt: now,
      updatedAt: now,
      lastRunAt: params.result?.calculatedAt || now,
      schemaVersion: CURRENT_SCHEMA_VERSION,
    };

    const validation = SavedSimulationSchema.safeParse(record);
    if (!validation.success) {
      throw new Error(
        `Failed to validate saved simulation record: ${JSON.stringify(validation.error.format())}`
      );
    }

    return putRecord(validation.data);
  },

  /**
   * Updates an existing saved simulation's metadata or configuration.
   */
  async update(id: string, params: UpdateSavedSimulationParams): Promise<SavedSimulation> {
    const existing = await getRecordById(id);
    if (!existing) {
      throw new Error(`Saved simulation with ID "${id}" was not found.`);
    }

    const now = new Date().toISOString();
    const updatedRecord: SavedSimulation = {
      ...existing,
      name: params.name !== undefined ? params.name.trim() : existing.name,
      description:
        params.description !== undefined ? params.description.trim() || undefined : existing.description,
      inputs: params.inputs ? { ...params.inputs } : existing.inputs,
      result: params.result !== undefined ? params.result : existing.result,
      assumptions: params.assumptions !== undefined ? params.assumptions : existing.assumptions,
      limitations: params.limitations !== undefined ? params.limitations : existing.limitations,
      insights: params.insights !== undefined ? params.insights : existing.insights,
      updatedAt: now,
      lastRunAt: params.result ? now : existing.lastRunAt,
    };

    if (!updatedRecord.name) {
      throw new Error('Simulation name cannot be empty.');
    }

    const validation = SavedSimulationSchema.safeParse(updatedRecord);
    if (!validation.success) {
      throw new Error(
        `Failed to validate updated simulation record: ${JSON.stringify(validation.error.format())}`
      );
    }

    return putRecord(validation.data);
  },

  /**
   * Duplicates an existing saved simulation with a new ID and "Copy of ..." title.
   */
  async duplicate(id: string, customName?: string): Promise<SavedSimulation> {
    const original = await getRecordById(id);
    if (!original) {
      throw new Error(`Original simulation with ID "${id}" does not exist.`);
    }

    const now = new Date().toISOString();
    const duplicateRecord: SavedSimulation = {
      ...original,
      id: generateSimulationId(),
      name: customName?.trim() || `Copy of ${original.name}`,
      createdAt: now,
      updatedAt: now,
      lastRunAt: original.lastRunAt,
    };

    const validation = SavedSimulationSchema.safeParse(duplicateRecord);
    if (!validation.success) {
      throw new Error('Failed to validate duplicated simulation record.');
    }

    return putRecord(validation.data);
  },

  /**
   * Deletes a saved simulation by ID.
   */
  async delete(id: string): Promise<void> {
    if (!id) return;
    return deleteRecord(id);
  },

  /**
   * Clears all saved simulations.
   */
  async clear(): Promise<void> {
    return clearAllRecords();
  },

  /**
   * Exports all saved simulations in validated JSON backup format.
   */
  async exportBackup(): Promise<ExportPayload> {
    const records = await getAllRecords();
    const payload: ExportPayload = {
      appName: 'RealityCheck',
      version: CURRENT_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      recordsCount: records.length,
      simulations: records,
    };

    return ExportPayloadSchema.parse(payload);
  },

  /**
   * Imports simulations from an untrusted JSON backup file safely.
   * Enforces schema verification, model validation, and conflict resolution.
   */
  async importBackup(data: unknown): Promise<ImportSummaryReport> {
    registerBuiltinModels();

    const report: ImportSummaryReport = {
      totalFound: 0,
      importedCount: 0,
      duplicateCount: 0,
      invalidCount: 0,
      errors: [],
      importedRecords: [],
    };

    // 1. Validate envelope structure
    const envelopeValidation = ExportEnvelopeSchema.safeParse(data);
    if (!envelopeValidation.success) {
      report.errors.push({
        reason: 'Invalid backup file format or unrecognized application envelope.',
      });
      return report;
    }

    const payload = envelopeValidation.data;

    // Check for incompatible future schema versions
    if (payload.version > CURRENT_SCHEMA_VERSION) {
      report.errors.push({
        reason: `Backup file was created with schema version ${payload.version}, but this RealityCheck installation only supports schema version ${CURRENT_SCHEMA_VERSION}. Please update the application.`,
      });
      return report;
    }

    report.totalFound = payload.simulations.length;

    // 2. Process each simulation record safely and independently
    for (const rawItem of payload.simulations) {
      // Validate item against SavedSimulationSchema
      const itemValidation = SavedSimulationSchema.safeParse(rawItem);
      if (!itemValidation.success) {
        report.invalidCount++;
        const recordName =
          rawItem && typeof rawItem === 'object' && 'name' in rawItem && typeof rawItem.name === 'string'
            ? rawItem.name
            : 'Unnamed Record';
        const recordId =
          rawItem && typeof rawItem === 'object' && 'id' in rawItem && typeof rawItem.id === 'string'
            ? rawItem.id
            : undefined;

        report.errors.push({
          id: recordId,
          name: recordName,
          reason: `Record validation failed: ${itemValidation.error.issues.map((i) => i.message).join('; ')}`,
        });
        continue;
      }

      const record = itemValidation.data;

      try {
        // Validate scenario model exists in model registry
        const model = getModel(record.scenarioId);
        if (!model) {
          report.invalidCount++;
          report.errors.push({
            id: record.id,
            name: record.name,
            reason: `Model "${record.scenarioId}" is not recognized by this RealityCheck version.`,
          });
          continue;
        }

        // Check if ID already exists locally
        const existing = await getRecordById(record.id);
        let finalRecord: SavedSimulation = { ...record };

        if (existing) {
          report.duplicateCount++;
          // Generate new unique ID to avoid overwriting existing user data
          finalRecord = {
            ...record,
            id: generateSimulationId(),
            name: `${record.name} (Imported)`,
            updatedAt: new Date().toISOString(),
          };
        }

        await putRecord(finalRecord);
        report.importedCount++;
        report.importedRecords.push(finalRecord);
      } catch (err: any) {
        report.invalidCount++;
        report.errors.push({
          id: record.id,
          name: record.name,
          reason: err?.message || 'Failed to persist record.',
        });
      }
    }

    return report;
  },
};
