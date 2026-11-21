import { SupportedModelId, SimulationResult } from '@/types/simulation';
import {
  DeterministicSensitivityAnalysis,
  generateSensitivityAnalysis,
} from '../utils/sensitivityAnalysis';
import {
  SimulationInsights,
  InsightDriverItem,
  InsightSensitivityItem,
  InsightWhatIfItem,
  InsightAssumptionItem,
} from '../types/insights';

/**
 * Currency/number formatter for human-readable insights
 */
function formatNum(n: number): string {
  return new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 1,
  }).format(Math.round(n * 10) / 10);
}

/**
 * Pure deterministic offline insights generator.
 * Produces structured analytical commentary directly from simulation results and sensitivity runs
 * without calling external AI APIs.
 */
export function generateOfflineInsights(
  scenarioId: SupportedModelId,
  inputs: Record<string, number>,
  result: SimulationResult,
  precomputedSensitivity?: DeterministicSensitivityAnalysis
): SimulationInsights {
  const sensitivity =
    precomputedSensitivity || generateSensitivityAnalysis(scenarioId, inputs, result);

  switch (scenarioId) {
    case 'compound-growth':
      return generateCompoundGrowthInsights(inputs, result, sensitivity);
    case 'study-productivity':
      return generateStudyProductivityInsights(inputs, result, sensitivity);
    case 'business-pricing':
      return generateBusinessPricingInsights(inputs, result, sensitivity);
    default:
      return generateGenericInsights(scenarioId, inputs, result, sensitivity);
  }
}

/**
 * Compound Growth Offline Insights
 */
function generateCompoundGrowthInsights(
  inputs: Record<string, number>,
  result: SimulationResult,
  sensitivity: DeterministicSensitivityAnalysis
): SimulationInsights {
  const finalValue = Number(result.metrics.find((m) => m.id === 'finalValue')?.value ?? 0);
  const totalContributions = Number(
    result.metrics.find((m) => m.id === 'totalContributions')?.value ?? 0
  );
  const growthEarned = Number(result.metrics.find((m) => m.id === 'growthEarned')?.value ?? 0);
  const duration = inputs.duration ?? 10;
  const growthShare = finalValue > 0 ? Math.round((growthEarned / finalValue) * 100) : 0;

  const summary =
    growthEarned >= totalContributions
      ? `Over ${duration} years, compound returns account for ${growthShare}% of your ₹${formatNum(
          finalValue
        )} projected portfolio. Compound interest generates more wealth than your total out-of-pocket deposits, demonstrating the power of long-term compounding.`
      : `Over ${duration} years, cumulative contributions form ${100 - growthShare}% of your ₹${formatNum(
          finalValue
        )} portfolio, with compound growth adding ₹${formatNum(
          growthEarned
        )} (${growthShare}%). As your investment horizon lengthens, exponential growth will increasingly outpace new contributions.`;

  const topVar = sensitivity.variables[0];
  const keyTakeaway = topVar
    ? `${topVar.label} is your highest-leverage input. A modest shift creates up to a ${topVar.maxAbsolutePercentChange}% swing in your final wealth.`
    : 'Time in market and consistent monthly contributions are the dual pillars of compound wealth creation.';

  // Build Drivers
  const drivers: InsightDriverItem[] = sensitivity.variables.map((v) => {
    let explanation = '';
    if (v.variableId === 'duration') {
      explanation =
        'Time acts as the exponent in compound growth; later years generate the steepest wealth accumulation.';
    } else if (v.variableId === 'annualGrowthRate') {
      explanation =
        'Higher annual returns accelerate portfolio doubling time (Rule of 72) with no additional principal required.';
    } else if (v.variableId === 'monthlyContribution') {
      explanation =
        'Monthly deposits expand your capital base every month, fueling subsequent interest accrual.';
    } else {
      explanation =
        'Initial principal compounds from Day 1 across the full investment duration.';
    }

    return {
      variableId: v.variableId,
      label: v.label,
      rank: v.rank,
      impactTier: v.impactTier,
      direction: 'positive',
      explanation,
    };
  });

  // Build Sensitivity items
  const sensitivities: InsightSensitivityItem[] = sensitivity.variables.map((v) => {
    let insight = '';
    if (v.variableId === 'duration') {
      insight = `Extending duration by 2 years yields ${v.highVariant.outcomeDeltaFormatted} (+${v.highVariant.percentChange}%), highlighting exponential terminal curve velocity.`;
    } else if (v.variableId === 'annualGrowthRate') {
      insight = `A ±2% rate swing alters your portfolio by ${v.lowVariant.percentChange}% to +${v.highVariant.percentChange}%.`;
    } else {
      insight = `Adjusting ${v.label.toLowerCase()} directly shifts outcome by up to ${v.maxAbsolutePercentChange}%.`;
    }

    return {
      variableId: v.variableId,
      label: v.label,
      unit: v.unit,
      baselineValue: v.baselineValue,
      lowVariant: v.lowVariant,
      highVariant: v.highVariant,
      insight,
    };
  });

  // Build What-If scenarios
  const monthlyVar = sensitivity.variables.find((v) => v.variableId === 'monthlyContribution');
  const durVar = sensitivity.variables.find((v) => v.variableId === 'duration');
  const rateVar = sensitivity.variables.find((v) => v.variableId === 'annualGrowthRate');

  const whatIfScenarios: InsightWhatIfItem[] = [
    {
      title: 'Accelerate Monthly Savings (+20%)',
      description: 'Increase recurring monthly contribution by 20% to build a larger compounding base.',
      change: monthlyVar ? monthlyVar.highVariant.inputDeltaFormatted : '+20% Monthly Deposit',
      expectedImpact: monthlyVar
        ? `${monthlyVar.highVariant.outcomeDeltaFormatted} final portfolio (+${monthlyVar.highVariant.percentChange}%)`
        : 'Significantly higher ending balance',
      tradeoffOrObservation:
        'Requires higher monthly cash flow allocation, but directly increases guaranteed principal base.',
    },
    {
      title: 'Extend Horizon by 2 Years',
      description: 'Allow portfolio to compound for 2 additional years before drawing down.',
      change: durVar ? durVar.highVariant.inputDeltaFormatted : '+2 Years Duration',
      expectedImpact: durVar
        ? `${durVar.highVariant.outcomeDeltaFormatted} final portfolio (+${durVar.highVariant.percentChange}%)`
        : 'Exponential late-stage growth',
      tradeoffOrObservation:
        'Capitalizes on exponential curve acceleration during late investment periods with zero extra monthly savings required.',
    },
    {
      title: 'Conservative Market Return (-2% Rate)',
      description: 'Stress-test portfolio against lower-than-expected average market returns.',
      change: rateVar ? rateVar.lowVariant.inputDeltaFormatted : '-2% Annual Growth',
      expectedImpact: rateVar
        ? `${rateVar.lowVariant.outcomeDeltaFormatted} final portfolio (${rateVar.lowVariant.percentChange}%)`
        : 'Lower compound yield',
      tradeoffOrObservation:
        'Highlights sequence risk and market volatility; maintaining higher savings buffers against subdued returns.',
    },
  ];

  // Assumptions & Limitations
  const assumptionsAndLimitations: InsightAssumptionItem[] = [
    {
      category: 'Assumption',
      title: 'Constant Compounding Rate',
      description:
        'The model assumes a constant annual rate compounded monthly. Actual investments fluctuate with market volatility and drawdown cycles.',
    },
    {
      category: 'Limitation',
      title: 'Inflation & Purchasing Power Excluded',
      description:
        'All projections are in nominal terms. Over 10+ years, real purchasing power will be eroded by inflation.',
    },
    {
      category: 'Risk',
      title: 'Taxes and Transaction Fees',
      description:
        'Calculations exclude capital gains taxes, dividend withholding, management expense ratios (TER), and platform fees.',
    },
  ];

  return {
    summary,
    keyTakeaway,
    drivers,
    sensitivities,
    whatIfScenarios,
    assumptionsAndLimitations,
    mode: 'offline',
    modelUsed: 'deterministic-rules',
    generatedAt: new Date().toISOString(),
  };
}

/**
 * Study & Productivity Offline Insights
 */
function generateStudyProductivityInsights(
  inputs: Record<string, number>,
  result: SimulationResult,
  sensitivity: DeterministicSensitivityAnalysis
): SimulationInsights {
  const expectedHours = Number(
    result.metrics.find((m) => m.id === 'expectedCompletedHours')?.value ?? 0
  );
  const plannedHours = Number(
    result.metrics.find((m) => m.id === 'totalPlannedHours')?.value ?? 0
  );
  const missedHours = Number(result.metrics.find((m) => m.id === 'missedHours')?.value ?? 0);
  const consistencyRate = inputs.consistencyRate ?? 80;
  const durationWeeks = inputs.durationWeeks ?? 12;

  const summary = `Over ${durationWeeks} weeks, you are projected to complete ${formatNum(
    expectedHours
  )} focused study hours out of ${formatNum(
    plannedHours
  )} scheduled hours. Your ${consistencyRate}% consistency rate accounts for ${formatNum(
    missedHours
  )} hours of planned study missed due to schedule interruptions.`;

  const keyTakeaway =
    consistencyRate < 75
      ? 'Low consistency significantly degrades cumulative study hours; reducing daily targets to protect streak adherence will yield better overall results.'
      : 'Maintaining steady consistency protects momentum; incremental gains in daily focus deliver reliable cumulative mastery.';

  // Drivers
  const drivers: InsightDriverItem[] = sensitivity.variables.map((v) => {
    let explanation = '';
    if (v.variableId === 'consistencyRate') {
      explanation =
        'Consistency directly scales your effective study yield; every 10% lost consistency discards 10% of total planned time.';
    } else if (v.variableId === 'dailyStudyHours') {
      explanation =
        'Daily session length sets your base scheduled volume across every active study day.';
    } else if (v.variableId === 'studyDaysPerWeek') {
      explanation =
        'Active weekly days establish schedule cadence and available weekly recovery buffer.';
    } else {
      explanation =
        'Total timeline weeks provide the linear compounding window for cumulative study.';
    }

    return {
      variableId: v.variableId,
      label: v.label,
      rank: v.rank,
      impactTier: v.impactTier,
      direction: 'positive',
      explanation,
    };
  });

  // Sensitivities
  const sensitivities: InsightSensitivityItem[] = sensitivity.variables.map((v) => {
    let insight = '';
    if (v.variableId === 'consistencyRate') {
      insight = `Shifting consistency by ±10% shifts completed hours by ${v.lowVariant.percentChange}% to +${v.highVariant.percentChange}%.`;
    } else if (v.variableId === 'dailyStudyHours') {
      insight = `Adjusting daily study time by 1 hour changes total output by ${v.highVariant.outcomeDeltaFormatted}.`;
    } else {
      insight = `Changing ${v.label.toLowerCase()} yields a ${v.maxAbsolutePercentChange}% outcome variation.`;
    }

    return {
      variableId: v.variableId,
      label: v.label,
      unit: v.unit,
      baselineValue: v.baselineValue,
      lowVariant: v.lowVariant,
      highVariant: v.highVariant,
      insight,
    };
  });

  // What-If Scenarios
  const consistencyVar = sensitivity.variables.find((v) => v.variableId === 'consistencyRate');
  const dailyVar = sensitivity.variables.find((v) => v.variableId === 'dailyStudyHours');
  const daysVar = sensitivity.variables.find((v) => v.variableId === 'studyDaysPerWeek');

  const whatIfScenarios: InsightWhatIfItem[] = [
    {
      title: 'Strengthen Consistency (+10%)',
      description: 'Improve adherence through better scheduling and buffer management without adding daily hours.',
      change: consistencyVar ? consistencyVar.highVariant.inputDeltaFormatted : '+10% Consistency',
      expectedImpact: consistencyVar
        ? `${consistencyVar.highVariant.outcomeDeltaFormatted} (${consistencyVar.highVariant.percentChange > 0 ? '+' : ''}${consistencyVar.highVariant.percentChange}%)`
        : '+10% completed hours',
      tradeoffOrObservation:
        'Recovers lost hours with zero extra calendar commitment by minimizing skipped study sessions.',
    },
    {
      title: 'Add 1 Hour per Study Day',
      description: 'Extend each active daily session by 60 focused minutes.',
      change: dailyVar ? dailyVar.highVariant.inputDeltaFormatted : '+1 Hour/Day',
      expectedImpact: dailyVar
        ? `${dailyVar.highVariant.outcomeDeltaFormatted} (${dailyVar.highVariant.percentChange > 0 ? '+' : ''}${dailyVar.highVariant.percentChange}%)`
        : 'Higher study output',
      tradeoffOrObservation:
        'Expands total hours, but increases cognitive fatigue and may decrease long-term consistency if sessions exceed 4 hours.',
    },
    {
      title: 'Introduce Additional Rest Day (-1 Day/Wk)',
      description: 'Reduce active weekly days by 1 to prevent burnout and ensure sustainable pace.',
      change: daysVar ? daysVar.lowVariant.inputDeltaFormatted : '-1 Day/Week',
      expectedImpact: daysVar
        ? `${daysVar.lowVariant.outcomeDeltaFormatted} (${daysVar.lowVariant.percentChange}%)`
        : 'Reduced weekly volume',
      tradeoffOrObservation:
        'Trading volume for mental recovery often boosts average focus quality and keeps adherence close to 100%.',
    },
  ];

  // Assumptions & Limitations
  const assumptionsAndLimitations: InsightAssumptionItem[] = [
    {
      category: 'Assumption',
      title: 'Linear Productivity & Focus Quality',
      description:
        'The model treats every study hour equally. In practice, cognitive fatigue causes diminishing returns during extended study blocks.',
    },
    {
      category: 'Limitation',
      title: 'Unplanned Life Disruptions',
      description:
        'A single consistency percentage cannot capture multi-day disruptions such as illness, exams, travel, or work crunch periods.',
    },
    {
      category: 'Risk',
      title: 'Burnout and Ambition Trap',
      description:
        'Setting aggressive daily targets (6+ hrs) often triggers sharp burnout after 2-3 weeks, resulting in abandoned schedules.',
    },
  ];

  return {
    summary,
    keyTakeaway,
    drivers,
    sensitivities,
    whatIfScenarios,
    assumptionsAndLimitations,
    mode: 'offline',
    modelUsed: 'deterministic-rules',
    generatedAt: new Date().toISOString(),
  };
}

/**
 * Business Pricing Offline Insights
 */
function generateBusinessPricingInsights(
  inputs: Record<string, number>,
  result: SimulationResult,
  sensitivity: DeterministicSensitivityAnalysis
): SimulationInsights {
  const profit = Number(result.metrics.find((m) => m.id === 'profit')?.value ?? 0);
  const revenue = Number(result.metrics.find((m) => m.id === 'revenue')?.value ?? 0);
  const sellingPrice = inputs.sellingPrice ?? 500;
  const unitCost = inputs.variableCostPerUnit ?? 200;
  const unitContribution = sellingPrice - unitCost;
  const marginPercent = revenue > 0 ? Math.round((profit / revenue) * 100) : 0;
  const contributionMarginRatio =
    sellingPrice > 0 ? Math.round((unitContribution / sellingPrice) * 100) : 0;

  const summary =
    profit >= 0
      ? `At ₹${formatNum(sellingPrice)} per unit, your business generates ₹${formatNum(
          profit
        )} in estimated monthly profit (${marginPercent}% net margin). Unit contribution margin is ₹${formatNum(
          unitContribution
        )} (${contributionMarginRatio}%).`
      : `At ₹${formatNum(
          sellingPrice
        )} per unit, the business incurs an estimated monthly net loss of ₹${formatNum(
          Math.abs(profit)
        )}. Gross contribution margin is insufficient to cover monthly fixed overhead.`;

  const topVar = sensitivity.variables[0];
  const keyTakeaway =
    profit > 0
      ? `${topVar ? topVar.label : 'Pricing'} is your strongest profit lever. Small price optimizations flow directly to bottom-line profit without increasing variable delivery costs.`
      : 'Unit contribution margin is insufficient to cover fixed costs. Raising price or scaling customer volume beyond break-even is required for solvency.';

  // Drivers
  const drivers: InsightDriverItem[] = sensitivity.variables.map((v) => {
    let explanation = '';
    let direction: 'positive' | 'negative' | 'neutral' = 'positive';

    if (v.variableId === 'sellingPrice') {
      explanation =
        '100% of price increases flow straight to operating profit because unit variable costs remain unchanged.';
      direction = 'positive';
    } else if (v.variableId === 'customersPerMonth') {
      explanation =
        'Higher customer volume multiplies total unit contribution margins to absorb fixed costs.';
      direction = 'positive';
    } else if (v.variableId === 'variableCostPerUnit') {
      explanation =
        'Higher direct unit costs compress contribution margin per sale, reducing overall profitability.';
      direction = 'negative';
    } else if (v.variableId === 'fixedMonthlyCosts') {
      explanation =
        'Fixed overhead sets the monthly baseline revenue required before reaching the break-even threshold.';
      direction = 'negative';
    } else {
      explanation =
        'Demand adjustment reflects customer elasticity in response to market conditions or pricing.';
      direction = 'positive';
    }

    return {
      variableId: v.variableId,
      label: v.label,
      rank: v.rank,
      impactTier: v.impactTier,
      direction,
      explanation,
    };
  });

  // Sensitivities
  const sensitivities: InsightSensitivityItem[] = sensitivity.variables.map((v) => {
    let insight = '';
    if (v.variableId === 'sellingPrice') {
      insight = `A 10% price change shifts monthly profit by ${v.lowVariant.percentChange}% to +${v.highVariant.percentChange}%.`;
    } else if (v.variableId === 'customersPerMonth') {
      insight = `A 20% volume swing changes operating profit by ${v.highVariant.outcomeDeltaFormatted}.`;
    } else {
      insight = `Shifting ${v.label.toLowerCase()} alters monthly bottom line by up to ${v.maxAbsolutePercentChange}%.`;
    }

    return {
      variableId: v.variableId,
      label: v.label,
      unit: v.unit,
      baselineValue: v.baselineValue,
      lowVariant: v.lowVariant,
      highVariant: v.highVariant,
      insight,
    };
  });

  // What-If Scenarios
  const priceVar = sensitivity.variables.find((v) => v.variableId === 'sellingPrice');
  const custVar = sensitivity.variables.find((v) => v.variableId === 'customersPerMonth');
  const fixedVar = sensitivity.variables.find((v) => v.variableId === 'fixedMonthlyCosts');

  const whatIfScenarios: InsightWhatIfItem[] = [
    {
      title: 'Optimize Unit Price (+10%)',
      description: 'Raise selling price by 10% while keeping unit costs and baseline volume steady.',
      change: priceVar ? priceVar.highVariant.inputDeltaFormatted : '+10% Unit Price',
      expectedImpact: priceVar
        ? `${priceVar.highVariant.outcomeDeltaFormatted} monthly profit (${priceVar.highVariant.percentChange > 0 ? '+' : ''}${priceVar.highVariant.percentChange}%)`
        : 'Higher profit margin',
      tradeoffOrObservation:
        'Every extra rupee collected flows 100% to gross margin; monitor customer price sensitivity to prevent volume drops.',
    },
    {
      title: 'Expand Customer Acquisition (+20%)',
      description: 'Scale monthly customer volume by 20% through marketing or channel expansion.',
      change: custVar ? custVar.highVariant.inputDeltaFormatted : '+20% Customers',
      expectedImpact: custVar
        ? `${custVar.highVariant.outcomeDeltaFormatted} monthly profit (${custVar.highVariant.percentChange > 0 ? '+' : ''}${custVar.highVariant.percentChange}%)`
        : 'Increased gross margin',
      tradeoffOrObservation:
        'Expands revenue and contribution margin, but direct variable fulfillment costs also scale proportionally.',
    },
    {
      title: 'Trim Fixed Overhead (-20%)',
      description: 'Negotiate or reduce recurring monthly fixed expenses by 20%.',
      change: fixedVar ? fixedVar.lowVariant.inputDeltaFormatted : '-20% Fixed Costs',
      expectedImpact: fixedVar
        ? `${fixedVar.lowVariant.outcomeDeltaFormatted} monthly profit (${fixedVar.lowVariant.percentChange > 0 ? '+' : ''}${fixedVar.lowVariant.percentChange}%)`
        : 'Reduced break-even threshold',
      tradeoffOrObservation:
        'Directly lowers the minimum customer volume required to break even, improving business resilience.',
    },
  ];

  // Assumptions & Limitations
  const assumptionsAndLimitations: InsightAssumptionItem[] = [
    {
      category: 'Assumption',
      title: 'Independent Price and Demand',
      description:
        'The model treats customer volume and price as separate inputs unless adjusted via the Expected Demand Adjustment percentage.',
    },
    {
      category: 'Limitation',
      title: 'Constant Variable Unit Costs',
      description:
        'Assumes variable cost per unit remains strictly linear without accounting for bulk supplier discounts or packaging economies of scale.',
    },
    {
      category: 'Risk',
      title: 'Working Capital and Payment Delays',
      description:
        'Calculations reflect economic profit rather than cash flow timing; inventory lead times and payment terms can delay cash collection.',
    },
  ];

  return {
    summary,
    keyTakeaway,
    drivers,
    sensitivities,
    whatIfScenarios,
    assumptionsAndLimitations,
    mode: 'offline',
    modelUsed: 'deterministic-rules',
    generatedAt: new Date().toISOString(),
  };
}

/**
 * Generic Fallback Insights
 */
function generateGenericInsights(
  scenarioId: SupportedModelId,
  _inputs: Record<string, number>,
  _result: SimulationResult,
  sensitivity: DeterministicSensitivityAnalysis
): SimulationInsights {
  const topVar = sensitivity.variables[0];

  return {
    summary: `Simulation executed for ${scenarioId}. Primary outcome is ${sensitivity.baselineFormattedValue}.`,
    keyTakeaway: topVar
      ? `${topVar.label} is your highest-impact driver.`
      : 'Review metrics to understand scenario dynamics.',
    drivers: sensitivity.variables.map((v) => ({
      variableId: v.variableId,
      label: v.label,
      rank: v.rank,
      impactTier: v.impactTier,
      direction: 'positive',
      explanation: `${v.label} exerts up to ${v.maxAbsolutePercentChange}% influence on the primary outcome.`,
    })),
    sensitivities: sensitivity.variables.map((v) => ({
      variableId: v.variableId,
      label: v.label,
      unit: v.unit,
      baselineValue: v.baselineValue,
      lowVariant: v.lowVariant,
      highVariant: v.highVariant,
      insight: `Varying ${v.label.toLowerCase()} changes outcome by up to ${v.maxAbsolutePercentChange}%.`,
    })),
    whatIfScenarios: [
      {
        title: 'Optimize Primary Variable',
        description: `Explore shifting ${topVar?.label || 'primary input'} to improve results.`,
        change: topVar ? topVar.highVariant.inputDeltaFormatted : '+10%',
        expectedImpact: topVar ? topVar.highVariant.outcomeDeltaFormatted : 'Improved outcome',
        tradeoffOrObservation: 'Evaluate feasibility before committing to input targets.',
      },
    ],
    assumptionsAndLimitations: [
      {
        category: 'Assumption',
        title: 'Deterministic Model Rules',
        description: 'Outcomes are computed from static mathematical relationships.',
      },
    ],
    mode: 'offline',
    modelUsed: 'deterministic-rules',
    generatedAt: new Date().toISOString(),
  };
}
