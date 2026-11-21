import {
  SimulationModel,
  ValidatedSimulationInput,
  RawModelOutput,
  SimulationMetric,
  SimulationSeries,
  TimeSeriesPoint,
} from '@/types/simulation';

export const STUDY_PRODUCTIVITY_SCENARIO_ID = 'study-productivity';

/**
 * Rounds a floating point number to 2 decimal places for clean display and consistency.
 */
function round2(num: number): number {
  return Math.round(num * 100) / 100;
}

/**
 * Pure calculation helper evaluating planned and expected study time.
 * Intermediate calculations remain exact unrounded floating point numbers.
 */
export function calculateStudyProductivity(
  dailyStudyHours: number,
  studyDaysPerWeek: number,
  consistencyRate: number,
  durationWeeks: number
): {
  plannedWeeklyHours: number;
  expectedWeeklyHours: number;
  totalPlannedHours: number;
  expectedCompletedHours: number;
  missedHours: number;
  plannedStudyDays: number;
  expectedCompletedStudyDays: number;
} {
  const plannedWeeklyHours = dailyStudyHours * studyDaysPerWeek;
  const consistencyFraction = consistencyRate / 100;
  const expectedWeeklyHours = plannedWeeklyHours * consistencyFraction;
  const totalPlannedHours = plannedWeeklyHours * durationWeeks;
  const expectedCompletedHours = expectedWeeklyHours * durationWeeks;
  const missedHours = Math.max(0, totalPlannedHours - expectedCompletedHours);

  const plannedStudyDays = studyDaysPerWeek * durationWeeks;
  const expectedCompletedStudyDays = (studyDaysPerWeek * consistencyFraction) * durationWeeks;

  return {
    plannedWeeklyHours,
    expectedWeeklyHours,
    totalPlannedHours,
    expectedCompletedHours,
    missedHours,
    plannedStudyDays,
    expectedCompletedStudyDays,
  };
}

/**
 * Study & Productivity Simulation Model
 *
 * Computes deterministic illustrative workload projections evaluating
 * planned vs expected study hours under consistent schedule and adherence assumptions.
 */
export const studyProductivityModel: SimulationModel = {
  id: STUDY_PRODUCTIVITY_SCENARIO_ID,
  name: 'Study & Productivity',
  description:
    'Explore how planned daily study hours, active weekly days and schedule consistency affect accumulated focused study time.',
  variables: [
    {
      id: 'dailyStudyHours',
      label: 'Daily Study Hours',
      type: 'number',
      required: false,
      defaultValue: 4,
      min: 0,
      exclusiveMin: true,
      max: 16,
      step: 0.5,
      unit: 'Hours/day',
      description: 'Planned focused study hours per available day (0.5 to 16 hours)',
      aliases: ['daily_study_hours', 'dailyHours', 'hoursPerDay', 'studyHours'],
    },
    {
      id: 'studyDaysPerWeek',
      label: 'Study Days per Week',
      type: 'number',
      required: false,
      defaultValue: 6,
      min: 1,
      max: 7,
      step: 1,
      unit: 'Days/week',
      description: 'Dedicated study days committed each week (integer 1 to 7)',
      aliases: ['study_days_per_week', 'studyDays', 'daysPerWeek', 'availableDays'],
    },
    {
      id: 'consistencyRate',
      label: 'Consistency Rate (%)',
      type: 'number',
      required: false,
      defaultValue: 80,
      min: 0,
      max: 100,
      step: 1,
      unit: '%',
      description: 'Assumed percentage of scheduled study time successfully completed',
      aliases: ['consistency_rate', 'consistency', 'adherence', 'consistencyAssumption'],
    },
    {
      id: 'durationWeeks',
      label: 'Duration (Weeks)',
      type: 'number',
      required: false,
      defaultValue: 12,
      min: 1,
      max: 520,
      step: 1,
      unit: 'Weeks',
      description: 'Projection timeframe in weeks (1 to 520 weeks)',
      aliases: ['duration_weeks', 'duration', 'weeks'],
    },
  ],
  assumptions: [
    'Daily planned study hours are assumed to remain constant across all active study days.',
    'Available study days per week remain uniform throughout the projection timeframe.',
    'Consistency rate reflects an average adherence percentage accounting for routine interruptions and rest days.',
    'Expected hours represent a linear mathematical projection under the chosen consistency rate.',
  ],
  limitations: [
    'The model does not measure deep focus quality, retention, understanding, or cognitive difficulty.',
    'Does not predict academic performance, examination percentiles, grades, or competitive rankings.',
    'Real-world productivity may vary nonlinearly due to fatigue, illness, exam stress, or schedule disruptions.',
    'Illustrative workload projection only; not educational or cognitive advice.',
  ],
  execute: (inputs: ValidatedSimulationInput): RawModelOutput => {
    // 1. Resolve and typecast input variables with defensive fallbacks and aliases
    const dailyStudyHours = Number(
      inputs.dailyStudyHours ??
        inputs.daily_study_hours ??
        inputs.dailyHours ??
        inputs.hoursPerDay ??
        4
    );
    const studyDaysPerWeek = Number(
      inputs.studyDaysPerWeek ??
        inputs.study_days_per_week ??
        inputs.studyDays ??
        inputs.daysPerWeek ??
        6
    );
    const consistencyRate = Number(
      inputs.consistencyRate ??
        inputs.consistency_rate ??
        inputs.consistency ??
        inputs.adherence ??
        80
    );
    const durationWeeks = Number(
      inputs.durationWeeks ??
        inputs.duration_weeks ??
        inputs.duration ??
        inputs.weeks ??
        12
    );

    // 2. Numerical defensive validation safeguards
    if (!Number.isFinite(dailyStudyHours) || dailyStudyHours <= 0 || dailyStudyHours > 16) {
      throw new Error(
        `Daily study hours must be a finite number greater than 0 and at most 16. Received: ${dailyStudyHours}`
      );
    }
    if (
      !Number.isFinite(studyDaysPerWeek) ||
      !Number.isInteger(studyDaysPerWeek) ||
      studyDaysPerWeek < 1 ||
      studyDaysPerWeek > 7
    ) {
      throw new Error(
        `Study days per week must be an integer between 1 and 7. Received: ${studyDaysPerWeek}`
      );
    }
    if (!Number.isFinite(consistencyRate) || consistencyRate < 0 || consistencyRate > 100) {
      throw new Error(
        `Consistency rate must be between 0 and 100 inclusive. Received: ${consistencyRate}`
      );
    }
    if (
      !Number.isFinite(durationWeeks) ||
      !Number.isInteger(durationWeeks) ||
      durationWeeks < 1 ||
      durationWeeks > 520
    ) {
      throw new Error(
        `Duration must be a positive integer between 1 and 520 weeks. Received: ${durationWeeks}`
      );
    }

    // 3. Mathematical calculation
    const calc = calculateStudyProductivity(
      dailyStudyHours,
      studyDaysPerWeek,
      consistencyRate,
      durationWeeks
    );

    // 4. Standardized Metrics
    const metrics: SimulationMetric[] = [
      {
        id: 'expectedCompletedHours',
        label: 'Expected Completed Hours',
        value: round2(calc.expectedCompletedHours),
        formattedValue: `${round2(calc.expectedCompletedHours)} hrs`,
        unit: 'hrs',
        changeDirection: calc.expectedCompletedHours > 0 ? 'positive' : 'neutral',
        description: 'Projected cumulative focused study hours completed under consistency assumptions.',
      },
      {
        id: 'totalPlannedHours',
        label: 'Total Planned Hours',
        value: round2(calc.totalPlannedHours),
        formattedValue: `${round2(calc.totalPlannedHours)} hrs`,
        unit: 'hrs',
        description: 'Total scheduled study hours assuming 100% adherence without interruptions.',
      },
      {
        id: 'missedHours',
        label: 'Estimated Missed Hours',
        value: round2(calc.missedHours),
        formattedValue: `${round2(calc.missedHours)} hrs`,
        unit: 'hrs',
        changeDirection: calc.missedHours > 0 ? 'negative' : 'neutral',
        description: 'Estimated uncompleted hours due to the consistency adjustment.',
      },
      {
        id: 'expectedWeeklyHours',
        label: 'Effective Weekly Hours',
        value: round2(calc.expectedWeeklyHours),
        formattedValue: `${round2(calc.expectedWeeklyHours)} hrs/wk`,
        unit: 'hrs/wk',
        changeDirection: 'neutral',
        description: 'Average expected productive hours completed per week.',
      },
      {
        id: 'plannedWeeklyHours',
        label: 'Planned Weekly Hours',
        value: round2(calc.plannedWeeklyHours),
        formattedValue: `${round2(calc.plannedWeeklyHours)} hrs/wk`,
        unit: 'hrs/wk',
        description: 'Target planned hours scheduled each week.',
      },
      {
        id: 'expectedCompletedStudyDays',
        label: 'Expected Active Days',
        value: round2(calc.expectedCompletedStudyDays),
        formattedValue: `${round2(calc.expectedCompletedStudyDays)} days`,
        unit: 'days',
        description: 'Expected equivalent full study sessions completed across the horizon.',
      },
      {
        id: 'plannedStudyDays',
        label: 'Total Planned Days',
        value: calc.plannedStudyDays,
        formattedValue: `${calc.plannedStudyDays} days`,
        unit: 'days',
        description: 'Total number of scheduled study days committed across the timeframe.',
      },
      {
        id: 'consistencyRate',
        label: 'Consistency Rate',
        value: consistencyRate,
        formattedValue: `${consistencyRate}%`,
        unit: '%',
        changeDirection: consistencyRate >= 80 ? 'positive' : consistencyRate >= 50 ? 'neutral' : 'negative',
        description: 'Selected adherence consistency assumption.',
      },
      {
        id: 'durationWeeks',
        label: 'Projection Duration',
        value: durationWeeks,
        formattedValue: `${durationWeeks} ${durationWeeks === 1 ? 'Week' : 'Weeks'}`,
        unit: 'weeks',
        description: 'Total timeline horizon for the study accumulation projection.',
      },
    ];

    // 5. Weekly Time-Series Generation (Week 0 to durationWeeks)
    const dataPoints: TimeSeriesPoint[] = [];

    for (let week = 0; week <= durationWeeks; week++) {
      const planned = calc.plannedWeeklyHours * week;
      const completed = calc.expectedWeeklyHours * week;
      const missed = Math.max(0, planned - completed);

      dataPoints.push({
        period: week,
        label: week === 0 ? 'Start' : `Week ${week}`,
        plannedHours: round2(planned),
        completedHours: round2(completed),
        missedHours: round2(missed),
      });
    }

    const series: SimulationSeries[] = [
      {
        id: 'study-trajectory',
        label: 'Study Hours Accumulation',
        unit: 'hrs',
        dataPoints,
      },
    ];

    return {
      metrics,
      series,
      assumptions: [
        'Linear accumulation of study hours without fatigue degradation or compounding knowledge curve.',
      ],
      limitations: [
        'Does not predict examination scores, academic certification, or skill mastery grade.',
      ],
    };
  },
};
