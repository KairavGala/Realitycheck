import { describe, it, expect, vi, beforeEach } from 'vitest';
import { downloadBackupFile, importBackupFile } from './exportImport';
import { ExportPayload } from '../types/savedSimulation';
import { savedSimulationRepository } from '../services/savedSimulationRepository';
import { runSimulation } from '@/engine';

function createSamplePayload(): ExportPayload {
  const simExec = runSimulation('compound-growth', {
    initialAmount: 50000,
    monthlyContribution: 5000,
    annualGrowthRate: 10,
    duration: 15,
  });

  return {
    appName: 'RealityCheck',
    version: 1,
    exportedAt: '2026-11-20T12:00:00.000Z',
    recordsCount: 1,
    simulations: [
      {
        id: 'sim_test_export_1',
        name: 'Retirement Growth Strategy',
        description: 'Long-term equity compounding plan',
        scenarioId: 'compound-growth',
        scenarioTitle: 'Compound Growth',
        inputs: {
          initialAmount: 50000,
          monthlyContribution: 5000,
          annualGrowthRate: 10,
          duration: 15,
        },
        result: simExec.result as any,
        createdAt: '2026-11-20T10:00:00.000Z',
        updatedAt: '2026-11-20T10:00:00.000Z',
        schemaVersion: 1,
      },
    ],
  };
}

describe('Export and Import Utilities (Module M10)', () => {
  beforeEach(async () => {
    await savedSimulationRepository.clear();
    vi.restoreAllMocks();
  });

  it('1. downloadBackupFile constructs a JSON blob and triggers a link click', () => {
    const payload = createSamplePayload();
    const createObjectURLMock = vi.fn().mockReturnValue('blob:realitycheck-backup-url');
    const revokeObjectURLMock = vi.fn();
    globalThis.URL.createObjectURL = createObjectURLMock;
    globalThis.URL.revokeObjectURL = revokeObjectURLMock;

    const clickMock = vi.fn();
    const createElementSpy = vi.spyOn(document, 'createElement').mockReturnValue({
      set href(_val: string) {},
      set download(_val: string) {},
      click: clickMock,
    } as unknown as HTMLAnchorElement);

    const appendChildSpy = vi.spyOn(document.body, 'appendChild').mockImplementation(() => null as unknown as Node);
    const removeChildSpy = vi.spyOn(document.body, 'removeChild').mockImplementation(() => null as unknown as Node);

    downloadBackupFile(payload, 'custom-backup.json');

    expect(createObjectURLMock).toHaveBeenCalledTimes(1);
    expect(createElementSpy).toHaveBeenCalledWith('a');
    expect(appendChildSpy).toHaveBeenCalledTimes(1);
    expect(clickMock).toHaveBeenCalledTimes(1);
    expect(removeChildSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectURLMock).toHaveBeenCalledWith('blob:realitycheck-backup-url');
  });

  it('2. importBackupFile returns error summary if file is invalid JSON', async () => {
    const badFile = new File(['not valid json {{{'], 'bad.json', { type: 'application/json' });
    if (typeof badFile.text !== 'function') {
      badFile.text = async () => 'not valid json {{{';
    }
    const report = await importBackupFile(badFile);

    expect(report.importedCount).toBe(0);
    expect(report.invalidCount).toBe(1);
    expect(report.errors[0].reason).toContain('Selected file is not valid JSON');
  });

  it('3. importBackupFile successfully reads valid file and imports simulation records', async () => {
    const payload = createSamplePayload();
    const validJson = JSON.stringify(payload);
    const file = new File([validJson], 'valid-backup.json', { type: 'application/json' });
    if (typeof file.text !== 'function') {
      file.text = async () => validJson;
    }

    const report = await importBackupFile(file);

    expect(report.importedCount).toBe(1);
    expect(report.duplicateCount).toBe(0);
    expect(report.invalidCount).toBe(0);
    expect(report.importedRecords[0].name).toBe('Retirement Growth Strategy');

    const inRepo = await savedSimulationRepository.getById('sim_test_export_1');
    expect(inRepo).not.toBeNull();
    expect(inRepo?.scenarioId).toBe('compound-growth');
  });

  it('4. importBackupFile re-imports same file, safely re-keys duplicate IDs with (Imported), and preserves original', async () => {
    const payload = createSamplePayload();
    const validJson = JSON.stringify(payload);
    const file = new File([validJson], 'valid-backup.json', { type: 'application/json' });
    if (typeof file.text !== 'function') {
      file.text = async () => validJson;
    }

    // First import
    await importBackupFile(file);

    // Second import of the exact same backup file
    const secondReport = await importBackupFile(file);

    expect(secondReport.importedCount).toBe(1);
    expect(secondReport.duplicateCount).toBe(1);
    expect(secondReport.invalidCount).toBe(0);

    const allRecords = await savedSimulationRepository.list();
    expect(allRecords.length).toBe(2);

    const originalRecord = await savedSimulationRepository.getById('sim_test_export_1');
    expect(originalRecord).not.toBeNull();
    expect(originalRecord?.name).toBe('Retirement Growth Strategy');

    const rekeyedRecord = allRecords.find((r) => r.id !== 'sim_test_export_1');
    expect(rekeyedRecord).toBeDefined();
    expect(rekeyedRecord?.name).toBe('Retirement Growth Strategy (Imported)');
  });
});
