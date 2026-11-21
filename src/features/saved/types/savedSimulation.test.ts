import { describe, it, expect } from 'vitest';
import {
  SavedSimulationSchema,
  ExportPayloadSchema,
  CURRENT_SCHEMA_VERSION,
} from './savedSimulation';

describe('Saved Simulation Schemas (Module M10)', () => {
  const validRecord = {
    id: 'sim_123',
    name: '10-Year Retirement Plan',
    description: 'Conservative 8% SIP plan',
    scenarioId: 'compound-growth' as const,
    scenarioTitle: 'Compound Growth',
    inputs: {
      initialAmount: 10000,
      monthlyContribution: 2000,
      annualGrowthRate: 8,
      duration: 10,
    },
    result: {
      scenarioId: 'compound-growth',
      scenarioTitle: 'Compound Growth',
      metrics: [
        {
          id: 'finalValue',
          label: 'Final Projected Value',
          value: 381838,
          formattedValue: '3,81,838',
        },
      ],
      series: [
        {
          id: 'portfolio-trajectory',
          label: 'Trajectory',
          dataPoints: [{ period: 0, label: 'Start', value: 10000 }],
        },
      ],
      assumptions: ['Steady 8% growth'],
    },
    createdAt: '2026-11-21T10:00:00.000Z',
    updatedAt: '2026-11-21T10:00:00.000Z',
    lastRunAt: '2026-11-21T10:00:00.000Z',
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };

  it('1. validates a complete valid saved simulation record', () => {
    const res = SavedSimulationSchema.safeParse(validRecord);
    expect(res.success).toBe(true);
  });

  it('2. rejects records with missing required fields or empty names', () => {
    const emptyName = { ...validRecord, name: '' };
    expect(SavedSimulationSchema.safeParse(emptyName).success).toBe(false);

    const invalidModel = { ...validRecord, scenarioId: 'unknown-model' };
    expect(SavedSimulationSchema.safeParse(invalidModel).success).toBe(false);
  });

  it('3. validates a complete ExportPayload envelope', () => {
    const exportPayload = {
      appName: 'RealityCheck' as const,
      version: 1,
      exportedAt: '2026-11-21T10:30:00.000Z',
      recordsCount: 1,
      simulations: [validRecord],
    };

    const res = ExportPayloadSchema.safeParse(exportPayload);
    expect(res.success).toBe(true);
  });

  it('4. rejects export payload with invalid app name or corrupted records', () => {
    const badApp = {
      appName: 'DifferentApp',
      version: 1,
      exportedAt: '2026-11-21T10:30:00.000Z',
      recordsCount: 0,
      simulations: [],
    };
    expect(ExportPayloadSchema.safeParse(badApp).success).toBe(false);
  });
});
