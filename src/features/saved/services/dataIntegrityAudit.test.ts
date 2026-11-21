import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { savedSimulationRepository } from './savedSimulationRepository';
import { setIndexedDBDisabledForTesting } from './database';
import { runSimulation } from '@/engine';
import { CURRENT_SCHEMA_VERSION, ExportPayload } from '../types/savedSimulation';

describe('M10 Data Integrity and Resilience Audit', () => {
  beforeEach(async () => {
    setIndexedDBDisabledForTesting(false);
    await savedSimulationRepository.clear();
  });

  afterEach(async () => {
    setIndexedDBDisabledForTesting(false);
    await savedSimulationRepository.clear();
  });

  const validCgRes = runSimulation('compound-growth', {
    initialAmount: 10000,
    monthlyContribution: 2000,
    annualGrowthRate: 8,
    duration: 10,
  });

  it('1. rejects backup payloads with future unknown schema versions (version > CURRENT_SCHEMA_VERSION)', async () => {
    const futurePayload = {
      appName: 'RealityCheck',
      version: CURRENT_SCHEMA_VERSION + 1,
      exportedAt: new Date().toISOString(),
      recordsCount: 1,
      simulations: [
        {
          id: 'sim_future_1',
          name: 'Future Simulation',
          scenarioId: 'compound-growth',
          scenarioTitle: 'Compound Growth',
          inputs: { initialAmount: 10000, monthlyContribution: 2000, annualGrowthRate: 8, duration: 10 },
          result: validCgRes.result as any,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          schemaVersion: CURRENT_SCHEMA_VERSION + 1,
        },
      ],
    };

    const report = await savedSimulationRepository.importBackup(futurePayload);
    expect(report.importedCount).toBe(0);
    expect(report.errors[0].reason).toContain(`supports schema version ${CURRENT_SCHEMA_VERSION}`);

    const existing = await savedSimulationRepository.list();
    expect(existing.length).toBe(0);
  });

  it('2. isolates corrupted records so valid peer records in the same backup file are still safely imported', async () => {
    const mixedPayload: ExportPayload = {
      appName: 'RealityCheck',
      version: CURRENT_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      recordsCount: 2,
      simulations: [
        // Valid record
        {
          id: 'sim_valid_record',
          name: 'Valid Compound Growth',
          scenarioId: 'compound-growth',
          scenarioTitle: 'Compound Growth',
          inputs: { initialAmount: 10000, monthlyContribution: 2000, annualGrowthRate: 8, duration: 10 },
          result: validCgRes.result as any,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          schemaVersion: CURRENT_SCHEMA_VERSION,
        },
        // Corrupted record (missing required formattedValue and metrics)
        {
          id: 'sim_corrupt_record',
          name: 'Corrupt Record',
          scenarioId: 'compound-growth',
          scenarioTitle: 'Compound Growth',
          inputs: { initialAmount: 10000, monthlyContribution: 2000, annualGrowthRate: 8, duration: 10 },
          result: {
            scenarioId: 'compound-growth',
            scenarioTitle: 'Compound Growth',
            metrics: [{ id: 'test' } as any],
            series: [],
          },
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          schemaVersion: CURRENT_SCHEMA_VERSION,
        },
      ],
    };

    const report = await savedSimulationRepository.importBackup(mixedPayload);
    expect(report.totalFound).toBe(2);
    expect(report.importedCount).toBe(1);
    expect(report.invalidCount).toBe(1);
    expect(report.errors.some((e) => e.name === 'Corrupt Record')).toBe(true);

    const stored = await savedSimulationRepository.list();
    expect(stored.length).toBe(1);
    expect(stored[0].id).toBe('sim_valid_record');
  });

  it('3. rejects records with unregistered or malicious model scenarioId', async () => {
    const badModelPayload = {
      appName: 'RealityCheck',
      version: CURRENT_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      recordsCount: 1,
      simulations: [
        {
          id: 'sim_bad_model',
          name: 'Arbitrary Injected Model',
          scenarioId: 'unregistered-exploit-model',
          scenarioTitle: 'Exploit Model',
          inputs: { val: 123 },
          result: validCgRes.result!,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          schemaVersion: CURRENT_SCHEMA_VERSION,
        },
      ],
    };

    const report = await savedSimulationRepository.importBackup(badModelPayload);
    expect(report.importedCount).toBe(0);
    expect(report.invalidCount).toBe(1);
    expect(report.errors[0].reason).toMatch(/Record validation failed|is not recognized/);
  });

  it('4. ensures duplicate IDs are non-destructively re-keyed on import preserving existing data and snapshot', async () => {
    // 1. Create original local record
    const local = await savedSimulationRepository.create({
      name: 'Original Local Plan',
      description: 'Local baseline',
      scenarioId: 'compound-growth',
      scenarioTitle: 'Compound Growth',
      inputs: { initialAmount: 50000, monthlyContribution: 5000, annualGrowthRate: 10, duration: 15 },
      result: validCgRes.result!,
    });

    // 2. Prepare import payload with same ID but different parameters
    const duplicatePayload: ExportPayload = {
      appName: 'RealityCheck',
      version: CURRENT_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      recordsCount: 1,
      simulations: [
        {
          id: local.id, // Conflicting ID
          name: 'Exported External Plan',
          description: 'Imported from another machine',
          scenarioId: 'compound-growth',
          scenarioTitle: 'Compound Growth',
          inputs: { initialAmount: 90000, monthlyContribution: 10000, annualGrowthRate: 12, duration: 20 },
          result: validCgRes.result as any,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          schemaVersion: CURRENT_SCHEMA_VERSION,
        },
      ],
    };

    const report = await savedSimulationRepository.importBackup(duplicatePayload);
    expect(report.importedCount).toBe(1);
    expect(report.duplicateCount).toBe(1);

    const allRecords = await savedSimulationRepository.list();
    expect(allRecords.length).toBe(2);

    // Verify original record is unchanged
    const originalRetrieved = await savedSimulationRepository.getById(local.id);
    expect(originalRetrieved?.name).toBe('Original Local Plan');
    expect(originalRetrieved?.inputs.initialAmount).toBe(50000);

    // Verify imported record was re-keyed to a new unique ID with "(Imported)"
    const importedRecord = allRecords.find((r) => r.id !== local.id);
    expect(importedRecord).toBeDefined();
    expect(importedRecord?.name).toBe('Exported External Plan (Imported)');
    expect(importedRecord?.inputs.initialAmount).toBe(90000);
  });

  it('5. validates storage mode transitions and communicates non-persistence when IndexedDB is blocked', async () => {
    // Simulate IndexedDB disabled / blocked
    setIndexedDBDisabledForTesting(true);
    expect(savedSimulationRepository.isPersistent()).toBe(false);
    expect(savedSimulationRepository.getStorageType()).toBe('memory');

    // Create record in memory
    const memRecord = await savedSimulationRepository.create({
      name: 'Transient Memory Sim',
      scenarioId: 'compound-growth',
      scenarioTitle: 'Compound Growth',
      inputs: { initialAmount: 1000, monthlyContribution: 100, annualGrowthRate: 8, duration: 5 },
      result: validCgRes.result!,
    });

    expect(memRecord.name).toBe('Transient Memory Sim');
    const memList = await savedSimulationRepository.list();
    expect(memList.length).toBe(1);

    // Reset testing override
    setIndexedDBDisabledForTesting(false);
  });
});
