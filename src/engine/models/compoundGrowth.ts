import {
  SimulationModel,
  ValidatedSimulationInput,
  RawModelOutput,
  SimulationMetric,
  SimulationSeries,
  TimeSeriesPoint,
} from '@/types/simulation';

export const COMPOUND_GROWTH_SCENARIO_ID = 'compound-growth';

/**
 * Formats a numeric value with commas and up to 2 decimal places in a currency-neutral format.
 */
function formatNumber(num: number): string {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: Number.isInteger(num) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(num);
}

/**
 * Rounds a floating point number to 2 decimal places for clean metric display.
 */
function round2(num: number): number {
  return Math.round(num * 100) / 100;
}

/**
 * Pure calculation helper evaluating future value under monthly compounding.
 * Assumes monthly contributions are deposited at the END of each monthly period.
 *
 * @param initialAmount - Starting principal (non-negative)
 * @param monthlyContribution - Recurring deposit made at end of each month (non-negative)
 * @param monthlyRate - Effective monthly growth rate derived from annual rate
 * @param months - Number of monthly periods
 */
export function calculateCompoundGrowthPoint(
  initialAmount: number,
  monthlyContribution: number,
  monthlyRate: number,
  months: number
): {
  portfolioValue: number;
  cumulativeContributions: number;
  cumulativeGrowth: number;
} {
  if (months === 0) {
    return {
      portfolioValue: initialAmount,
      cumulativeContributions: initialAmount,
      cumulativeGrowth: 0,
    };
  }

  // 1. Future value of initial lump sum: initialAmount * (1 + monthlyRate)^months
  const initialFutureValue = initialAmount * Math.pow(1 + monthlyRate, months);

  // 2. Future value of recurring monthly contributions (ordinary annuity, end-of-month):
  // When monthlyRate is zero: contributionFutureValue = monthlyContribution * months
  // When monthlyRate !== 0: contributionFutureValue = monthlyContribution * (((1 + monthlyRate)^months - 1) / monthlyRate)
  let contributionFutureValue: number;
  if (Math.abs(monthlyRate) < 1e-12) {
    contributionFutureValue = monthlyContribution * months;
  } else {
    contributionFutureValue =
      monthlyContribution * ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate);
  }

  const portfolioValue = initialFutureValue + contributionFutureValue;
  const cumulativeContributions = initialAmount + monthlyContribution * months;
  const cumulativeGrowth = portfolioValue - cumulativeContributions;

  return {
    portfolioValue,
    cumulativeContributions,
    cumulativeGrowth,
  };
}

/**
 * Compound Growth Simulation Model
 *
 * Computes deterministic illustrative wealth accumulation projections
 * using monthly compounding with end-of-month recurring contributions.
 */
export const compoundGrowthModel: SimulationModel = {
  id: COMPOUND_GROWTH_SCENARIO_ID,
  name: 'Compound Growth',
  description:
    'Calculate how an initial amount and recurring monthly contributions grow over time with compound interest.',
  variables: [
    {
      id: 'initialAmount',
      label: 'Initial Amount',
      type: 'number',
      required: false,
      defaultValue: 10000,
      min: 0,
      max: 1_000_000_000,
      step: 1000,
      description: 'Starting principal balance invested at inception',
      aliases: ['initial_amount', 'startingAmount', 'principal'],
    },
    {
      id: 'monthlyContribution',
      label: 'Monthly Contribution',
      type: 'number',
      required: false,
      defaultValue: 2000,
      min: 0,
      max: 100_000_000,
      step: 100,
      description: 'Recurring deposit added at the end of each month',
      aliases: ['monthly_contribution', 'monthlyDeposit', 'contribution'],
    },
    {
      id: 'annualGrowthRate',
      label: 'Annual Growth Rate (%)',
      type: 'number',
      required: false,
      defaultValue: 8,
      min: -100,
      exclusiveMin: true,
      max: 1000,
      step: 0.5,
      unit: '%',
      description: 'Assumed constant annual percentage growth rate',
      aliases: ['annual_growth_rate', 'growthRate', 'annualRate'],
    },
    {
      id: 'duration',
      label: 'Duration (years)',
      type: 'number',
      required: false,
      defaultValue: 10,
      min: 0,
      exclusiveMin: true,
      max: 100,
      step: 1,
      unit: 'years',
      description: 'Total investment time horizon in years',
      aliases: ['durationYears', 'duration_years', 'years'],
    },
  ],
  assumptions: [
    'Annual growth rate is assumed to remain constant across all periods.',
    'Growth is compounded monthly using an effective monthly rate: monthlyRate = (1 + annualRate)^(1/12) - 1.',
    'Monthly contributions are deposited at the end of each monthly period.',
    'Contributions remain constant throughout the entire investment duration.',
    'Taxes, transaction fees, brokerage charges, and inflation are excluded.',
    'Actual investment returns vary over time and are not guaranteed.',
  ],
  limitations: [
    'Purely deterministic calculation; does not simulate market volatility, drawdowns, or sequence-of-returns risk.',
    'Does not adjust for inflation-adjusted purchasing power (real vs. nominal returns).',
    'Does not account for tax liabilities, dividend withholding, or capital gains consequences.',
    'Illustrative mathematical model only; does not represent a financial prediction or investment advice.',
  ],
  execute: (inputs: ValidatedSimulationInput): RawModelOutput => {
    // 1. Resolve and typecast input variables
    const initialAmount = Number(
      inputs.initialAmount ?? inputs.initial_amount ?? 10000
    );
    const monthlyContribution = Number(
      inputs.monthlyContribution ?? inputs.monthly_contribution ?? 2000
    );
    const annualGrowthRate = Number(
      inputs.annualGrowthRate ?? inputs.annual_growth_rate ?? 8
    );
    const durationYears = Number(
      inputs.duration ?? inputs.durationYears ?? inputs.duration_years ?? 10
    );

    // 2. Numerical defensive safeguards
    if (!Number.isFinite(initialAmount) || initialAmount < 0) {
      throw new Error(`Initial amount must be a non-negative finite number. Received: ${initialAmount}`);
    }
    if (!Number.isFinite(monthlyContribution) || monthlyContribution < 0) {
      throw new Error(`Monthly contribution must be a non-negative finite number. Received: ${monthlyContribution}`);
    }
    if (!Number.isFinite(annualGrowthRate) || annualGrowthRate <= -100) {
      throw new Error(`Annual growth rate must be greater than -100%. Received: ${annualGrowthRate}`);
    }
    if (!Number.isFinite(durationYears) || durationYears <= 0) {
      throw new Error(`Duration must be positive. Received: ${durationYears}`);
    }

    // 3. Mathematical conversion
    const annualRate = annualGrowthRate / 100;
    // monthlyRate = (1 + annualRate)^(1/12) - 1
    const monthlyRate = Math.pow(1 + annualRate, 1 / 12) - 1;
    const totalMonths = Math.round(durationYears * 12);

    // 4. Compute final outcome
    const finalCalc = calculateCompoundGrowthPoint(
      initialAmount,
      monthlyContribution,
      monthlyRate,
      totalMonths
    );

    const finalValue = finalCalc.portfolioValue;
    const totalMonthlyContributions = monthlyContribution * totalMonths;
    const totalContributions = finalCalc.cumulativeContributions;
    const growthEarned = finalCalc.cumulativeGrowth;

    // 5. Build standardized metrics (currency-neutral formatting)
    const metrics: SimulationMetric[] = [
      {
        id: 'finalValue',
        label: 'Final Projected Value',
        value: round2(finalValue),
        formattedValue: formatNumber(round2(finalValue)),
        changeDirection: growthEarned > 0 ? 'positive' : growthEarned < 0 ? 'negative' : 'neutral',
        description: 'Estimated portfolio value at the end of the investment duration under specified assumptions.',
      },
      {
        id: 'initialAmount',
        label: 'Initial Amount',
        value: initialAmount,
        formattedValue: formatNumber(initialAmount),
        description: 'Starting principal invested at inception.',
      },
      {
        id: 'totalMonthlyContributions',
        label: 'Total Monthly Contributions',
        value: totalMonthlyContributions,
        formattedValue: formatNumber(totalMonthlyContributions),
        description: 'Sum of all recurring monthly deposits made over the duration.',
      },
      {
        id: 'totalContributions',
        label: 'Total Contributions',
        value: totalContributions,
        formattedValue: formatNumber(totalContributions),
        description: 'Total cumulative capital deposited (initial amount + all monthly contributions).',
      },
      {
        id: 'growthEarned',
        label: 'Projected Growth Earned',
        value: round2(growthEarned),
        formattedValue: `${growthEarned >= 0 ? '+' : ''}${formatNumber(round2(growthEarned))}`,
        changeDirection: growthEarned > 0 ? 'positive' : growthEarned < 0 ? 'negative' : 'neutral',
        description: 'Net return generated through compound interest above cumulative capital invested.',
      },
      {
        id: 'annualGrowthRate',
        label: 'Effective Annual Growth Rate',
        value: annualGrowthRate,
        formattedValue: `${annualGrowthRate}%`,
        unit: '%',
        changeDirection: annualGrowthRate > 0 ? 'positive' : annualGrowthRate < 0 ? 'negative' : 'neutral',
        description: 'Assumed constant annualized compound growth rate.',
      },
      {
        id: 'durationYears',
        label: 'Investment Duration',
        value: durationYears,
        formattedValue: `${durationYears} ${durationYears === 1 ? 'Year' : 'Years'}`,
        unit: 'years',
        description: 'Total time horizon of the investment projection.',
      },
    ];

    // 6. Generate chronologically ordered yearly projection points
    const dataPoints: TimeSeriesPoint[] = [];
    const wholeYears = Math.floor(durationYears);

    for (let year = 0; year <= wholeYears; year++) {
      const months = year * 12;
      const pt = calculateCompoundGrowthPoint(
        initialAmount,
        monthlyContribution,
        monthlyRate,
        months
      );

      dataPoints.push({
        period: year,
        label: year === 0 ? 'Start' : `Year ${year}`,
        portfolioValue: round2(pt.portfolioValue),
        cumulativeContributions: round2(pt.cumulativeContributions),
        cumulativeGrowth: round2(pt.cumulativeGrowth),
      });
    }

    // If duration has a fractional remainder (e.g. 2.5 years), append final point
    if (durationYears > wholeYears) {
      const pt = calculateCompoundGrowthPoint(
        initialAmount,
        monthlyContribution,
        monthlyRate,
        totalMonths
      );

      dataPoints.push({
        period: durationYears,
        label: `Year ${durationYears}`,
        portfolioValue: round2(pt.portfolioValue),
        cumulativeContributions: round2(pt.cumulativeContributions),
        cumulativeGrowth: round2(pt.cumulativeGrowth),
      });
    }

    const series: SimulationSeries[] = [
      {
        id: 'portfolio-trajectory',
        label: 'Portfolio Growth Trajectory',
        dataPoints,
      },
    ];

    return {
      metrics,
      series,
      assumptions: [
        'End-of-month contribution timing applied: interest accrues starting the following period.',
      ],
      limitations: [
        'Investment returns are strictly hypothetical and do not reflect real market performance.',
      ],
    };
  },
};
