import { ExportPayload, ImportSummaryReport } from '../types/savedSimulation';
import { savedSimulationRepository } from '../services/savedSimulationRepository';

/**
 * Initiates a browser download for the exported simulation backup file.
 */
export function downloadBackupFile(payload: ExportPayload, customFilename?: string): void {
  const jsonString = JSON.stringify(payload, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const dateStr = new Date().toISOString().split('T')[0];
  const filename = customFilename || `realitycheck-backup-${dateStr}.json`;

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Safely reads the text content of a File object across environments.
 */
async function readFileText(file: File): Promise<string> {
  if (typeof file.text === 'function') {
    return file.text();
  }
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error || new Error('Failed to read file'));
    reader.readAsText(file);
  });
}

/**
 * Reads a user-selected File object and imports its simulation records safely.
 */
export async function importBackupFile(file: File): Promise<ImportSummaryReport> {
  let text: string;
  try {
    text = await readFileText(file);
  } catch (err: any) {
    return {
      totalFound: 0,
      importedCount: 0,
      duplicateCount: 0,
      invalidCount: 1,
      errors: [{ reason: err?.message || 'Could not read the selected file.' }],
      importedRecords: [],
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return {
      totalFound: 0,
      importedCount: 0,
      duplicateCount: 0,
      invalidCount: 1,
      errors: [{ reason: 'Selected file is not valid JSON.' }],
      importedRecords: [],
    };
  }

  return savedSimulationRepository.importBackup(parsed);
}
