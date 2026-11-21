import { describe, it, expect, beforeEach } from 'vitest';
import {
  studyProductivityModel,
  STUDY_PRODUCTIVITY_SCENARIO_ID,
  calculateStudyProductivity,
} from './studyProductivity';
import {
  clearRegistry,
  registerModel,
  runSimulation,
} from '../index';

describe('Study & Productivity Simulation Model (M6)', () => {
  beforeEach(() => {
    clearRegistry();
    registerModel(studyProductivityModel);
  });

  // 1. Default input calculation
  it('1. calculates correct metrics with default inputs (4 hrs/day, 6 days/wk, 80% consistency, 12 wks)', () => {
    const rawOutput = studyProductivityModel.execute({});

    const getMetric = (id: string) => rawOutput.metrics.find((m) => m.id === id);

    // Independent reference math:
    // plannedWeekly = 4 * 6 = 24
    // expectedWeekly = 24 * 0.8 = 19.2
    // totalPlanned = 24 * 12 = 288
    // expectedCompleted = 19.2 * 12 = 230.4
    // missed = 288 - 230.4 = 57.6
    // plannedDays = 6 * 12 = 72
    // completedDays = 6 * 0.8 * 12 = 57.6

    expect(getMetric('expectedCompletedHours')?.value).toBe(230.4);
    expect(getMetric('totalPlannedHours')?.value).toBe(288);
    expect(getMetric('missedHours')?.value).toBe(57.6);
    expect(getMetric('expectedWeeklyHours')?.value).toBe(19.2);
    expect(getMetric('plannedWeeklyHours')?.value).toBe(24);
    expect(getMetric('plannedStudyDays')?.value).toBe(72);
    expect(getMetric('expectedCompletedStudyDays')?.value).toBe(57.6);
    expect(getMetric('consistencyRate')?.value).toBe(80);
    expect(getMetric('durationWeeks')?.value).toBe(12);
  });

  // 2. Zero consistency
  it('2. handles 0% consistency correctly (0 completed hours, all hours missed)', () => {
    const res = calculateStudyProductivity(5, 5, 0, 10);
    expect(res.plannedWeeklyHours).toBe(25);
    expect(res.expectedWeeklyHours).toBe(0);
    expect(res.totalPlannedHours).toBe(250);
    expect(res.expectedCompletedHours).toBe(0);
    expect(res.missedHours).toBe(250);
    expect(res.expectedCompletedStudyDays).toBe(0);

    const modelOut = studyProductivityModel.execute({
      dailyStudyHours: 5,
      studyDaysPerWeek: 5,
      consistencyRate: 0,
      durationWeeks: 10,
    });
    const completed = modelOut.metrics.find((m) => m.id === 'expectedCompletedHours');
    expect(completed?.value).toBe(0);
  });

  // 3. Full consistency
  it('3. handles 100% consistency correctly (all planned hours completed, 0 missed)', () => {
    const res = calculateStudyProductivity(3, 5, 100, 8);
    expect(res.plannedWeeklyHours).toBe(15);
    expect(res.expectedWeeklyHours).toBe(15);
    expect(res.totalPlannedHours).toBe(120);
    expect(res.expectedCompletedHours).toBe(120);
    expect(res.missedHours).toBe(0);
    expect(res.plannedStudyDays).toBe(40);
    expect(res.expectedCompletedStudyDays).toBe(40);
  });

  // 4. One study day per week
  it('4. calculates accurately for 1 study day per week', () => {
    const res = calculateStudyProductivity(6, 1, 90, 4);
    expect(res.plannedWeeklyHours).toBe(6);
    expect(res.expectedWeeklyHours).toBe(5.4);
    expect(res.totalPlannedHours).toBe(24);
    expect(res.expectedCompletedHours).toBe(21.6);
    expect(res.plannedStudyDays).toBe(4);
    expect(res.expectedCompletedStudyDays).toBe(3.6);
  });

  // 5. Seven study days per week
  it('5. calculates accurately for 7 study days per week', () => {
    const res = calculateStudyProductivity(2, 7, 75, 2);
    expect(res.plannedWeeklyHours).toBe(14);
    expect(res.expectedWeeklyHours).toBe(10.5);
    expect(res.totalPlannedHours).toBe(28);
    expect(res.expectedCompletedHours).toBe(21);
    expect(res.plannedStudyDays).toBe(14);
    expect(res.expectedCompletedStudyDays).toBe(10.5);
  });

  // 6. One-week duration
  it('6. calculates accurately for a single week duration (total equals weekly)', () => {
    const res = calculateStudyProductivity(4, 5, 80, 1);
    expect(res.plannedWeeklyHours).toBe(20);
    expect(res.expectedWeeklyHours).toBe(16);
    expect(res.totalPlannedHours).toBe(20);
    expect(res.expectedCompletedHours).toBe(16);
    expect(res.missedHours).toBe(4);
    expect(res.plannedStudyDays).toBe(5);
    expect(res.expectedCompletedStudyDays).toBe(4);
  });

  // 7. Multiple-week duration
  it('7. scales accurately across multiple weeks (e.g. 26 weeks)', () => {
    const res = calculateStudyProductivity(3, 5, 70, 26);
    expect(res.plannedWeeklyHours).toBe(15);
    expect(res.expectedWeeklyHours).toBe(10.5);
    expect(res.totalPlannedHours).toBe(390);
    expect(res.expectedCompletedHours).toBe(273);
    expect(res.missedHours).toBe(117);
    expect(res.plannedStudyDays).toBe(130);
    expect(res.expectedCompletedStudyDays).toBe(91);
  });

  // 8. Correct planned weekly hours
  it('8. verifies planned weekly hours formula (dailyHours * studyDaysPerWeek)', () => {
    const out = studyProductivityModel.execute({
      dailyStudyHours: 3.5,
      studyDaysPerWeek: 4,
      consistencyRate: 80,
      durationWeeks: 10,
    });
    const plannedWeekly = out.metrics.find((m) => m.id === 'plannedWeeklyHours');
    expect(plannedWeekly?.value).toBe(14);
  });

  // 9. Correct expected weekly hours
  it('9. verifies expected weekly hours formula (plannedWeekly * consistency / 100)', () => {
    const out = studyProductivityModel.execute({
      dailyStudyHours: 4,
      studyDaysPerWeek: 5,
      consistencyRate: 65,
      durationWeeks: 10,
    });
    const expectedWeekly = out.metrics.find((m) => m.id === 'expectedWeeklyHours');
    expect(expectedWeekly?.value).toBe(13); // 20 * 0.65 = 13
  });

  // 10. Correct total completed hours
  it('10. verifies total expected completed hours formula', () => {
    const out = studyProductivityModel.execute({
      dailyStudyHours: 2,
      studyDaysPerWeek: 6,
      consistencyRate: 85,
      durationWeeks: 10,
    });
    const expectedCompleted = out.metrics.find((m) => m.id === 'expectedCompletedHours');
    // 2 * 6 * 0.85 * 10 = 102
    expect(expectedCompleted?.value).toBe(102);
  });

  // 11. Correct estimated missed hours
  it('11. verifies estimated missed hours formula (totalPlanned - expectedCompleted)', () => {
    const out = studyProductivityModel.execute({
      dailyStudyHours: 2,
      studyDaysPerWeek: 6,
      consistencyRate: 85,
      durationWeeks: 10,
    });
    const missed = out.metrics.find((m) => m.id === 'missedHours');
    // totalPlanned = 120, expectedCompleted = 102 -> missed = 18
    expect(missed?.value).toBe(18);
  });

  // 12. Correct weekly projection structure
  it('12. generates correct weekly projection data points matching duration', () => {
    const out = studyProductivityModel.execute({
      dailyStudyHours: 4,
      studyDaysPerWeek: 5,
      consistencyRate: 80,
      durationWeeks: 6,
    });

    expect(out.series).toHaveLength(1);
    const series = out.series[0];
    expect(series.id).toBe('study-trajectory');
    // Duration 6 weeks -> points from Week 0 to Week 6 = 7 points
    expect(series.dataPoints).toHaveLength(7);

    const startPt = series.dataPoints[0];
    expect(startPt.period).toBe(0);
    expect(startPt.label).toBe('Start');
    expect(startPt.plannedHours).toBe(0);
    expect(startPt.completedHours).toBe(0);
    expect(startPt.missedHours).toBe(0);

    const week3Pt = series.dataPoints[3];
    expect(week3Pt.period).toBe(3);
    expect(week3Pt.label).toBe('Week 3');
    // plannedWeekly = 20 -> 20 * 3 = 60
    expect(week3Pt.plannedHours).toBe(60);
    // expectedWeekly = 16 -> 16 * 3 = 48
    expect(week3Pt.completedHours).toBe(48);
    // missed = 60 - 48 = 12
    expect(week3Pt.missedHours).toBe(12);

    const endPt = series.dataPoints[6];
    expect(endPt.period).toBe(6);
    expect(endPt.label).toBe('Week 6');
    expect(endPt.plannedHours).toBe(120);
    expect(endPt.completedHours).toBe(96);
    expect(endPt.missedHours).toBe(24);
  });

  // 13. Chronological ordering
  it('13. ensures strictly chronological ordering of data points from week 0 to N', () => {
    const out = studyProductivityModel.execute({ durationWeeks: 15 });
    const points = out.series[0].dataPoints;

    for (let i = 0; i < points.length; i++) {
      expect(points[i].period).toBe(i);
      if (i > 0) {
        expect(Number(points[i].plannedHours)).toBeGreaterThanOrEqual(
          Number(points[i - 1].plannedHours)
        );
      }
    }
  });

  // 14. Invalid inputs and boundaries
  it('14. rejects out-of-bounds, negative, non-integer, and non-finite values', () => {
    expect(() => studyProductivityModel.execute({ dailyStudyHours: 0 })).toThrow();
    expect(() => studyProductivityModel.execute({ dailyStudyHours: -1 })).toThrow();
    expect(() => studyProductivityModel.execute({ dailyStudyHours: 20 })).toThrow();
    expect(() => studyProductivityModel.execute({ dailyStudyHours: NaN })).toThrow();

    expect(() => studyProductivityModel.execute({ studyDaysPerWeek: 0 })).toThrow();
    expect(() => studyProductivityModel.execute({ studyDaysPerWeek: 8 })).toThrow();
    expect(() => studyProductivityModel.execute({ studyDaysPerWeek: 4.5 })).toThrow();

    expect(() => studyProductivityModel.execute({ consistencyRate: -5 })).toThrow();
    expect(() => studyProductivityModel.execute({ consistencyRate: 105 })).toThrow();

    expect(() => studyProductivityModel.execute({ durationWeeks: 0 })).toThrow();
    expect(() => studyProductivityModel.execute({ durationWeeks: 600 })).toThrow();
    expect(() => studyProductivityModel.execute({ durationWeeks: 3.5 })).toThrow();
  });

  // 15. Deterministic repeated execution
  it('15. guarantees identical results across repeated executions with identical inputs', () => {
    const run1 = studyProductivityModel.execute({
      dailyStudyHours: 4.5,
      studyDaysPerWeek: 5,
      consistencyRate: 85,
      durationWeeks: 16,
    });
    const run2 = studyProductivityModel.execute({
      dailyStudyHours: 4.5,
      studyDaysPerWeek: 5,
      consistencyRate: 85,
      durationWeeks: 16,
    });

    expect(run1.metrics).toEqual(run2.metrics);
    expect(run1.series).toEqual(run2.series);
  });

  // 16. Execution through the actual engine runner
  it('16. executes successfully through runSimulation and conforms to result schema', () => {
    const response = runSimulation(STUDY_PRODUCTIVITY_SCENARIO_ID, {
      dailyStudyHours: 4,
      studyDaysPerWeek: 6,
      consistencyRate: 80,
      durationWeeks: 12,
    });

    expect(response.success).toBe(true);
    expect(response.result).toBeDefined();
    expect(response.result?.scenarioId).toBe(STUDY_PRODUCTIVITY_SCENARIO_ID);
    expect(response.result?.status).toBe('success');
    expect(response.result?.metrics.length).toBeGreaterThanOrEqual(7);
    expect(response.result?.series).toHaveLength(1);
    expect(response.result?.assumptions.length).toBeGreaterThan(0);
    expect(response.result?.limitations.length).toBeGreaterThan(0);
  });
});
