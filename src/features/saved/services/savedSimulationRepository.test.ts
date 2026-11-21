import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { savedSimulationRepository } from './savedSimulationRepository';
import { setIndexedDBDisabledForTesting } from './database';

describe('SavedSimulationRepository (Module M10)', () => {
  beforeEach(async () => {
    setIndexedDBDisabledForTesting(false);
    await savedSimulationRepository.clear();
  });

  afterEach(async () => {
    setIndexedDBDisabledForTesting(false);
    await savedSimulationRepository.clear();
  });

  const sampleCompoundData = {
    name: 'Wealth Accumulation 2035',
    description: 'Planning 10 years of consistent mutual fund investments',
    scenarioId: 'compound-growth' as const,
    scenarioTitle: 'Compound Growth',
    inputs: {
      initialAmount: 25000,
      monthlyContribution: 5000,
      annualGrowthRate: 10,
      duration: 10,
    },
    result: {
      scenarioId: 'compound-growth',
      scenarioTitle: 'Compound Growth',
      metrics: [
        {
          id: 'finalValue',
          label: 'Final Projected Value',
          value: 1056000,
          formattedValue: '10,56,000',
        },
      ],
      series: [],
    },
  };

  it('1. creates and retrieves a saved simulation record', async () => {
    const created = await savedSimulationRepository.create(sampleCompoundData);

    expect(created.id).toMatch(/^sim_/);
    expect(created.name).toBe('Wealth Accumulation 2035');
    expect(created.inputs.monthlyContribution).toBe(5000);

    const fetched = await savedSimulationRepository.getById(created.id);
    expect(fetched).not.toBeNull();
    expect(fetched?.id).toBe(created.id);
    expect(fetched?.result.metrics[0].formattedValue).toBe('10,56,000');
  });

  it('2. updates simulation metadata and result snapshot', async () => {
    const created = await savedSimulationRepository.create(sampleCompoundData);

    const updated = await savedSimulationRepository.update(created.id, {
      name: 'Updated Retirement Plan',
      description: 'Extended to 15 years',
      inputs: {
        ...sampleCompoundData.inputs,
        duration: 15,
      },
    });

    expect(updated.name).toBe('Updated Retirement Plan');
    expect(updated.description).toBe('Extended to 15 years');
    expect(updated.inputs.duration).toBe(15);
    expect(new Date(updated.updatedAt).getTime()).toBeGreaterThanOrEqual(
      new Date(created.createdAt).getTime()
    );
  });

  it('3. duplicates a saved simulation with a new unique ID and default title', async () => {
    const created = await savedSimulationRepository.create(sampleCompoundData);
    const duplicated = await savedSimulationRepository.duplicate(created.id);

    expect(duplicated.id).not.toBe(created.id);
    expect(duplicated.name).toBe('Copy of Wealth Accumulation 2035');
    expect(duplicated.inputs).toEqual(created.inputs);

    const list = await savedSimulationRepository.list();
    expect(list.length).toBe(2);
  });

  it('4. deletes a saved simulation record', async () => {
    const created = await savedSimulationRepository.create(sampleCompoundData);
    expect(await savedSimulationRepository.getById(created.id)).not.toBeNull();

    await savedSimulationRepository.delete(created.id);
    expect(await savedSimulationRepository.getById(created.id)).toBeNull();

    const list = await savedSimulationRepository.list();
    expect(list.length).toBe(0);
  });

  it('5. exports all simulations and imports backup safely handling duplicate IDs', async () => {
    const original = await savedSimulationRepository.create(sampleCompoundData);
    const backup = await savedSimulationRepository.exportBackup();

    expect(backup.appName).toBe('RealityCheck');
    expect(backup.recordsCount).toBe(1);
    expect(backup.simulations[0].id).toBe(original.id);

    // Import the backup while original is still present (duplicate ID detection)
    const report = await savedSimulationRepository.importBackup(backup);

    expect(report.totalFound).toBe(1);
    expect(report.importedCount).toBe(1);
    expect(report.duplicateCount).toBe(1); // Detected existing ID and re-keyed it safely
    expect(report.invalidCount).toBe(0);

    const allRecords = await savedSimulationRepository.list();
    expect(allRecords.length).toBe(2);
    expect(allRecords.some((r) => r.id === original.id)).toBe(true);
    expect(allRecords.some((r) => r.name.includes('(Imported)'))).toBe(true);
  });

  it('6. rejects corrupted or invalid backup files during import', async () => {
    const corruptedPayload = {
      appName: 'RealityCheck',
      version: 1,
      exportedAt: new Date().toISOString(),
      recordsCount: 1,
      simulations: [
        {
          id: 'sim_invalid',
          name: '', // Empty name violates schema
          scenarioId: 'unknown-scenario',
          inputs: {},
        },
      ],
    };

    const report = await savedSimulationRepository.importBackup(corruptedPayload);
    expect(report.importedCount).toBe(0);
    expect(report.errors.length).toBeGreaterThan(0);
  });

  it('7. cleanly distinguishes and operates in temporary in-memory storage when IndexedDB is disabled', async () => {
    setIndexedDBDisabledForTesting(true);

    expect(savedSimulationRepository.isPersistent()).toBe(false);
    expect(savedSimulationRepository.getStorageType()).toBe('memory');

    const memRecord = await savedSimulationRepository.create({
      ...sampleCompoundData,
      name: 'Session Temporary Plan',
    });

    expect(memRecord.id).toMatch(/^sim_/);
    const list = await savedSimulationRepository.list();
    expect(list.length).toBe(1);
    expect(list[0].name).toBe('Session Temporary Plan');

    const fetched = await savedSimulationRepository.getById(memRecord.id);
    expect(fetched?.name).toBe('Session Temporary Plan');

    await savedSimulationRepository.delete(memRecord.id);
    expect(await savedSimulationRepository.getById(memRecord.id)).toBeNull();
  });

  it('8. rejects future incompatible backup schema versions', async () => {
    const futurePayload = {
      appName: 'RealityCheck',
      version: 99, // Future schema version
      exportedAt: new Date().toISOString(),
      recordsCount: 0,
      simulations: [],
    };

    const report = await savedSimulationRepository.importBackup(futurePayload);
    expect(report.importedCount).toBe(0);
    expect(report.errors[0].reason).toContain('schema version 99');
  });
});
