import {
  ComparisonConfig,
  ComparisonModelId,
  MetricComparisonRow,
  MetricDesirability,
  ChartSeriesPoint,
  BusinessPricingBarPoint,
  ComparisonSummary,
} from '../types/comparison';
import {
  formatINR,
  formatPercent,
  formatHours,
  formatDays,
  formatNumber,
} from '@/lib/formatters';

interface MetricDefinition {
  id: string;
  label: string;
  format: (v: number) => string;
  desirability: MetricDesirability;
}

/**
 * Extracts a numeric value from a simulation result metric by ID.
 */
function getMetricValue(config: ComparisonConfig, metricId: string): number | null {
  if (!config.result) return null;
  const m = config.result.metrics.find((item) => item.id === metricId);
  if (!m) return null;
  const num = Number(m.value);
  return Number.isFinite(num) ? num : null;
}

/**
 * Explicit metric ranking and desirability configurations per model.
 * Enforces:
 * - Profit is distinguished from revenue (revenue is neutral, not automatically 'best')
 * - Missed study hours are ranked in the correct direction (lower is better)
 * - Break-even customer volume is ranked in the correct direction (lower is better)
 * - Inputs or schedule preferences without a universal winner are neutral (no misleading Best badges)
 */
const COMPOUND_GROWTH_KPIS: MetricDefinition[] = [
  {
    id: 'finalValue',
    label: 'Final Projected Value',
    format: (v: number) => formatINR(v, { maximumFractionDigits: 0 }),
    desirability: 'higher-is-better',
  },
  {
    id: 'totalContributions',
    label: 'Total Invested Capital',
    format: (v: number) => formatINR(v, { maximumFractionDigits: 0 }),
    desirability: 'neutral', // User input/trade-off, not a performance outcome
  },
  {
    id: 'growthEarned',
    label: 'Compounded Growth Earned',
    format: (v: number) => formatINR(v, { maximumFractionDigits: 0, showSign: true }),
    desirability: 'higher-is-better',
  },
  {
    id: 'growthPercentage',
    label: 'Return on Capital',
    format: (v: number) => formatPercent(v, 1),
    desirability: 'higher-is-better',
  },
];

const STUDY_PRODUCTIVITY_KPIS: MetricDefinition[] = [
  {
    id: 'expectedCompletedHours',
    label: 'Expected Completed Hours',
    format: (v: number) => formatHours(v, 1),
    desirability: 'higher-is-better', // Primary productivity achievement
  },
  {
    id: 'totalPlannedHours',
    label: 'Total Planned Target',
    format: (v: number) => formatHours(v, 1),
    desirability: 'neutral', // Planned workload preference, not an achievement
  },
  {
    id: 'missedHours',
    label: 'Estimated Missed Time',
    format: (v: number) => formatHours(v, 1),
    desirability: 'lower-is-better', // Fewer missed hours represents better adherence
  },
  {
    id: 'expectedWeeklyHours',
    label: 'Effective Weekly Hours',
    format: (v: number) => `${formatHours(v, 1)}/wk`,
    desirability: 'neutral', // Weekly pacing preference
  },
  {
    id: 'plannedWeeklyHours',
    label: 'Planned Weekly Hours',
    format: (v: number) => `${formatHours(v, 1)}/wk`,
    desirability: 'neutral', // Schedule target
  },
  {
    id: 'expectedCompletedStudyDays',
    label: 'Expected Active Days',
    format: (v: number) => formatDays(v, 1),
    desirability: 'neutral', // Schedule density structure
  },
];

const BUSINESS_PRICING_KPIS: MetricDefinition[] = [
  {
    id: 'revenue',
    label: 'Monthly Revenue',
    format: (v: number) => formatINR(v, { maximumFractionDigits: 0 }),
    desirability: 'neutral', // Revenue is scale, not profit. High revenue with large losses is not desirable!
  },
  {
    id: 'totalCosts',
    label: 'Total Monthly Costs',
    format: (v: number) => formatINR(v, { maximumFractionDigits: 0 }),
    desirability: 'neutral', // Costs scale with customer volume
  },
  {
    id: 'profit',
    label: 'Operating Profit / Loss',
    format: (v: number) => formatINR(v, { showSign: true, maximumFractionDigits: 0 }),
    desirability: 'higher-is-better', // Bottom-line financial outcome
  },
  {
    id: 'contributionMarginPercent',
    label: 'Contribution Margin',
    format: (v: number) => formatPercent(v, 1),
    desirability: 'higher-is-better', // Unit efficiency
  },
  {
    id: 'breakEvenCustomers',
    label: 'Break-Even Volume',
    format: (v: number) => `${formatNumber(v)} units`,
    desirability: 'lower-is-better', // Lower volume to reach break-even is safer/better
  },
];

/**
 * Prepares side-by-side KPI comparison rows for a model and its configurations.
 */
export function prepareComparisonKPIs(
  modelId: ComparisonModelId,
  configs: ComparisonConfig[]
): MetricComparisonRow[] {
  const executedConfigs = configs.filter((c) => c.result !== null);
  if (executedConfigs.length === 0) return [];

  const baselineConfig = configs[0];

  const metricsDef: MetricDefinition[] =
    modelId === 'compound-growth'
      ? COMPOUND_GROWTH_KPIS
      : modelId === 'study-productivity'
      ? STUDY_PRODUCTIVITY_KPIS
      : BUSINESS_PRICING_KPIS;

  return metricsDef.map((def) => {
    // 1. First pass: extract valid numeric entries for this metric
    const validEntries: Array<{ configId: string; val: number }> = [];

    configs.forEach((c) => {
      if (!c.result) return;

      if (def.id === 'breakEvenCustomers') {
        const beMetric = c.result.metrics.find((m) => m.id === 'breakEvenCustomers');
        if (beMetric && beMetric.value !== 'Not Achievable') {
          const num = Number(beMetric.value);
          if (Number.isFinite(num)) {
            validEntries.push({ configId: c.id, val: num });
          }
        }
      } else if (def.id === 'growthPercentage') {
        const finalVal = getMetricValue(c, 'finalValue');
        const totalContrib = getMetricValue(c, 'totalContributions');
        if (finalVal !== null && totalContrib !== null && totalContrib > 0) {
          validEntries.push({ configId: c.id, val: ((finalVal - totalContrib) / totalContrib) * 100 });
        }
      } else {
        const num = getMetricValue(c, def.id);
        if (num !== null) {
          validEntries.push({ configId: c.id, val: num });
        }
      }
    });

    // 2. Determine best value based on explicit desirability metadata
    let bestVal: number | null = null;
    if (validEntries.length > 0 && def.desirability !== 'neutral') {
      if (def.desirability === 'higher-is-better') {
        bestVal = Math.max(...validEntries.map((e) => e.val));
      } else if (def.desirability === 'lower-is-better') {
        bestVal = Math.min(...validEntries.map((e) => e.val));
      }
    }

    // 3. Resolve baseline value for deltas
    let baselineVal: number | null = null;
    if (def.id === 'growthPercentage') {
      const f = getMetricValue(baselineConfig, 'finalValue');
      const t = getMetricValue(baselineConfig, 'totalContributions');
      if (f !== null && t !== null && t > 0) {
        baselineVal = ((f - t) / t) * 100;
      }
    } else if (def.id === 'breakEvenCustomers') {
      const beMetric = baselineConfig.result?.metrics.find((m) => m.id === 'breakEvenCustomers');
      if (beMetric && beMetric.value !== 'Not Achievable') {
        baselineVal = Number(beMetric.value);
      }
    } else {
      baselineVal = getMetricValue(baselineConfig, def.id);
    }

    // 4. Second pass: build values map and compute deltas
    const valuesMap: MetricComparisonRow['values'] = {};

    configs.forEach((c) => {
      if (!c.result) {
        valuesMap[c.id] = {
          rawValue: '—',
          formattedValue: c.errors && Object.keys(c.errors).length > 0 ? 'Invalid Inputs' : 'Pending',
        };
        return;
      }

      // Handle unachievable break-even
      if (def.id === 'breakEvenCustomers') {
        const beMetric = c.result.metrics.find((m) => m.id === 'breakEvenCustomers');
        const isNotAchievable = beMetric?.value === 'Not Achievable';
        if (isNotAchievable) {
          valuesMap[c.id] = {
            rawValue: 'Not Achievable',
            formattedValue: 'Not Achievable',
            changeDirection: 'negative',
            isBest: false,
          };
          return;
        }
      }

      // Resolve numeric value
      let val: number | null = null;
      if (def.id === 'growthPercentage') {
        const finalVal = getMetricValue(c, 'finalValue');
        const totalContrib = getMetricValue(c, 'totalContributions');
        if (finalVal !== null && totalContrib !== null && totalContrib > 0) {
          val = ((finalVal - totalContrib) / totalContrib) * 100;
        }
      } else {
        val = getMetricValue(c, def.id);
      }

      if (val === null) {
        valuesMap[c.id] = {
          rawValue: '—',
          formattedValue: 'Pending',
        };
        return;
      }

      // Calculate delta vs. baseline
      let deltaFromBaseline: MetricComparisonRow['values'][string]['deltaFromBaseline'] = undefined;
      if (c.id !== baselineConfig.id && baselineVal !== null) {
        const delta = val - baselineVal;
        const percentDelta =
          baselineVal !== 0 ? (delta / Math.abs(baselineVal)) * 100 : undefined;

        let isFavorable: boolean | undefined = undefined;
        if (def.desirability === 'higher-is-better') {
          isFavorable = delta > 0 ? true : delta < 0 ? false : undefined;
        } else if (def.desirability === 'lower-is-better') {
          isFavorable = delta < 0 ? true : delta > 0 ? false : undefined;
        }

        let formattedDelta = '';
        if (def.id === 'growthPercentage') {
          formattedDelta = `${delta >= 0 ? '+' : ''}${delta.toFixed(1)}%`;
        } else if (modelId === 'study-productivity') {
          formattedDelta = `${delta >= 0 ? '+' : ''}${formatHours(delta, 1)}`;
        } else if (def.id === 'breakEvenCustomers') {
          formattedDelta = `${delta >= 0 ? '+' : ''}${formatNumber(delta)} units`;
        } else if (def.id === 'contributionMarginPercent') {
          formattedDelta = `${delta >= 0 ? '+' : ''}${delta.toFixed(1)}%`;
        } else {
          formattedDelta = formatINR(delta, { showSign: true, maximumFractionDigits: 0 });
        }

        deltaFromBaseline = {
          absoluteDelta: delta,
          formattedDelta,
          percentDelta: percentDelta !== undefined ? Math.round(percentDelta * 10) / 10 : undefined,
          isFavorable,
        };
      }

      const isBest =
        def.desirability !== 'neutral' &&
        bestVal !== null &&
        val === bestVal &&
        executedConfigs.length > 1;

      let changeDirection: 'positive' | 'negative' | 'neutral' = 'neutral';
      if (def.id === 'profit' || def.id === 'growthEarned') {
        changeDirection = val > 0 ? 'positive' : val < 0 ? 'negative' : 'neutral';
      }

      valuesMap[c.id] = {
        rawValue: val,
        formattedValue: def.format(val),
        isBest,
        changeDirection,
        deltaFromBaseline,
      };
    });

    return {
      id: def.id,
      label: def.label,
      desirability: def.desirability,
      values: valuesMap,
    };
  });
}

/**
 * Prepares chart data points across all configurations.
 * Handles different durations by taking the union of all timeline periods.
 */
export function prepareChartData(
  modelId: ComparisonModelId,
  configs: ComparisonConfig[]
): {
  timeSeriesData: ChartSeriesPoint[];
  businessPricingData: BusinessPricingBarPoint[];
} {
  const executedConfigs = configs.filter((c) => c.result !== null);

  if (modelId === 'business-pricing') {
    const businessPricingData: BusinessPricingBarPoint[] = executedConfigs.map((c) => {
      const revenue = getMetricValue(c, 'revenue') ?? 0;
      const variableCosts = getMetricValue(c, 'variableCosts') ?? 0;
      const fixedCosts = getMetricValue(c, 'fixedMonthlyCosts') ?? 0;
      const totalCosts = getMetricValue(c, 'totalCosts') ?? 0;
      const profit = getMetricValue(c, 'profit') ?? 0;

      return {
        configId: c.id,
        configName: c.name,
        color: c.color,
        revenue,
        variableCosts,
        fixedCosts,
        totalCosts,
        profit,
      };
    });

    return { timeSeriesData: [], businessPricingData };
  }

  // Compound Growth or Study & Productivity time series
  const periodsSet = new Set<number>();
  const configSeriesMap = new Map<string, Map<number, number>>();

  executedConfigs.forEach((c) => {
    const series = c.result?.series?.[0];
    if (!series) return;

    const dataMap = new Map<number, number>();
    series.dataPoints.forEach((pt) => {
      periodsSet.add(pt.period);
      const val = modelId === 'compound-growth' ? Number(pt.portfolioValue) : Number(pt.completedHours);
      if (Number.isFinite(val)) {
        dataMap.set(pt.period, val);
      }
    });

    configSeriesMap.set(c.id, dataMap);
  });

  const sortedPeriods = Array.from(periodsSet).sort((a, b) => a - b);

  const timeSeriesData: ChartSeriesPoint[] = sortedPeriods.map((period) => {
    const label =
      period === 0
        ? 'Start'
        : modelId === 'compound-growth'
        ? `Year ${period}`
        : `Week ${period}`;

    const pt: ChartSeriesPoint = {
      period,
      label,
    };

    executedConfigs.forEach((c) => {
      const dataMap = configSeriesMap.get(c.id);
      const val = dataMap?.get(period);
      if (val !== undefined) {
        pt[c.id] = val;
      }
    });

    return pt;
  });

  return { timeSeriesData, businessPricingData: [] };
}

/**
 * Generates deterministic comparison summaries highlighting trade-offs and key differentials.
 * All figures originate directly from actual engine outputs or user inputs.
 * Phrasing explicitly avoids guarantees or claiming universally optimal choices.
 */
export function generateComparisonSummary(
  modelId: ComparisonModelId,
  configs: ComparisonConfig[]
): ComparisonSummary | null {
  const executedConfigs = configs.filter((c) => c.result !== null);
  if (executedConfigs.length < 2) return null;

  const baselineConfig = configs[0];

  if (modelId === 'compound-growth') {
    let topConfig = executedConfigs[0];
    let maxVal = -Infinity;

    executedConfigs.forEach((c) => {
      const val = getMetricValue(c, 'finalValue') ?? -Infinity;
      if (val > maxVal) {
        maxVal = val;
        topConfig = c;
      }
    });

    const baselineVal = getMetricValue(baselineConfig, 'finalValue') ?? 0;
    const delta = maxVal - baselineVal;
    const percentDelta = baselineVal > 0 ? (delta / baselineVal) * 100 : undefined;

    const topContrib = getMetricValue(topConfig, 'totalContributions') ?? 0;
    const baseContrib = getMetricValue(baselineConfig, 'totalContributions') ?? 0;

    const headline = `${topConfig.name} projects the highest ending portfolio value of ${formatINR(maxVal, { maximumFractionDigits: 0 })}.`;
    const metricComparison =
      topConfig.id === baselineConfig.id
        ? `Baseline remains the strongest outcome among the evaluated configurations.`
        : `${topConfig.name} outperforms Baseline by ${formatINR(delta, { showSign: true, maximumFractionDigits: 0 })}${
            percentDelta !== undefined ? ` (+${percentDelta.toFixed(1)}%)` : ''
          }.`;

    let tradeoffAnalysis = '';
    if (topContrib > baseContrib) {
      const contribDiff = topContrib - baseContrib;
      tradeoffAnalysis = `Achieving this higher projection requires depositing ${formatINR(contribDiff, { maximumFractionDigits: 0 })} more in cumulative capital (${formatINR(topContrib)} vs ${formatINR(baseContrib)}).`;
    } else if (topContrib < baseContrib) {
      const contribDiff = baseContrib - topContrib;
      tradeoffAnalysis = `${topConfig.name} accomplishes this with ${formatINR(contribDiff, { maximumFractionDigits: 0 })} lower cumulative capital invested (${formatINR(topContrib)} vs ${formatINR(baseContrib)}), driven by a higher assumed annual growth rate or longer horizon.`;
    } else {
      tradeoffAnalysis = `Both configurations deposit equal capital (${formatINR(topContrib)}), with the variance driven entirely by rate or duration assumptions.`;
    }

    return {
      headline,
      topPerformerName: topConfig.name,
      metricComparison,
      tradeoffAnalysis,
    };
  }

  if (modelId === 'study-productivity') {
    let topConfig = executedConfigs[0];
    let maxHours = -Infinity;

    executedConfigs.forEach((c) => {
      const val = getMetricValue(c, 'expectedCompletedHours') ?? -Infinity;
      if (val > maxHours) {
        maxHours = val;
        topConfig = c;
      }
    });

    const baselineHours = getMetricValue(baselineConfig, 'expectedCompletedHours') ?? 0;
    const delta = maxHours - baselineHours;

    const topMissed = getMetricValue(topConfig, 'missedHours') ?? 0;
    const baseMissed = getMetricValue(baselineConfig, 'missedHours') ?? 0;

    const topDaily = Number(topConfig.inputs.dailyStudyHours || 4);
    const topDays = Number(topConfig.inputs.studyDaysPerWeek || 6);

    const headline = `${topConfig.name} accumulates the most focused study time at ${formatHours(maxHours, 1)}.`;
    const metricComparison =
      topConfig.id === baselineConfig.id
        ? `Baseline yields the highest cumulative focused study hours among the configured alternatives.`
        : `${topConfig.name} delivers ${delta >= 0 ? '+' : ''}${formatHours(delta, 1)} more expected study hours than Baseline.`;

    let tradeoffAnalysis = `This schedule commits to ${topDaily} hours/day across ${topDays} days/week.`;
    if (topMissed > baseMissed) {
      tradeoffAnalysis += ` Note that more ambitious planned hours lead to ${formatHours(topMissed - baseMissed, 1)} more estimated missed hours if adherence consistency does not improve.`;
    } else if (topMissed < baseMissed) {
      tradeoffAnalysis += ` This configuration also achieves better adherence efficiency, estimating ${formatHours(baseMissed - topMissed, 1)} fewer missed hours than Baseline.`;
    } else {
      tradeoffAnalysis += ` Both configurations estimate identical missed study time (${formatHours(topMissed, 1)}).`;
    }

    return {
      headline,
      topPerformerName: topConfig.name,
      metricComparison,
      tradeoffAnalysis,
    };
  }

  // Business Pricing
  let topConfig = executedConfigs[0];
  let maxProfit = -Infinity;
  let hasLoss = false;
  let hasUnachievableBreakEven = false;

  executedConfigs.forEach((c) => {
    const profit = getMetricValue(c, 'profit') ?? -Infinity;
    if (profit > maxProfit) {
      maxProfit = profit;
      topConfig = c;
    }
    if (profit < 0) hasLoss = true;

    const beMetric = c.result?.metrics.find((m) => m.id === 'breakEvenCustomers');
    if (beMetric?.value === 'Not Achievable') {
      hasUnachievableBreakEven = true;
    }
  });

  const baseProfit = getMetricValue(baselineConfig, 'profit') ?? 0;
  const delta = maxProfit - baseProfit;

  const headline =
    maxProfit < 0
      ? `${topConfig.name} incurs the lowest monthly net operating loss at ${formatINR(maxProfit, { showSign: true, maximumFractionDigits: 0 })}.`
      : `${topConfig.name} generates the highest monthly operating profit of ${formatINR(maxProfit, { showSign: true, maximumFractionDigits: 0 })}.`;

  const metricComparison =
    topConfig.id === baselineConfig.id
      ? `Baseline delivers the strongest monthly profit margin under current assumptions.`
      : `${topConfig.name} generates ${formatINR(delta, { showSign: true, maximumFractionDigits: 0 })} more operating profit than Baseline.`;

  const topPrice = Number(topConfig.inputs.sellingPrice || 500);
  const basePrice = Number(baselineConfig.inputs.sellingPrice || 500);
  let tradeoffAnalysis = '';
  if (topPrice > basePrice) {
    tradeoffAnalysis = `This configuration sets a higher unit price of ${formatINR(topPrice)} (vs ${formatINR(basePrice)} in Baseline), which improves unit margins but assumes customer demand remains robust.`;
  } else if (topPrice < basePrice) {
    tradeoffAnalysis = `This configuration uses lower pricing of ${formatINR(topPrice)} (vs ${formatINR(basePrice)} in Baseline) and relies on higher customer unit volume to drive profit.`;
  } else {
    tradeoffAnalysis = `Pricing is identical (${formatINR(topPrice)}); profitability differences are driven by variable fulfillment costs or fixed overhead absorption.`;
  }

  let riskNotice: string | undefined = undefined;
  if (hasUnachievableBreakEven && hasLoss) {
    riskNotice =
      'Warning: One or more configurations operate at a net operating loss, and have unit variable costs equal to or exceeding selling price making break-even impossible.';
  } else if (hasUnachievableBreakEven) {
    riskNotice =
      'Warning: One or more configurations have unit variable costs that equal or exceed the unit selling price, making break-even impossible.';
  } else if (hasLoss) {
    riskNotice =
      'Caution: One or more configurations operate at a monthly net operating loss at the specified customer volume.';
  }

  return {
    headline,
    topPerformerName: topConfig.name,
    metricComparison,
    tradeoffAnalysis,
    riskNotice,
  };
}
