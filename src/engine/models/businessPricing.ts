import {
  SimulationModel,
  ValidatedSimulationInput,
  RawModelOutput,
  SimulationMetric,
} from '@/types/simulation';

export const BUSINESS_PRICING_SCENARIO_ID = 'business-pricing';

/**
 * Formats a numeric value in a standard currency-neutral comma format.
 */
function formatNumber(num: number): string {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: Number.isInteger(num) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(num);
}

/**
 * Rounds a floating point number to 2 decimal places.
 */
function round2(num: number): number {
  return Math.round(num * 100) / 100;
}

/**
 * Pure calculation helper evaluating monthly unit economics and operating profit.
 * Intermediate calculations retain exact unrounded floating point precision.
 */
export function calculateBusinessPricing(
  sellingPrice: number,
  customersPerMonth: number,
  variableCostPerUnit: number,
  fixedMonthlyCosts: number,
  demandAdjustmentPercent: number = 0
): {
  effectiveCustomers: number;
  revenue: number;
  variableCosts: number;
  totalCosts: number;
  profit: number;
  contributionPerUnit: number;
  contributionMarginPercent: number;
  breakEvenCustomers: number | null;
  isBreakEvenAchievable: boolean;
} {
  // 1. User-specified demand adjustment
  let effectiveCustomers = customersPerMonth;
  if (demandAdjustmentPercent !== 0) {
    const adjusted = customersPerMonth * (1 + demandAdjustmentPercent / 100);
    effectiveCustomers = Math.max(0, Math.round(adjusted));
  }

  // 2. Revenue and cost calculations
  const revenue = sellingPrice * effectiveCustomers;
  const variableCosts = variableCostPerUnit * effectiveCustomers;
  const totalCosts = variableCosts + fixedMonthlyCosts;
  const profit = revenue - totalCosts;

  // 3. Unit economics & contribution margin
  const contributionPerUnit = sellingPrice - variableCostPerUnit;
  const contributionMarginPercent =
    sellingPrice > 0 ? (contributionPerUnit / sellingPrice) * 100 : 0;

  // 4. Break-even volume calculation
  // Break-even is mathematically impossible if contribution per unit is <= 0 (selling at a loss or at cost)
  let breakEvenCustomers: number | null = null;
  let isBreakEvenAchievable = false;

  if (contributionPerUnit > 0) {
    isBreakEvenAchievable = true;
    if (fixedMonthlyCosts === 0) {
      breakEvenCustomers = 0;
    } else {
      breakEvenCustomers = Math.ceil(fixedMonthlyCosts / contributionPerUnit);
    }
  }

  return {
    effectiveCustomers,
    revenue,
    variableCosts,
    totalCosts,
    profit,
    contributionPerUnit,
    contributionMarginPercent,
    breakEvenCustomers,
    isBreakEvenAchievable,
  };
}

/**
 * Business Pricing Simulation Model
 *
 * Evaluates monthly unit economics, operating cost structures, contribution margins,
 * and break-even customer volume under static or elasticity-adjusted assumptions.
 */
export const businessPricingModel: SimulationModel = {
  id: BUSINESS_PRICING_SCENARIO_ID,
  name: 'Business Pricing',
  description:
    'Explore how product price, customer volume, variable costs and fixed overhead affect monthly revenue, margins and operating profit.',
  variables: [
    {
      id: 'sellingPrice',
      label: 'Selling Price per Unit',
      type: 'number',
      required: false,
      defaultValue: 500,
      min: 0,
      exclusiveMin: true,
      max: 100_000_000,
      step: 10,
      unit: 'INR',
      description: 'Retail selling price or subscription fee per customer unit',
      aliases: ['selling_price', 'price', 'productPrice', 'unitPrice'],
    },
    {
      id: 'customersPerMonth',
      label: 'Expected Units Sold / Month',
      type: 'number',
      required: false,
      defaultValue: 100,
      min: 0,
      max: 10_000_000,
      step: 5,
      unit: 'Units',
      description: 'Expected number of customer orders or active units sold monthly',
      aliases: ['customers_per_month', 'customers', 'unitsSold', 'volume', 'numberOfCustomers'],
    },
    {
      id: 'variableCostPerUnit',
      label: 'Variable Cost per Unit',
      type: 'number',
      required: false,
      defaultValue: 200,
      min: 0,
      max: 100_000_000,
      step: 10,
      unit: 'INR',
      description: 'Direct production, packaging, payment processing, or fulfillment cost per unit sold',
      aliases: ['variable_cost_per_unit', 'variableCost', 'unitCost'],
    },
    {
      id: 'fixedMonthlyCosts',
      label: 'Monthly Fixed Costs',
      type: 'number',
      required: false,
      defaultValue: 15000,
      min: 0,
      max: 1_000_000_000,
      step: 500,
      unit: 'INR',
      description: 'Monthly recurring overhead, salaries, software, rent, and administrative costs',
      aliases: ['fixed_monthly_costs', 'fixedCosts', 'fixedCost', 'overhead'],
    },
    {
      id: 'demandAdjustmentPercent',
      label: 'Expected Demand Adjustment (%)',
      type: 'number',
      required: false,
      defaultValue: 0,
      min: -100,
      max: 100,
      step: 1,
      unit: '%',
      description: 'User-specified percentage adjustment to baseline monthly customer volume (0% = unchanged)',
      aliases: [
        'demand_adjustment_percent',
        'demandAdjustment',
        'demandResponsePercent',
        'demand_response_percent',
        'demandResponse',
        'elasticity',
      ],
    },
  ],
  assumptions: [
    'Evaluates a single-month operational snapshot under stationary customer demand.',
    'Customer count directly corresponds to total billable units delivered per month.',
    'Selling price and unit variable costs remain constant across all units sold.',
    'Monthly fixed overhead remains static within the evaluated operational volume tier.',
    'Income taxes, financing interest, asset depreciation, and working capital lag are excluded.',
    'Demand adjustment is a user-specified percentage modification to baseline customer volume, not an automated prediction or price elasticity calculation.',
  ],
  limitations: [
    'Static single-month model; does not fabricate artificial multi-year time-series projections.',
    'Does not simulate dynamic competitor price reactions, market saturation, price elasticity, or seasonality cycles.',
    'Excludes minimum order quantities, tiered supplier volume discounts, or shipping surcharges.',
    'Illustrative unit economics model only; does not substitute for an audited financial statement.',
  ],
  execute: (inputs: ValidatedSimulationInput): RawModelOutput => {
    // 1. Resolve and typecast input variables
    const sellingPrice = Number(
      inputs.sellingPrice ??
        inputs.selling_price ??
        inputs.price ??
        inputs.productPrice ??
        inputs.unitPrice ??
        500
    );
    const customersPerMonth = Number(
      inputs.customersPerMonth ??
        inputs.customers_per_month ??
        inputs.customers ??
        inputs.unitsSold ??
        inputs.volume ??
        inputs.numberOfCustomers ??
        100
    );
    const variableCostPerUnit = Number(
      inputs.variableCostPerUnit ??
        inputs.variable_cost_per_unit ??
        inputs.variableCost ??
        inputs.unitCost ??
        200
    );
    const fixedMonthlyCosts = Number(
      inputs.fixedMonthlyCosts ??
        inputs.fixed_monthly_costs ??
        inputs.fixedCosts ??
        inputs.fixedCost ??
        inputs.overhead ??
        15000
    );
    const demandAdjustmentPercent = Number(
      inputs.demandAdjustmentPercent ??
        inputs.demand_adjustment_percent ??
        inputs.demandAdjustment ??
        inputs.demandResponsePercent ??
        inputs.demand_response_percent ??
        inputs.demandResponse ??
        inputs.elasticity ??
        0
    );

    // 2. Numerical defensive safeguards
    if (!Number.isFinite(sellingPrice) || sellingPrice <= 0) {
      throw new Error(`Selling price must be a finite positive number (> 0). Received: ${sellingPrice}`);
    }
    if (
      !Number.isFinite(customersPerMonth) ||
      !Number.isInteger(customersPerMonth) ||
      customersPerMonth < 0
    ) {
      throw new Error(
        `Customers per month must be a non-negative integer (>= 0). Received: ${customersPerMonth}`
      );
    }
    if (!Number.isFinite(variableCostPerUnit) || variableCostPerUnit < 0) {
      throw new Error(
        `Variable cost per unit must be a non-negative finite number (>= 0). Received: ${variableCostPerUnit}`
      );
    }
    if (!Number.isFinite(fixedMonthlyCosts) || fixedMonthlyCosts < 0) {
      throw new Error(
        `Fixed monthly costs must be a non-negative finite number (>= 0). Received: ${fixedMonthlyCosts}`
      );
    }
    if (
      !Number.isFinite(demandAdjustmentPercent) ||
      demandAdjustmentPercent < -100 ||
      demandAdjustmentPercent > 100
    ) {
      throw new Error(
        `Demand adjustment percent must be between -100% and 100%. Received: ${demandAdjustmentPercent}`
      );
    }

    // 3. Mathematical calculation
    const calc = calculateBusinessPricing(
      sellingPrice,
      customersPerMonth,
      variableCostPerUnit,
      fixedMonthlyCosts,
      demandAdjustmentPercent
    );

    // 4. Standardized metrics (currency-neutral numbers and strings)
    const metrics: SimulationMetric[] = [
      {
        id: 'profit',
        label: 'Estimated Monthly Profit / Loss',
        value: round2(calc.profit),
        formattedValue: `${calc.profit >= 0 ? '+' : ''}${formatNumber(round2(calc.profit))}`,
        changeDirection: calc.profit > 0 ? 'positive' : calc.profit < 0 ? 'negative' : 'neutral',
        description: 'Estimated net operating earnings remaining after deducting all variable and fixed expenses.',
      },
      {
        id: 'revenue',
        label: 'Monthly Revenue',
        value: round2(calc.revenue),
        formattedValue: formatNumber(round2(calc.revenue)),
        description: 'Total top-line gross receipts generated from customer unit sales.',
      },
      {
        id: 'totalCosts',
        label: 'Total Monthly Costs',
        value: round2(calc.totalCosts),
        formattedValue: formatNumber(round2(calc.totalCosts)),
        description: 'Sum of all variable product costs and fixed operating overhead.',
      },
      {
        id: 'variableCosts',
        label: 'Total Variable Costs',
        value: round2(calc.variableCosts),
        formattedValue: formatNumber(round2(calc.variableCosts)),
        description: 'Aggregate direct costs that vary directly with customer sales volume.',
      },
      {
        id: 'fixedMonthlyCosts',
        label: 'Fixed Monthly Costs',
        value: fixedMonthlyCosts,
        formattedValue: formatNumber(fixedMonthlyCosts),
        description: 'Recurring operating expenses that remain constant regardless of monthly volume.',
      },
      {
        id: 'contributionPerUnit',
        label: 'Contribution per Unit',
        value: round2(calc.contributionPerUnit),
        formattedValue: `${calc.contributionPerUnit >= 0 ? '+' : ''}${formatNumber(round2(calc.contributionPerUnit))}`,
        changeDirection: calc.contributionPerUnit > 0 ? 'positive' : calc.contributionPerUnit < 0 ? 'negative' : 'neutral',
        description:
          calc.contributionPerUnit >= 0
            ? 'Gross margin earned on each individual unit sold to absorb fixed overhead.'
            : 'Warning: Unit variable cost exceeds selling price, producing a direct cash loss per unit sold.',
      },
      {
        id: 'contributionMarginPercent',
        label: 'Contribution Margin',
        value: round2(calc.contributionMarginPercent),
        formattedValue: `${round2(calc.contributionMarginPercent)}%`,
        unit: '%',
        changeDirection: calc.contributionMarginPercent > 0 ? 'positive' : calc.contributionMarginPercent < 0 ? 'negative' : 'neutral',
        description: 'Percentage of revenue contributing to covering fixed costs and net operating profit.',
      },
      {
        id: 'breakEvenCustomers',
        label: 'Break-Even Sales Volume',
        value: calc.isBreakEvenAchievable && calc.breakEvenCustomers !== null ? calc.breakEvenCustomers : 'Not Achievable',
        formattedValue:
          calc.isBreakEvenAchievable && calc.breakEvenCustomers !== null
            ? `${formatNumber(calc.breakEvenCustomers)} units`
            : 'Not Achievable',
        unit: 'units',
        changeDirection: calc.isBreakEvenAchievable ? 'neutral' : 'negative',
        description: calc.isBreakEvenAchievable
          ? 'Minimum monthly sales volume required to achieve zero net operating loss.'
          : 'Break-even cannot be achieved because unit variable cost exceeds or equals unit selling price.',
      },
      {
        id: 'effectiveCustomers',
        label: 'Effective Sales Volume',
        value: calc.effectiveCustomers,
        formattedValue: `${formatNumber(calc.effectiveCustomers)} units`,
        unit: 'units',
        description: 'Adjusted customer unit sales evaluated after applying sensitivity factors.',
      },
    ];

    // Single-month snapshot: No artificial time-series is fabricated
    return {
      metrics,
      series: [],
      assumptions: [
        'Single-month operational snapshot. Time series is omitted to avoid fabricating artificial multi-period forecasts.',
        calc.contributionPerUnit <= 0
          ? 'Notice: Unit variable cost exceeds or equals selling price; unit economics generate a loss per sale.'
          : 'Unit variable contribution is positive and contributes towards amortizing fixed overhead.',
      ],
      limitations: [
        'Single-month evaluation does not model seasonal cash-flow fluctuations or inventory holding lags.',
      ],
    };
  },
};
