// RealityCheck Serverless Function - Pre-bundled standalone ESM

var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// src/engine/core/registry.ts
var ModelRegistry, modelRegistry, registerModel, unregisterModel, getModel, hasModel, getRegisteredModelIds, clearRegistry;
var init_registry = __esm({
  "src/engine/core/registry.ts"() {
    ModelRegistry = class {
      models = /* @__PURE__ */ new Map();
      /**
       * Registers a simulation model in the engine.
       * Throws an error if the model or its ID is invalid.
       */
      registerModel(model) {
        if (!model || typeof model !== "object") {
          throw new Error("Cannot register invalid model: model must be an object.");
        }
        if (!model.id || typeof model.id !== "string") {
          throw new Error('Cannot register model: model must possess a non-empty string "id".');
        }
        if (typeof model.execute !== "function") {
          throw new Error(`Cannot register model "${model.id}": execute must be a function.`);
        }
        this.models.set(model.id, model);
      }
      /**
       * Unregisters a simulation model by its ID.
       * Returns true if a model was removed, false otherwise.
       */
      unregisterModel(id) {
        return this.models.delete(id);
      }
      /**
       * Retrieves a registered simulation model by its ID.
       */
      getModel(id) {
        return this.models.get(id);
      }
      /**
       * Checks whether a model is currently registered.
       */
      hasModel(id) {
        return this.models.has(id);
      }
      /**
       * Returns an array of all registered model IDs.
       */
      getRegisteredModelIds() {
        return Array.from(this.models.keys());
      }
      /**
       * Clears all registered models from the registry.
       */
      clearRegistry() {
        this.models.clear();
      }
    };
    modelRegistry = new ModelRegistry();
    registerModel = (model) => modelRegistry.registerModel(model);
    unregisterModel = (id) => modelRegistry.unregisterModel(id);
    getModel = (id) => modelRegistry.getModel(id);
    hasModel = (id) => modelRegistry.hasModel(id);
    getRegisteredModelIds = () => modelRegistry.getRegisteredModelIds();
    clearRegistry = () => modelRegistry.clearRegistry();
  }
});

// src/engine/models/compoundGrowth.ts
function formatNumber(num) {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: Number.isInteger(num) ? 0 : 2,
    maximumFractionDigits: 2
  }).format(num);
}
function round2(num) {
  return Math.round(num * 100) / 100;
}
function calculateCompoundGrowthPoint(initialAmount, monthlyContribution, monthlyRate, months) {
  if (months === 0) {
    return {
      portfolioValue: initialAmount,
      cumulativeContributions: initialAmount,
      cumulativeGrowth: 0
    };
  }
  const initialFutureValue = initialAmount * Math.pow(1 + monthlyRate, months);
  let contributionFutureValue;
  if (Math.abs(monthlyRate) < 1e-12) {
    contributionFutureValue = monthlyContribution * months;
  } else {
    contributionFutureValue = monthlyContribution * ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate);
  }
  const portfolioValue = initialFutureValue + contributionFutureValue;
  const cumulativeContributions = initialAmount + monthlyContribution * months;
  const cumulativeGrowth = portfolioValue - cumulativeContributions;
  return {
    portfolioValue,
    cumulativeContributions,
    cumulativeGrowth
  };
}
var COMPOUND_GROWTH_SCENARIO_ID, compoundGrowthModel;
var init_compoundGrowth = __esm({
  "src/engine/models/compoundGrowth.ts"() {
    COMPOUND_GROWTH_SCENARIO_ID = "compound-growth";
    compoundGrowthModel = {
      id: COMPOUND_GROWTH_SCENARIO_ID,
      name: "Compound Growth",
      description: "Calculate how an initial amount and recurring monthly contributions grow over time with compound interest.",
      variables: [
        {
          id: "initialAmount",
          label: "Initial Amount",
          type: "number",
          required: false,
          defaultValue: 1e4,
          min: 0,
          max: 1e9,
          step: 1e3,
          description: "Starting principal balance invested at inception",
          aliases: ["initial_amount", "startingAmount", "principal"]
        },
        {
          id: "monthlyContribution",
          label: "Monthly Contribution",
          type: "number",
          required: false,
          defaultValue: 2e3,
          min: 0,
          max: 1e8,
          step: 100,
          description: "Recurring deposit added at the end of each month",
          aliases: ["monthly_contribution", "monthlyDeposit", "contribution"]
        },
        {
          id: "annualGrowthRate",
          label: "Annual Growth Rate (%)",
          type: "number",
          required: false,
          defaultValue: 8,
          min: -100,
          exclusiveMin: true,
          max: 1e3,
          step: 0.5,
          unit: "%",
          description: "Assumed constant annual percentage growth rate",
          aliases: ["annual_growth_rate", "growthRate", "annualRate"]
        },
        {
          id: "duration",
          label: "Duration (years)",
          type: "number",
          required: false,
          defaultValue: 10,
          min: 0,
          exclusiveMin: true,
          max: 100,
          step: 1,
          unit: "years",
          description: "Total investment time horizon in years",
          aliases: ["durationYears", "duration_years", "years"]
        }
      ],
      assumptions: [
        "Annual growth rate is assumed to remain constant across all periods.",
        "Growth is compounded monthly using an effective monthly rate: monthlyRate = (1 + annualRate)^(1/12) - 1.",
        "Monthly contributions are deposited at the end of each monthly period.",
        "Contributions remain constant throughout the entire investment duration.",
        "Taxes, transaction fees, brokerage charges, and inflation are excluded.",
        "Actual investment returns vary over time and are not guaranteed."
      ],
      limitations: [
        "Purely deterministic calculation; does not simulate market volatility, drawdowns, or sequence-of-returns risk.",
        "Does not adjust for inflation-adjusted purchasing power (real vs. nominal returns).",
        "Does not account for tax liabilities, dividend withholding, or capital gains consequences.",
        "Illustrative mathematical model only; does not represent a financial prediction or investment advice."
      ],
      execute: (inputs) => {
        const initialAmount = Number(
          inputs.initialAmount ?? inputs.initial_amount ?? 1e4
        );
        const monthlyContribution = Number(
          inputs.monthlyContribution ?? inputs.monthly_contribution ?? 2e3
        );
        const annualGrowthRate = Number(
          inputs.annualGrowthRate ?? inputs.annual_growth_rate ?? 8
        );
        const durationYears = Number(
          inputs.duration ?? inputs.durationYears ?? inputs.duration_years ?? 10
        );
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
        const annualRate = annualGrowthRate / 100;
        const monthlyRate = Math.pow(1 + annualRate, 1 / 12) - 1;
        const totalMonths = Math.round(durationYears * 12);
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
        const metrics = [
          {
            id: "finalValue",
            label: "Final Projected Value",
            value: round2(finalValue),
            formattedValue: formatNumber(round2(finalValue)),
            changeDirection: growthEarned > 0 ? "positive" : growthEarned < 0 ? "negative" : "neutral",
            description: "Estimated portfolio value at the end of the investment duration under specified assumptions."
          },
          {
            id: "initialAmount",
            label: "Initial Amount",
            value: initialAmount,
            formattedValue: formatNumber(initialAmount),
            description: "Starting principal invested at inception."
          },
          {
            id: "totalMonthlyContributions",
            label: "Total Monthly Contributions",
            value: totalMonthlyContributions,
            formattedValue: formatNumber(totalMonthlyContributions),
            description: "Sum of all recurring monthly deposits made over the duration."
          },
          {
            id: "totalContributions",
            label: "Total Contributions",
            value: totalContributions,
            formattedValue: formatNumber(totalContributions),
            description: "Total cumulative capital deposited (initial amount + all monthly contributions)."
          },
          {
            id: "growthEarned",
            label: "Projected Growth Earned",
            value: round2(growthEarned),
            formattedValue: `${growthEarned >= 0 ? "+" : ""}${formatNumber(round2(growthEarned))}`,
            changeDirection: growthEarned > 0 ? "positive" : growthEarned < 0 ? "negative" : "neutral",
            description: "Net return generated through compound interest above cumulative capital invested."
          },
          {
            id: "annualGrowthRate",
            label: "Effective Annual Growth Rate",
            value: annualGrowthRate,
            formattedValue: `${annualGrowthRate}%`,
            unit: "%",
            changeDirection: annualGrowthRate > 0 ? "positive" : annualGrowthRate < 0 ? "negative" : "neutral",
            description: "Assumed constant annualized compound growth rate."
          },
          {
            id: "durationYears",
            label: "Investment Duration",
            value: durationYears,
            formattedValue: `${durationYears} ${durationYears === 1 ? "Year" : "Years"}`,
            unit: "years",
            description: "Total time horizon of the investment projection."
          }
        ];
        const dataPoints = [];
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
            label: year === 0 ? "Start" : `Year ${year}`,
            portfolioValue: round2(pt.portfolioValue),
            cumulativeContributions: round2(pt.cumulativeContributions),
            cumulativeGrowth: round2(pt.cumulativeGrowth)
          });
        }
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
            cumulativeGrowth: round2(pt.cumulativeGrowth)
          });
        }
        const series = [
          {
            id: "portfolio-trajectory",
            label: "Portfolio Growth Trajectory",
            dataPoints
          }
        ];
        return {
          metrics,
          series,
          assumptions: [
            "End-of-month contribution timing applied: interest accrues starting the following period."
          ],
          limitations: [
            "Investment returns are strictly hypothetical and do not reflect real market performance."
          ]
        };
      }
    };
  }
});

// src/engine/models/studyProductivity.ts
function round22(num) {
  return Math.round(num * 100) / 100;
}
function calculateStudyProductivity(dailyStudyHours, studyDaysPerWeek, consistencyRate, durationWeeks) {
  const plannedWeeklyHours = dailyStudyHours * studyDaysPerWeek;
  const consistencyFraction = consistencyRate / 100;
  const expectedWeeklyHours = plannedWeeklyHours * consistencyFraction;
  const totalPlannedHours = plannedWeeklyHours * durationWeeks;
  const expectedCompletedHours = expectedWeeklyHours * durationWeeks;
  const missedHours = Math.max(0, totalPlannedHours - expectedCompletedHours);
  const plannedStudyDays = studyDaysPerWeek * durationWeeks;
  const expectedCompletedStudyDays = studyDaysPerWeek * consistencyFraction * durationWeeks;
  return {
    plannedWeeklyHours,
    expectedWeeklyHours,
    totalPlannedHours,
    expectedCompletedHours,
    missedHours,
    plannedStudyDays,
    expectedCompletedStudyDays
  };
}
var STUDY_PRODUCTIVITY_SCENARIO_ID, studyProductivityModel;
var init_studyProductivity = __esm({
  "src/engine/models/studyProductivity.ts"() {
    STUDY_PRODUCTIVITY_SCENARIO_ID = "study-productivity";
    studyProductivityModel = {
      id: STUDY_PRODUCTIVITY_SCENARIO_ID,
      name: "Study & Productivity",
      description: "Explore how planned daily study hours, active weekly days and schedule consistency affect accumulated focused study time.",
      variables: [
        {
          id: "dailyStudyHours",
          label: "Daily Study Hours",
          type: "number",
          required: false,
          defaultValue: 4,
          min: 0,
          exclusiveMin: true,
          max: 16,
          step: 0.5,
          unit: "Hours/day",
          description: "Planned focused study hours per available day (0.5 to 16 hours)",
          aliases: ["daily_study_hours", "dailyHours", "hoursPerDay", "studyHours"]
        },
        {
          id: "studyDaysPerWeek",
          label: "Study Days per Week",
          type: "number",
          required: false,
          defaultValue: 6,
          min: 1,
          max: 7,
          step: 1,
          unit: "Days/week",
          description: "Dedicated study days committed each week (integer 1 to 7)",
          aliases: ["study_days_per_week", "studyDays", "daysPerWeek", "availableDays"]
        },
        {
          id: "consistencyRate",
          label: "Consistency Rate (%)",
          type: "number",
          required: false,
          defaultValue: 80,
          min: 0,
          max: 100,
          step: 1,
          unit: "%",
          description: "Assumed percentage of scheduled study time successfully completed",
          aliases: ["consistency_rate", "consistency", "adherence", "consistencyAssumption"]
        },
        {
          id: "durationWeeks",
          label: "Duration (Weeks)",
          type: "number",
          required: false,
          defaultValue: 12,
          min: 1,
          max: 520,
          step: 1,
          unit: "Weeks",
          description: "Projection timeframe in weeks (1 to 520 weeks)",
          aliases: ["duration_weeks", "duration", "weeks"]
        }
      ],
      assumptions: [
        "Daily planned study hours are assumed to remain constant across all active study days.",
        "Available study days per week remain uniform throughout the projection timeframe.",
        "Consistency rate reflects an average adherence percentage accounting for routine interruptions and rest days.",
        "Expected hours represent a linear mathematical projection under the chosen consistency rate."
      ],
      limitations: [
        "The model does not measure deep focus quality, retention, understanding, or cognitive difficulty.",
        "Does not predict academic performance, examination percentiles, grades, or competitive rankings.",
        "Real-world productivity may vary nonlinearly due to fatigue, illness, exam stress, or schedule disruptions.",
        "Illustrative workload projection only; not educational or cognitive advice."
      ],
      execute: (inputs) => {
        const dailyStudyHours = Number(
          inputs.dailyStudyHours ?? inputs.daily_study_hours ?? inputs.dailyHours ?? inputs.hoursPerDay ?? 4
        );
        const studyDaysPerWeek = Number(
          inputs.studyDaysPerWeek ?? inputs.study_days_per_week ?? inputs.studyDays ?? inputs.daysPerWeek ?? 6
        );
        const consistencyRate = Number(
          inputs.consistencyRate ?? inputs.consistency_rate ?? inputs.consistency ?? inputs.adherence ?? 80
        );
        const durationWeeks = Number(
          inputs.durationWeeks ?? inputs.duration_weeks ?? inputs.duration ?? inputs.weeks ?? 12
        );
        if (!Number.isFinite(dailyStudyHours) || dailyStudyHours <= 0 || dailyStudyHours > 16) {
          throw new Error(
            `Daily study hours must be a finite number greater than 0 and at most 16. Received: ${dailyStudyHours}`
          );
        }
        if (!Number.isFinite(studyDaysPerWeek) || !Number.isInteger(studyDaysPerWeek) || studyDaysPerWeek < 1 || studyDaysPerWeek > 7) {
          throw new Error(
            `Study days per week must be an integer between 1 and 7. Received: ${studyDaysPerWeek}`
          );
        }
        if (!Number.isFinite(consistencyRate) || consistencyRate < 0 || consistencyRate > 100) {
          throw new Error(
            `Consistency rate must be between 0 and 100 inclusive. Received: ${consistencyRate}`
          );
        }
        if (!Number.isFinite(durationWeeks) || !Number.isInteger(durationWeeks) || durationWeeks < 1 || durationWeeks > 520) {
          throw new Error(
            `Duration must be a positive integer between 1 and 520 weeks. Received: ${durationWeeks}`
          );
        }
        const calc = calculateStudyProductivity(
          dailyStudyHours,
          studyDaysPerWeek,
          consistencyRate,
          durationWeeks
        );
        const metrics = [
          {
            id: "expectedCompletedHours",
            label: "Expected Completed Hours",
            value: round22(calc.expectedCompletedHours),
            formattedValue: `${round22(calc.expectedCompletedHours)} hrs`,
            unit: "hrs",
            changeDirection: calc.expectedCompletedHours > 0 ? "positive" : "neutral",
            description: "Projected cumulative focused study hours completed under consistency assumptions."
          },
          {
            id: "totalPlannedHours",
            label: "Total Planned Hours",
            value: round22(calc.totalPlannedHours),
            formattedValue: `${round22(calc.totalPlannedHours)} hrs`,
            unit: "hrs",
            description: "Total scheduled study hours assuming 100% adherence without interruptions."
          },
          {
            id: "missedHours",
            label: "Estimated Missed Hours",
            value: round22(calc.missedHours),
            formattedValue: `${round22(calc.missedHours)} hrs`,
            unit: "hrs",
            changeDirection: calc.missedHours > 0 ? "negative" : "neutral",
            description: "Estimated uncompleted hours due to the consistency adjustment."
          },
          {
            id: "expectedWeeklyHours",
            label: "Effective Weekly Hours",
            value: round22(calc.expectedWeeklyHours),
            formattedValue: `${round22(calc.expectedWeeklyHours)} hrs/wk`,
            unit: "hrs/wk",
            changeDirection: "neutral",
            description: "Average expected productive hours completed per week."
          },
          {
            id: "plannedWeeklyHours",
            label: "Planned Weekly Hours",
            value: round22(calc.plannedWeeklyHours),
            formattedValue: `${round22(calc.plannedWeeklyHours)} hrs/wk`,
            unit: "hrs/wk",
            description: "Target planned hours scheduled each week."
          },
          {
            id: "expectedCompletedStudyDays",
            label: "Expected Active Days",
            value: round22(calc.expectedCompletedStudyDays),
            formattedValue: `${round22(calc.expectedCompletedStudyDays)} days`,
            unit: "days",
            description: "Expected equivalent full study sessions completed across the horizon."
          },
          {
            id: "plannedStudyDays",
            label: "Total Planned Days",
            value: calc.plannedStudyDays,
            formattedValue: `${calc.plannedStudyDays} days`,
            unit: "days",
            description: "Total number of scheduled study days committed across the timeframe."
          },
          {
            id: "consistencyRate",
            label: "Consistency Rate",
            value: consistencyRate,
            formattedValue: `${consistencyRate}%`,
            unit: "%",
            changeDirection: consistencyRate >= 80 ? "positive" : consistencyRate >= 50 ? "neutral" : "negative",
            description: "Selected adherence consistency assumption."
          },
          {
            id: "durationWeeks",
            label: "Projection Duration",
            value: durationWeeks,
            formattedValue: `${durationWeeks} ${durationWeeks === 1 ? "Week" : "Weeks"}`,
            unit: "weeks",
            description: "Total timeline horizon for the study accumulation projection."
          }
        ];
        const dataPoints = [];
        for (let week = 0; week <= durationWeeks; week++) {
          const planned = calc.plannedWeeklyHours * week;
          const completed = calc.expectedWeeklyHours * week;
          const missed = Math.max(0, planned - completed);
          dataPoints.push({
            period: week,
            label: week === 0 ? "Start" : `Week ${week}`,
            plannedHours: round22(planned),
            completedHours: round22(completed),
            missedHours: round22(missed)
          });
        }
        const series = [
          {
            id: "study-trajectory",
            label: "Study Hours Accumulation",
            unit: "hrs",
            dataPoints
          }
        ];
        return {
          metrics,
          series,
          assumptions: [
            "Linear accumulation of study hours without fatigue degradation or compounding knowledge curve."
          ],
          limitations: [
            "Does not predict examination scores, academic certification, or skill mastery grade."
          ]
        };
      }
    };
  }
});

// src/engine/models/businessPricing.ts
function formatNumber2(num) {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: Number.isInteger(num) ? 0 : 2,
    maximumFractionDigits: 2
  }).format(num);
}
function round23(num) {
  return Math.round(num * 100) / 100;
}
function calculateBusinessPricing(sellingPrice, customersPerMonth, variableCostPerUnit, fixedMonthlyCosts, demandAdjustmentPercent = 0) {
  let effectiveCustomers = customersPerMonth;
  if (demandAdjustmentPercent !== 0) {
    const adjusted = customersPerMonth * (1 + demandAdjustmentPercent / 100);
    effectiveCustomers = Math.max(0, Math.round(adjusted));
  }
  const revenue = sellingPrice * effectiveCustomers;
  const variableCosts = variableCostPerUnit * effectiveCustomers;
  const totalCosts = variableCosts + fixedMonthlyCosts;
  const profit = revenue - totalCosts;
  const contributionPerUnit = sellingPrice - variableCostPerUnit;
  const contributionMarginPercent = sellingPrice > 0 ? contributionPerUnit / sellingPrice * 100 : 0;
  let breakEvenCustomers = null;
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
    isBreakEvenAchievable
  };
}
var BUSINESS_PRICING_SCENARIO_ID, businessPricingModel;
var init_businessPricing = __esm({
  "src/engine/models/businessPricing.ts"() {
    BUSINESS_PRICING_SCENARIO_ID = "business-pricing";
    businessPricingModel = {
      id: BUSINESS_PRICING_SCENARIO_ID,
      name: "Business Pricing",
      description: "Explore how product price, customer volume, variable costs and fixed overhead affect monthly revenue, margins and operating profit.",
      variables: [
        {
          id: "sellingPrice",
          label: "Selling Price per Unit",
          type: "number",
          required: false,
          defaultValue: 500,
          min: 0,
          exclusiveMin: true,
          max: 1e8,
          step: 10,
          unit: "INR",
          description: "Retail selling price or subscription fee per customer unit",
          aliases: ["selling_price", "price", "productPrice", "unitPrice"]
        },
        {
          id: "customersPerMonth",
          label: "Expected Units Sold / Month",
          type: "number",
          required: false,
          defaultValue: 100,
          min: 0,
          max: 1e7,
          step: 5,
          unit: "Units",
          description: "Expected number of customer orders or active units sold monthly",
          aliases: ["customers_per_month", "customers", "unitsSold", "volume", "numberOfCustomers"]
        },
        {
          id: "variableCostPerUnit",
          label: "Variable Cost per Unit",
          type: "number",
          required: false,
          defaultValue: 200,
          min: 0,
          max: 1e8,
          step: 10,
          unit: "INR",
          description: "Direct production, packaging, payment processing, or fulfillment cost per unit sold",
          aliases: ["variable_cost_per_unit", "variableCost", "unitCost"]
        },
        {
          id: "fixedMonthlyCosts",
          label: "Monthly Fixed Costs",
          type: "number",
          required: false,
          defaultValue: 15e3,
          min: 0,
          max: 1e9,
          step: 500,
          unit: "INR",
          description: "Monthly recurring overhead, salaries, software, rent, and administrative costs",
          aliases: ["fixed_monthly_costs", "fixedCosts", "fixedCost", "overhead"]
        },
        {
          id: "demandAdjustmentPercent",
          label: "Expected Demand Adjustment (%)",
          type: "number",
          required: false,
          defaultValue: 0,
          min: -100,
          max: 100,
          step: 1,
          unit: "%",
          description: "User-specified percentage adjustment to baseline monthly customer volume (0% = unchanged)",
          aliases: [
            "demand_adjustment_percent",
            "demandAdjustment",
            "demandResponsePercent",
            "demand_response_percent",
            "demandResponse",
            "elasticity"
          ]
        }
      ],
      assumptions: [
        "Evaluates a single-month operational snapshot under stationary customer demand.",
        "Customer count directly corresponds to total billable units delivered per month.",
        "Selling price and unit variable costs remain constant across all units sold.",
        "Monthly fixed overhead remains static within the evaluated operational volume tier.",
        "Income taxes, financing interest, asset depreciation, and working capital lag are excluded.",
        "Demand adjustment is a user-specified percentage modification to baseline customer volume, not an automated prediction or price elasticity calculation."
      ],
      limitations: [
        "Static single-month model; does not fabricate artificial multi-year time-series projections.",
        "Does not simulate dynamic competitor price reactions, market saturation, price elasticity, or seasonality cycles.",
        "Excludes minimum order quantities, tiered supplier volume discounts, or shipping surcharges.",
        "Illustrative unit economics model only; does not substitute for an audited financial statement."
      ],
      execute: (inputs) => {
        const sellingPrice = Number(
          inputs.sellingPrice ?? inputs.selling_price ?? inputs.price ?? inputs.productPrice ?? inputs.unitPrice ?? 500
        );
        const customersPerMonth = Number(
          inputs.customersPerMonth ?? inputs.customers_per_month ?? inputs.customers ?? inputs.unitsSold ?? inputs.volume ?? inputs.numberOfCustomers ?? 100
        );
        const variableCostPerUnit = Number(
          inputs.variableCostPerUnit ?? inputs.variable_cost_per_unit ?? inputs.variableCost ?? inputs.unitCost ?? 200
        );
        const fixedMonthlyCosts = Number(
          inputs.fixedMonthlyCosts ?? inputs.fixed_monthly_costs ?? inputs.fixedCosts ?? inputs.fixedCost ?? inputs.overhead ?? 15e3
        );
        const demandAdjustmentPercent = Number(
          inputs.demandAdjustmentPercent ?? inputs.demand_adjustment_percent ?? inputs.demandAdjustment ?? inputs.demandResponsePercent ?? inputs.demand_response_percent ?? inputs.demandResponse ?? inputs.elasticity ?? 0
        );
        if (!Number.isFinite(sellingPrice) || sellingPrice <= 0) {
          throw new Error(`Selling price must be a finite positive number (> 0). Received: ${sellingPrice}`);
        }
        if (!Number.isFinite(customersPerMonth) || !Number.isInteger(customersPerMonth) || customersPerMonth < 0) {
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
        if (!Number.isFinite(demandAdjustmentPercent) || demandAdjustmentPercent < -100 || demandAdjustmentPercent > 100) {
          throw new Error(
            `Demand adjustment percent must be between -100% and 100%. Received: ${demandAdjustmentPercent}`
          );
        }
        const calc = calculateBusinessPricing(
          sellingPrice,
          customersPerMonth,
          variableCostPerUnit,
          fixedMonthlyCosts,
          demandAdjustmentPercent
        );
        const metrics = [
          {
            id: "profit",
            label: "Estimated Monthly Profit / Loss",
            value: round23(calc.profit),
            formattedValue: `${calc.profit >= 0 ? "+" : ""}${formatNumber2(round23(calc.profit))}`,
            changeDirection: calc.profit > 0 ? "positive" : calc.profit < 0 ? "negative" : "neutral",
            description: "Estimated net operating earnings remaining after deducting all variable and fixed expenses."
          },
          {
            id: "revenue",
            label: "Monthly Revenue",
            value: round23(calc.revenue),
            formattedValue: formatNumber2(round23(calc.revenue)),
            description: "Total top-line gross receipts generated from customer unit sales."
          },
          {
            id: "totalCosts",
            label: "Total Monthly Costs",
            value: round23(calc.totalCosts),
            formattedValue: formatNumber2(round23(calc.totalCosts)),
            description: "Sum of all variable product costs and fixed operating overhead."
          },
          {
            id: "variableCosts",
            label: "Total Variable Costs",
            value: round23(calc.variableCosts),
            formattedValue: formatNumber2(round23(calc.variableCosts)),
            description: "Aggregate direct costs that vary directly with customer sales volume."
          },
          {
            id: "fixedMonthlyCosts",
            label: "Fixed Monthly Costs",
            value: fixedMonthlyCosts,
            formattedValue: formatNumber2(fixedMonthlyCosts),
            description: "Recurring operating expenses that remain constant regardless of monthly volume."
          },
          {
            id: "contributionPerUnit",
            label: "Contribution per Unit",
            value: round23(calc.contributionPerUnit),
            formattedValue: `${calc.contributionPerUnit >= 0 ? "+" : ""}${formatNumber2(round23(calc.contributionPerUnit))}`,
            changeDirection: calc.contributionPerUnit > 0 ? "positive" : calc.contributionPerUnit < 0 ? "negative" : "neutral",
            description: calc.contributionPerUnit >= 0 ? "Gross margin earned on each individual unit sold to absorb fixed overhead." : "Warning: Unit variable cost exceeds selling price, producing a direct cash loss per unit sold."
          },
          {
            id: "contributionMarginPercent",
            label: "Contribution Margin",
            value: round23(calc.contributionMarginPercent),
            formattedValue: `${round23(calc.contributionMarginPercent)}%`,
            unit: "%",
            changeDirection: calc.contributionMarginPercent > 0 ? "positive" : calc.contributionMarginPercent < 0 ? "negative" : "neutral",
            description: "Percentage of revenue contributing to covering fixed costs and net operating profit."
          },
          {
            id: "breakEvenCustomers",
            label: "Break-Even Sales Volume",
            value: calc.isBreakEvenAchievable && calc.breakEvenCustomers !== null ? calc.breakEvenCustomers : "Not Achievable",
            formattedValue: calc.isBreakEvenAchievable && calc.breakEvenCustomers !== null ? `${formatNumber2(calc.breakEvenCustomers)} units` : "Not Achievable",
            unit: "units",
            changeDirection: calc.isBreakEvenAchievable ? "neutral" : "negative",
            description: calc.isBreakEvenAchievable ? "Minimum monthly sales volume required to achieve zero net operating loss." : "Break-even cannot be achieved because unit variable cost exceeds or equals unit selling price."
          },
          {
            id: "effectiveCustomers",
            label: "Effective Sales Volume",
            value: calc.effectiveCustomers,
            formattedValue: `${formatNumber2(calc.effectiveCustomers)} units`,
            unit: "units",
            description: "Adjusted customer unit sales evaluated after applying sensitivity factors."
          }
        ];
        return {
          metrics,
          series: [],
          assumptions: [
            "Single-month operational snapshot. Time series is omitted to avoid fabricating artificial multi-period forecasts.",
            calc.contributionPerUnit <= 0 ? "Notice: Unit variable cost exceeds or equals selling price; unit economics generate a loss per sale." : "Unit variable contribution is positive and contributes towards amortizing fixed overhead."
          ],
          limitations: [
            "Single-month evaluation does not model seasonal cash-flow fluctuations or inventory holding lags."
          ]
        };
      }
    };
  }
});

// src/engine/models/index.ts
function registerBuiltinModels() {
  registerModel(compoundGrowthModel);
  registerModel(studyProductivityModel);
  registerModel(businessPricingModel);
}
var init_models = __esm({
  "src/engine/models/index.ts"() {
    init_registry();
    init_compoundGrowth();
    init_studyProductivity();
    init_businessPricing();
    init_compoundGrowth();
    init_studyProductivity();
    init_businessPricing();
  }
});

// src/engine/validation/validator.ts
function validateSimulationInputs(variables, rawInputs = {}) {
  const errors = [];
  const validatedInputs = {};
  const appliedDefaults = {};
  for (const variable of variables) {
    let rawValue = rawInputs[variable.id];
    if ((rawValue === void 0 || rawValue === null || rawValue === "") && variable.aliases) {
      for (const alias of variable.aliases) {
        if (rawInputs[alias] !== void 0 && rawInputs[alias] !== null && rawInputs[alias] !== "") {
          rawValue = rawInputs[alias];
          break;
        }
      }
    }
    const isProvided = rawValue !== void 0 && rawValue !== null && rawValue !== "";
    if (!isProvided) {
      if (variable.required) {
        if (variable.defaultValue !== void 0) {
          validatedInputs[variable.id] = variable.defaultValue;
          appliedDefaults[variable.id] = variable.defaultValue;
        } else {
          errors.push({
            code: "MISSING_REQUIRED_INPUT",
            message: `Required input "${variable.label}" (${variable.id}) was not provided.`,
            field: variable.id
          });
        }
        continue;
      } else {
        if (variable.defaultValue !== void 0) {
          validatedInputs[variable.id] = variable.defaultValue;
          appliedDefaults[variable.id] = variable.defaultValue;
        }
        continue;
      }
    }
    switch (variable.type) {
      case "number": {
        if (typeof rawValue !== "number" || Number.isNaN(rawValue) || !Number.isFinite(rawValue)) {
          errors.push({
            code: "INVALID_INPUT_TYPE",
            message: `Input "${variable.label}" (${variable.id}) must be a valid finite number. Received: ${String(rawValue)}`,
            field: variable.id,
            details: { expectedType: "number", receivedValue: rawValue }
          });
          continue;
        }
        const numVal = rawValue;
        if (variable.min !== void 0) {
          const isViolation = variable.exclusiveMin ? numVal <= variable.min : numVal < variable.min;
          if (isViolation) {
            errors.push({
              code: "OUT_OF_BOUNDS",
              message: variable.exclusiveMin ? `Input "${variable.label}" (${variable.id}) must be greater than ${variable.min}. Received: ${numVal}` : `Input "${variable.label}" (${variable.id}) must be at least ${variable.min}. Received: ${numVal}`,
              field: variable.id,
              details: { min: variable.min, actual: numVal, exclusiveMin: variable.exclusiveMin }
            });
            continue;
          }
        }
        if (variable.max !== void 0) {
          const isViolation = variable.exclusiveMax ? numVal >= variable.max : numVal > variable.max;
          if (isViolation) {
            errors.push({
              code: "OUT_OF_BOUNDS",
              message: variable.exclusiveMax ? `Input "${variable.label}" (${variable.id}) must be less than ${variable.max}. Received: ${numVal}` : `Input "${variable.label}" (${variable.id}) cannot exceed ${variable.max}. Received: ${numVal}`,
              field: variable.id,
              details: { max: variable.max, actual: numVal, exclusiveMax: variable.exclusiveMax }
            });
            continue;
          }
        }
        validatedInputs[variable.id] = numVal;
        break;
      }
      case "boolean": {
        if (typeof rawValue !== "boolean") {
          errors.push({
            code: "INVALID_INPUT_TYPE",
            message: `Input "${variable.label}" (${variable.id}) must be a boolean (true or false). Received: ${String(rawValue)}`,
            field: variable.id,
            details: { expectedType: "boolean", receivedValue: rawValue }
          });
          continue;
        }
        validatedInputs[variable.id] = rawValue;
        break;
      }
      case "string": {
        if (typeof rawValue !== "string") {
          errors.push({
            code: "INVALID_INPUT_TYPE",
            message: `Input "${variable.label}" (${variable.id}) must be a text string. Received: ${String(rawValue)}`,
            field: variable.id,
            details: { expectedType: "string", receivedValue: rawValue }
          });
          continue;
        }
        validatedInputs[variable.id] = rawValue;
        break;
      }
      default: {
        errors.push({
          code: "VALIDATION_FAILED",
          message: `Unknown variable data type "${variable.type}" for input "${variable.id}".`,
          field: variable.id
        });
      }
    }
  }
  if (errors.length > 0) {
    return {
      success: false,
      errors
    };
  }
  return {
    success: true,
    validatedInputs,
    appliedDefaults
  };
}
var init_validator = __esm({
  "src/engine/validation/validator.ts"() {
  }
});

// src/engine/validation/schemas.ts
import { z as z2 } from "zod";
var simulationMetricSchema, timeSeriesPointSchema, simulationSeriesSchema, rawModelOutputSchema;
var init_schemas = __esm({
  "src/engine/validation/schemas.ts"() {
    simulationMetricSchema = z2.object({
      id: z2.string().min(1, "Metric ID cannot be empty"),
      label: z2.string().min(1, "Metric label cannot be empty"),
      value: z2.union([z2.number(), z2.string()]),
      formattedValue: z2.string(),
      unit: z2.string().optional(),
      changeDirection: z2.enum(["positive", "negative", "neutral"]).optional(),
      description: z2.string().optional()
    });
    timeSeriesPointSchema = z2.object({
      period: z2.number(),
      label: z2.string()
    }).catchall(z2.union([z2.number(), z2.string()]));
    simulationSeriesSchema = z2.object({
      id: z2.string().min(1, "Series ID cannot be empty"),
      label: z2.string().min(1, "Series label cannot be empty"),
      unit: z2.string().optional(),
      dataPoints: z2.array(timeSeriesPointSchema)
    });
    rawModelOutputSchema = z2.object({
      metrics: z2.array(simulationMetricSchema),
      series: z2.array(simulationSeriesSchema),
      assumptions: z2.array(z2.string()).optional(),
      limitations: z2.array(z2.string()).optional()
    });
  }
});

// src/engine/core/runner.ts
function runSimulation(scenarioId, rawInputs = {}) {
  const startTime = typeof performance !== "undefined" && performance.now ? performance.now() : Date.now();
  const BUILTIN_IDS = [
    COMPOUND_GROWTH_SCENARIO_ID,
    STUDY_PRODUCTIVITY_SCENARIO_ID,
    BUSINESS_PRICING_SCENARIO_ID
  ];
  let model = getModel(scenarioId);
  if (!model && BUILTIN_IDS.includes(scenarioId)) {
    registerBuiltinModels();
    model = getModel(scenarioId);
  }
  if (!model) {
    return {
      success: false,
      errors: [
        {
          code: "UNKNOWN_SCENARIO",
          message: `Simulation scenario "${scenarioId}" is not registered in the engine.`,
          details: {
            scenarioId,
            registeredScenarios: getRegisteredModelIds()
          }
        }
      ]
    };
  }
  const validation = validateSimulationInputs(model.variables, rawInputs);
  if (!validation.success) {
    return {
      success: false,
      errors: validation.errors
    };
  }
  let rawOutput;
  try {
    rawOutput = model.execute(validation.validatedInputs);
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : typeof err === "string" ? err : "Unknown runtime error";
    return {
      success: false,
      errors: [
        {
          code: "MODEL_EXECUTION_ERROR",
          message: `Model execution failed for scenario "${scenarioId}": ${errorMessage}`,
          details: {
            scenarioId,
            error: errorMessage
          }
        }
      ]
    };
  }
  const outputParse = rawModelOutputSchema.safeParse(rawOutput);
  if (!outputParse.success) {
    return {
      success: false,
      errors: [
        {
          code: "INVALID_OUTPUT",
          message: `Model "${scenarioId}" returned malformed simulation output.`,
          details: {
            scenarioId,
            issues: outputParse.error.issues
          }
        }
      ]
    };
  }
  const endTime = typeof performance !== "undefined" && performance.now ? performance.now() : Date.now();
  const durationMs = Math.max(0, Math.round((endTime - startTime) * 100) / 100);
  const validatedData = outputParse.data;
  const assumptions = Array.from(
    /* @__PURE__ */ new Set([
      ...model.assumptions || [],
      ...validatedData.assumptions || []
    ])
  );
  const limitations = Array.from(
    /* @__PURE__ */ new Set([
      ...model.limitations || [],
      ...validatedData.limitations || []
    ])
  );
  const result = {
    scenarioId,
    status: "success",
    metrics: validatedData.metrics,
    series: validatedData.series,
    metadata: {
      scenarioId,
      modelId: model.id,
      engineVersion: ENGINE_VERSION,
      executedAt: (/* @__PURE__ */ new Date()).toISOString(),
      executionDurationMs: durationMs,
      appliedDefaults: validation.appliedDefaults,
      rawInputs
    },
    assumptions,
    limitations
  };
  return {
    success: true,
    result
  };
}
var ENGINE_VERSION;
var init_runner = __esm({
  "src/engine/core/runner.ts"() {
    init_registry();
    init_validator();
    init_schemas();
    init_models();
    ENGINE_VERSION = "1.0.0";
  }
});

// src/engine/index.ts
var engine_exports = {};
__export(engine_exports, {
  BUSINESS_PRICING_SCENARIO_ID: () => BUSINESS_PRICING_SCENARIO_ID,
  COMPOUND_GROWTH_SCENARIO_ID: () => COMPOUND_GROWTH_SCENARIO_ID,
  ENGINE_VERSION: () => ENGINE_VERSION,
  STUDY_PRODUCTIVITY_SCENARIO_ID: () => STUDY_PRODUCTIVITY_SCENARIO_ID,
  businessPricingModel: () => businessPricingModel,
  calculateBusinessPricing: () => calculateBusinessPricing,
  calculateCompoundGrowthPoint: () => calculateCompoundGrowthPoint,
  calculateStudyProductivity: () => calculateStudyProductivity,
  clearRegistry: () => clearRegistry,
  compoundGrowthModel: () => compoundGrowthModel,
  getModel: () => getModel,
  getRegisteredModelIds: () => getRegisteredModelIds,
  hasModel: () => hasModel,
  modelRegistry: () => modelRegistry,
  rawModelOutputSchema: () => rawModelOutputSchema,
  registerBuiltinModels: () => registerBuiltinModels,
  registerModel: () => registerModel,
  runSimulation: () => runSimulation,
  simulationMetricSchema: () => simulationMetricSchema,
  simulationSeriesSchema: () => simulationSeriesSchema,
  studyProductivityModel: () => studyProductivityModel,
  timeSeriesPointSchema: () => timeSeriesPointSchema,
  unregisterModel: () => unregisterModel,
  validateSimulationInputs: () => validateSimulationInputs
});
var init_engine = __esm({
  "src/engine/index.ts"() {
    init_models();
    init_runner();
    init_registry();
    init_validator();
    init_schemas();
    init_models();
    registerBuiltinModels();
  }
});

// src/features/insights/services/geminiInsightsService.ts
import { GoogleGenAI } from "@google/genai";

// src/features/insights/types/insights.ts
import { z } from "zod";
var SupportedInsightsModelIdEnum = z.enum([
  "compound-growth",
  "study-productivity",
  "business-pricing"
]);
var InsightDriverItemSchema = z.object({
  variableId: z.string().min(1),
  label: z.string().min(1),
  rank: z.number().int().min(1),
  impactTier: z.enum(["High", "Medium", "Low"]),
  direction: z.enum(["positive", "negative", "neutral"]),
  explanation: z.string().min(1)
});
var SensitivityVariantSchema = z.object({
  inputValue: z.number(),
  inputDeltaFormatted: z.string(),
  outcomeValue: z.number(),
  outcomeDeltaFormatted: z.string(),
  percentChange: z.number()
});
var InsightSensitivityItemSchema = z.object({
  variableId: z.string().min(1),
  label: z.string().min(1),
  unit: z.string().optional(),
  baselineValue: z.number(),
  lowVariant: SensitivityVariantSchema,
  highVariant: SensitivityVariantSchema,
  insight: z.string().min(1)
});
var InsightWhatIfItemSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  change: z.string().min(1),
  expectedImpact: z.string().min(1),
  tradeoffOrObservation: z.string().min(1)
});
var InsightAssumptionItemSchema = z.object({
  category: z.enum(["Assumption", "Limitation", "Risk"]),
  title: z.string().min(1),
  description: z.string().min(1)
});
var SimulationInsightsSchema = z.object({
  summary: z.string().min(1),
  keyTakeaway: z.string().min(1),
  drivers: z.array(InsightDriverItemSchema).min(1),
  sensitivities: z.array(InsightSensitivityItemSchema).min(1),
  whatIfScenarios: z.array(InsightWhatIfItemSchema).min(1),
  assumptionsAndLimitations: z.array(InsightAssumptionItemSchema).min(1),
  mode: z.enum(["ai", "offline"]),
  modelUsed: z.string().optional(),
  generatedAt: z.string().min(1)
});
var InsightMetricItemSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  value: z.number(),
  formattedValue: z.string().min(1),
  unit: z.string().optional()
});
var InsightsRequestSchema = z.object({
  scenarioId: SupportedInsightsModelIdEnum,
  scenarioTitle: z.string().min(1),
  inputs: z.record(z.string(), z.number()),
  metrics: z.array(InsightMetricItemSchema).min(1),
  sensitivity: z.any().optional()
  // DeterministicSensitivityAnalysis
});

// src/features/insights/utils/sensitivityAnalysis.ts
init_engine();
function round24(val) {
  return Math.round(val * 100) / 100;
}
function formatDelta(val, unit) {
  const rounded = round24(val);
  const sign = rounded > 0 ? "+" : "";
  const numStr = new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2
  }).format(rounded);
  return unit ? `${sign}${numStr} ${unit}` : `${sign}${numStr}`;
}
var MODEL_PRIMARY_METRICS = {
  "compound-growth": {
    metricId: "finalValue",
    label: "Final Projected Value"
  },
  "study-productivity": {
    metricId: "expectedCompletedHours",
    label: "Expected Completed Hours"
  },
  "business-pricing": {
    metricId: "profit",
    label: "Estimated Monthly Profit"
  }
};
var PERTURBATION_SPECS = {
  // Compound Growth
  annualGrowthRate: {
    lowDelta: () => -2,
    // -2 percentage points
    highDelta: () => 2,
    // +2 percentage points
    clampMin: -50,
    clampMax: 1e3
  },
  monthlyContribution: {
    lowDelta: (val) => val === 0 ? -100 : -Math.max(50, Math.round(val * 0.2)),
    highDelta: (val) => val === 0 ? 500 : Math.max(50, Math.round(val * 0.2)),
    clampMin: 0,
    clampMax: 1e8
  },
  duration: {
    lowDelta: () => -2,
    highDelta: () => 2,
    clampMin: 1,
    clampMax: 100,
    isInteger: true
  },
  initialAmount: {
    lowDelta: (val) => val === 0 ? -500 : -Math.max(500, Math.round(val * 0.2)),
    highDelta: (val) => val === 0 ? 1e3 : Math.max(500, Math.round(val * 0.2)),
    clampMin: 0,
    clampMax: 1e9
  },
  // Study & Productivity
  dailyStudyHours: {
    lowDelta: () => -1,
    highDelta: () => 1,
    clampMin: 0.5,
    clampMax: 16
  },
  studyDaysPerWeek: {
    lowDelta: () => -1,
    highDelta: () => 1,
    clampMin: 1,
    clampMax: 7,
    isInteger: true
  },
  consistencyRate: {
    lowDelta: () => -10,
    highDelta: () => 10,
    clampMin: 0,
    clampMax: 100
  },
  durationWeeks: {
    lowDelta: () => -4,
    highDelta: () => 4,
    clampMin: 1,
    clampMax: 520,
    isInteger: true
  },
  // Business Pricing
  sellingPrice: {
    lowDelta: (val) => -Math.max(1, Math.round(val * 0.1)),
    highDelta: (val) => Math.max(1, Math.round(val * 0.1)),
    clampMin: 1,
    clampMax: 1e8
  },
  customersPerMonth: {
    lowDelta: (val) => -Math.max(1, Math.round(val * 0.2)),
    highDelta: (val) => Math.max(1, Math.round(val * 0.2)),
    clampMin: 0,
    clampMax: 1e7,
    isInteger: true
  },
  variableCostPerUnit: {
    lowDelta: (val) => -Math.max(1, Math.round(val * 0.15)),
    highDelta: (val) => Math.max(1, Math.round(val * 0.15)),
    clampMin: 0,
    clampMax: 1e8
  },
  fixedMonthlyCosts: {
    lowDelta: (val) => -Math.max(100, Math.round(val * 0.2)),
    highDelta: (val) => Math.max(100, Math.round(val * 0.2)),
    clampMin: 0,
    clampMax: 1e9
  },
  demandAdjustmentPercent: {
    lowDelta: () => -10,
    highDelta: () => 10,
    clampMin: -100,
    clampMax: 100
  }
};
function generateSensitivityAnalysis(modelId, baselineInputs, baselineResult) {
  registerBuiltinModels();
  const modelDef = getModel(modelId);
  const primaryMetricConfig = MODEL_PRIMARY_METRICS[modelId] || {
    metricId: "finalValue",
    label: "Primary Outcome"
  };
  const baselineMetric = baselineResult.metrics.find((m) => m.id === primaryMetricConfig.metricId);
  const baselineMetricValue = Number(baselineMetric?.value ?? 0);
  const baselineFormattedValue = baselineMetric?.formattedValue ?? String(baselineMetricValue);
  const metricUnit = baselineMetric?.unit;
  const isZeroBaseline = Math.abs(baselineMetricValue) < 1e-4;
  const sensitivityItems = [];
  const variables = modelDef?.variables || [];
  for (const variable of variables) {
    const rawVal = baselineInputs[variable.id];
    const val = typeof rawVal === "number" && !isNaN(rawVal) ? rawVal : Number(variable.defaultValue ?? 0);
    const spec = PERTURBATION_SPECS[variable.id] || {
      lowDelta: (v) => -Math.max(1, Math.round(v * 0.1)),
      highDelta: (v) => Math.max(1, Math.round(v * 0.1)),
      clampMin: 0,
      clampMax: 1e6,
      isInteger: variable.step === 1
    };
    let effectiveMin = spec.clampMin;
    let effectiveMax = spec.clampMax;
    if (typeof variable.min === "number") {
      effectiveMin = Math.max(effectiveMin, variable.min);
    }
    if (typeof variable.max === "number") {
      effectiveMax = Math.min(effectiveMax, variable.max);
    }
    let lowInput = val + spec.lowDelta(val);
    let highInput = val + spec.highDelta(val);
    lowInput = Math.max(effectiveMin, Math.min(effectiveMax, lowInput));
    highInput = Math.max(effectiveMin, Math.min(effectiveMax, highInput));
    if (spec.isInteger) {
      lowInput = Math.round(lowInput);
      highInput = Math.round(highInput);
    }
    const lowInputs = { ...baselineInputs, [variable.id]: lowInput };
    const highInputs = { ...baselineInputs, [variable.id]: highInput };
    const lowRun = runSimulation(modelId, lowInputs);
    const highRun = runSimulation(modelId, highInputs);
    const lowMetric = Number(
      lowRun.success ? lowRun.result?.metrics.find((m) => m.id === primaryMetricConfig.metricId)?.value ?? baselineMetricValue : baselineMetricValue
    );
    const highMetric = Number(
      highRun.success ? highRun.result?.metrics.find((m) => m.id === primaryMetricConfig.metricId)?.value ?? baselineMetricValue : baselineMetricValue
    );
    const lowOutcomeDelta = lowMetric - baselineMetricValue;
    const highOutcomeDelta = highMetric - baselineMetricValue;
    const maxAbsoluteDelta = Math.max(Math.abs(lowOutcomeDelta), Math.abs(highOutcomeDelta));
    const lowPercentChange = !isZeroBaseline ? lowOutcomeDelta / Math.abs(baselineMetricValue) * 100 : 0;
    const highPercentChange = !isZeroBaseline ? highOutcomeDelta / Math.abs(baselineMetricValue) * 100 : 0;
    const maxAbsolutePercentChange = Math.max(
      Math.abs(lowPercentChange),
      Math.abs(highPercentChange)
    );
    const inputDeltaLow = lowInput - val;
    const inputDeltaHigh = highInput - val;
    sensitivityItems.push({
      variableId: variable.id,
      label: variable.label,
      unit: variable.unit,
      baselineValue: val,
      lowVariant: {
        inputValue: lowInput,
        inputDeltaFormatted: formatDelta(inputDeltaLow, variable.unit),
        outcomeValue: round24(lowMetric),
        outcomeDeltaFormatted: formatDelta(lowOutcomeDelta, metricUnit),
        percentChange: round24(lowPercentChange)
      },
      highVariant: {
        inputValue: highInput,
        inputDeltaFormatted: formatDelta(inputDeltaHigh, variable.unit),
        outcomeValue: round24(highMetric),
        outcomeDeltaFormatted: formatDelta(highOutcomeDelta, metricUnit),
        percentChange: round24(highPercentChange)
      },
      maxAbsoluteDelta: round24(maxAbsoluteDelta),
      maxAbsolutePercentChange: round24(maxAbsolutePercentChange)
    });
  }
  sensitivityItems.sort((a, b) => b.maxAbsoluteDelta - a.maxAbsoluteDelta);
  const topDriverDelta = sensitivityItems[0]?.maxAbsoluteDelta ?? 1;
  const rankedVariables = sensitivityItems.map((item, idx) => {
    const relativeLeveragePercent = topDriverDelta > 0 ? round24(item.maxAbsoluteDelta / topDriverDelta * 100) : 0;
    let impactTier = "Low";
    if (idx === 0 || relativeLeveragePercent >= 60 || item.maxAbsolutePercentChange >= 25) {
      impactTier = "High";
    } else if (relativeLeveragePercent >= 25 || item.maxAbsolutePercentChange >= 10 || idx === 1) {
      impactTier = "Medium";
    } else {
      impactTier = "Low";
    }
    return {
      ...item,
      relativeLeveragePercent,
      rank: idx + 1,
      impactTier
    };
  });
  return {
    modelId,
    primaryMetricId: primaryMetricConfig.metricId,
    primaryMetricLabel: primaryMetricConfig.label,
    baselineMetricValue: round24(baselineMetricValue),
    baselineFormattedValue,
    unit: metricUnit,
    isZeroBaseline,
    variables: rankedVariables
  };
}

// src/features/insights/services/geminiInsightsService.ts
init_engine();

// src/services/geminiDiagnostics.ts
var DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
function resolveGeminiModel() {
  const envModel = typeof process !== "undefined" ? process.env?.GEMINI_MODEL?.trim() : void 0;
  if (!envModel || envModel === "gemini-3.8-flash" || envModel === "gemini-2.5-flash") {
    return DEFAULT_GEMINI_MODEL;
  }
  return envModel;
}
function sanitizeMessage(raw) {
  if (!raw || typeof raw !== "string") return "";
  return raw.replace(/key=[a-zA-Z0-9_\-]+/gi, "key=[REDACTED]").replace(/AIza[0-9A-Za-z-_]{35}/g, "[REDACTED_API_KEY]").replace(/bearer\s+[a-zA-Z0-9_\-\.]+/gi, "Bearer [REDACTED]").replace(/token=[a-zA-Z0-9_\-]+/gi, "token=[REDACTED]");
}
function parseGeminiError(err) {
  const errorObj = err;
  const errorName = errorObj?.name || (err instanceof Error ? err.constructor.name : "UnknownError");
  let rawMessage = typeof errorObj?.message === "string" ? errorObj.message : String(err || "");
  let googleApiHttpStatus = typeof errorObj?.status === "number" ? errorObj.status : void 0;
  let googleApiErrorCode = typeof errorObj?.code === "number" || typeof errorObj?.code === "string" ? errorObj.code : void 0;
  let googleApiErrorStatus;
  let googleApiReason;
  try {
    const parsed = JSON.parse(rawMessage);
    if (parsed && typeof parsed === "object" && parsed.error) {
      const gErr = parsed.error;
      if (typeof gErr.code === "number" && !googleApiHttpStatus) {
        googleApiHttpStatus = gErr.code;
      }
      if (gErr.code !== void 0 && !googleApiErrorCode) {
        googleApiErrorCode = gErr.code;
      }
      if (typeof gErr.status === "string") {
        googleApiErrorStatus = gErr.status;
      }
      if (typeof gErr.message === "string") {
        rawMessage = gErr.message;
      }
      if (Array.isArray(gErr.details)) {
        const errorInfo = gErr.details.find(
          (d) => d?.reason || d?.["@type"]?.includes("ErrorInfo")
        );
        if (errorInfo?.reason && typeof errorInfo.reason === "string") {
          googleApiReason = errorInfo.reason;
        }
      }
    }
  } catch {
  }
  if (!googleApiHttpStatus && typeof errorObj?.statusCode === "number") {
    googleApiHttpStatus = errorObj.statusCode;
  }
  return {
    errorName,
    errorMessage: sanitizeMessage(rawMessage),
    googleApiHttpStatus,
    googleApiErrorCode,
    googleApiErrorStatus,
    googleApiReason
  };
}
function classifyGeminiError(parsed) {
  const { googleApiHttpStatus, googleApiErrorStatus, googleApiReason, errorMessage } = parsed;
  const msgLower = errorMessage.toLowerCase();
  if (googleApiHttpStatus === 401 || googleApiErrorStatus === "UNAUTHENTICATED" || googleApiReason === "API_KEY_INVALID" || googleApiReason === "API_KEY_EXPIRED" || msgLower.includes("api key not valid") || msgLower.includes("invalid api key") || msgLower.includes("unauthenticated")) {
    return "AUTHENTICATION_ERROR";
  }
  if (googleApiHttpStatus === 403 || googleApiErrorStatus === "PERMISSION_DENIED" || googleApiReason === "API_KEY_SERVICE_BLOCKED" || googleApiReason === "SERVICE_DISABLED" || msgLower.includes("permission_denied") || msgLower.includes("permission denied") || msgLower.includes("service_disabled") || msgLower.includes("not have permission") || msgLower.includes("callers without established identity")) {
    return "PERMISSION_ERROR";
  }
  if (googleApiHttpStatus === 429 || googleApiErrorStatus === "RESOURCE_EXHAUSTED" || googleApiReason === "RATE_LIMIT_EXCEEDED" || msgLower.includes("resource_exhausted") || msgLower.includes("quota") || msgLower.includes("rate limit") || msgLower.includes("too many requests")) {
    return "QUOTA_ERROR";
  }
  if (googleApiHttpStatus === 404 || googleApiErrorStatus === "NOT_FOUND" || msgLower.includes("not found for api version") || msgLower.includes("is not found") || msgLower.includes("unsupported model") || googleApiHttpStatus === 400 && msgLower.includes("models/")) {
    return "MODEL_ERROR";
  }
  if (parsed.errorName === "AbortError" || parsed.errorName === "TimeoutError" || parsed.errorName === "RequestTimeoutError" || parsed.errorName === "RequestAbortedError" || parsed.errorName === "ConnectionError" || msgLower.includes("timeout") || msgLower.includes("timed out") || msgLower.includes("etimedout") || msgLower.includes("econnrefused") || msgLower.includes("econnreset") || msgLower.includes("enotfound") || msgLower.includes("fetch failed") || msgLower.includes("unable to make request")) {
    return "NETWORK_TIMEOUT_ERROR";
  }
  if (googleApiHttpStatus !== void 0 && googleApiHttpStatus >= 500 || googleApiErrorStatus === "INTERNAL" || googleApiErrorStatus === "UNAVAILABLE") {
    return "SERVER_ERROR";
  }
  return "UNEXPECTED_ERROR";
}
function mapCategoryToClientError(category, endpointType = "interpret") {
  const serviceName = endpointType === "interpret" ? "interpretation" : "insights";
  switch (category) {
    case "AUTHENTICATION_ERROR":
      return {
        code: "AUTH_ERROR",
        message: `The Gemini API key is invalid or unauthenticated. Please verify your GEMINI_API_KEY environment variable.`,
        httpStatusCode: 401
      };
    case "PERMISSION_ERROR":
      return {
        code: "PERMISSION_DENIED",
        message: `Access to the Gemini ${serviceName} service was denied. Please check Google Cloud project permissions and API key restrictions.`,
        httpStatusCode: 403
      };
    case "QUOTA_ERROR":
      return {
        code: "RATE_LIMITED",
        message: "Gemini API rate limit exceeded. Please wait a moment and try again.",
        httpStatusCode: 429
      };
    case "MODEL_ERROR":
      return {
        code: "MODEL_ERROR",
        message: `The configured Gemini AI model is not accessible or not found. Please verify GEMINI_MODEL configuration.`,
        httpStatusCode: 404
      };
    case "NETWORK_TIMEOUT_ERROR":
      return {
        code: "API_UNAVAILABLE",
        message: `The Gemini ${serviceName} service request timed out or encountered network connectivity issues. Please try again shortly.`,
        httpStatusCode: 503
      };
    case "SERVER_ERROR":
      return {
        code: "API_UNAVAILABLE",
        message: `The Gemini ${serviceName} service is temporarily unavailable or overloaded. Please try again shortly.`,
        httpStatusCode: 503
      };
    case "UNEXPECTED_ERROR":
    default:
      return {
        code: "API_UNAVAILABLE",
        message: `Failed to communicate with the Gemini ${serviceName} service.`,
        httpStatusCode: 500
      };
  }
}
function logGeminiDiagnostic(params) {
  const parsed = parseGeminiError(params.err);
  const classification = classifyGeminiError(parsed);
  const endpointType = params.endpointType || (params.endpoint.includes("insights") ? "insights" : "interpret");
  const clientError = mapCategoryToClientError(classification, endpointType);
  const logPayload = {
    timestamp: (/* @__PURE__ */ new Date()).toISOString(),
    endpoint: params.endpoint,
    classification,
    error: {
      name: parsed.errorName,
      message: parsed.errorMessage,
      googleApiHttpStatus: parsed.googleApiHttpStatus,
      googleApiErrorCode: parsed.googleApiErrorCode,
      googleApiErrorStatus: parsed.googleApiErrorStatus,
      googleApiReason: parsed.googleApiReason
    },
    config: {
      model: params.configuredModel,
      isConfiguredModelUsed: true,
      hasApiKey: Boolean(params.hasApiKey)
    }
  };
  console.error("[RealityCheck:Diagnostic]", JSON.stringify(logPayload));
  return { classification, clientError, parsed, logPayload };
}

// src/features/insights/services/geminiInsightsService.ts
var INSIGHTS_SYSTEM_PROMPT = `You are RealityCheck's Senior Decision Analyst AI.
RealityCheck is a model-driven, deterministic simulation engine.

You will receive:
1. Scenario Model ID and Title
2. Validated simulation inputs
3. Exact baseline simulation metrics calculated by the mathematical engine
4. Pre-computed deterministic sensitivity analysis demonstrating outcome swings under bounded variations

STRICT BOUNDARIES:
- All numbers, baseline metrics, and sensitivity delta figures provided in the prompt are GROUND TRUTH calculated by the deterministic simulation engine.
- You must NEVER invent new primary outcome numbers, NEVER contradict the provided metrics or sensitivity values, and NEVER claim calculations the engine did not produce.
- Your role is to synthesize these deterministic findings into actionable, professional analytical commentary that helps users understand *what drives their results*.

OUTPUT FORMAT REQUIREMENTS:
Return ONLY a valid JSON object matching this schema:
{
  "summary": "1-2 sentence executive overview explaining the primary outcome and overall dynamic.",
  "keyTakeaway": "Single standout decision takeaway highlighting the highest-leverage insight.",
  "drivers": [
    {
      "variableId": "variable_id",
      "label": "Human-readable label",
      "rank": 1,
      "impactTier": "High" | "Medium" | "Low",
      "direction": "positive" | "negative" | "neutral",
      "explanation": "Clear analytical sentence explaining why this variable drives the outcome."
    }
  ],
  "sensitivities": [
    {
      "variableId": "variable_id",
      "label": "Human-readable label",
      "unit": "optional unit",
      "baselineValue": 100,
      "lowVariant": {
        "inputValue": 80,
        "inputDeltaFormatted": "-20%",
        "outcomeValue": 1500,
        "outcomeDeltaFormatted": "-\u20B9500",
        "percentChange": -25
      },
      "highVariant": {
        "inputValue": 120,
        "inputDeltaFormatted": "+20%",
        "outcomeValue": 2500,
        "outcomeDeltaFormatted": "+\u20B9500",
        "percentChange": 25
      },
      "insight": "Concise interpretation of the sensitivity range for this variable."
    }
  ],
  "whatIfScenarios": [
    {
      "title": "Short descriptive scenario title",
      "description": "Context and rationale for exploring this variation.",
      "change": "Explicit input change (e.g. +\u20B91,000/mo or +1 hr/day)",
      "expectedImpact": "Quantified or directional expected impact based on sensitivity",
      "tradeoffOrObservation": "Practical tradeoff, sacrifice, or behavioral consideration"
    }
  ],
  "assumptionsAndLimitations": [
    {
      "category": "Assumption" | "Limitation" | "Risk",
      "title": "Clear concise title",
      "description": "Important real-world factor not captured by the mathematical model."
    }
  ],
  "mode": "ai",
  "modelUsed": "gemini-3.5-flash-lite",
  "generatedAt": "ISO date string"
}
`;
async function executeGeminiInsights(request, apiKey) {
  if (!request || typeof request !== "object") {
    return {
      success: false,
      error: {
        code: "INVALID_REQUEST",
        message: "Request body must be an object containing simulation results."
      }
    };
  }
  const modelValidation = SupportedInsightsModelIdEnum.safeParse(request.scenarioId);
  if (!modelValidation.success) {
    return {
      success: false,
      error: {
        code: "INVALID_MODEL_ID",
        message: `Model ID "${request.scenarioId}" is not supported. Supported models: compound-growth, study-productivity, business-pricing.`
      }
    };
  }
  if (!request.inputs || typeof request.inputs !== "object") {
    return {
      success: false,
      error: {
        code: "INVALID_REQUEST",
        message: "Inputs object is required."
      }
    };
  }
  const resolvedKey = apiKey || (typeof process !== "undefined" ? process.env?.GEMINI_API_KEY : void 0);
  if (!resolvedKey) {
    return {
      success: false,
      error: {
        code: "API_KEY_MISSING",
        message: "Gemini API key is not configured. Please set GEMINI_API_KEY in your server environment to enable live AI insights."
      }
    };
  }
  const { getModel: getModel2, registerBuiltinModels: registerBuiltinModels2 } = await Promise.resolve().then(() => (init_engine(), engine_exports));
  registerBuiltinModels2();
  const modelDef = getModel2(request.scenarioId);
  if (!modelDef) {
    return {
      success: false,
      error: {
        code: "INVALID_MODEL_ID",
        message: `Model ID "${request.scenarioId}" is not registered in the simulation engine.`
      }
    };
  }
  const sanitizedInputs = {};
  for (const variable of modelDef.variables) {
    const rawVal = request.inputs[variable.id];
    if (typeof rawVal === "number" && Number.isFinite(rawVal)) {
      sanitizedInputs[variable.id] = rawVal;
    } else if (rawVal !== void 0 && !isNaN(Number(rawVal)) && Number.isFinite(Number(rawVal))) {
      sanitizedInputs[variable.id] = Number(rawVal);
    } else {
      sanitizedInputs[variable.id] = Number(variable.defaultValue ?? 0);
    }
  }
  const simulationRun = runSimulation(request.scenarioId, sanitizedInputs);
  if (!simulationRun.success || !simulationRun.result) {
    const errorDetails = simulationRun.errors && simulationRun.errors.length > 0 ? simulationRun.errors.map((e) => e.message).join("; ") : "Supplied simulation inputs violate model validation rules.";
    return {
      success: false,
      error: {
        code: "INVALID_REQUEST",
        message: `Invalid simulation inputs: ${errorDetails}`
      }
    };
  }
  const verifiedMetrics = simulationRun.result.metrics.map((m) => ({
    id: m.id,
    label: m.label,
    value: Number(m.value),
    formattedValue: m.formattedValue,
    unit: m.unit
  }));
  const verifiedSensitivity = generateSensitivityAnalysis(
    request.scenarioId,
    sanitizedInputs,
    simulationRun.result
  );
  const userContent = JSON.stringify(
    {
      scenarioId: request.scenarioId,
      scenarioTitle: request.scenarioTitle || modelDef.name,
      inputs: sanitizedInputs,
      metrics: verifiedMetrics,
      deterministicSensitivity: verifiedSensitivity
    },
    null,
    2
  );
  const modelName = resolveGeminiModel();
  try {
    const ai = new GoogleGenAI({
      apiKey: resolvedKey,
      httpOptions: {
        timeout: 1e4
      }
    });
    const response = await ai.models.generateContent({
      model: modelName,
      contents: [
        {
          role: "user",
          parts: [{ text: userContent }]
        }
      ],
      config: {
        systemInstruction: INSIGHTS_SYSTEM_PROMPT,
        responseMimeType: "application/json",
        temperature: 0.2
        // Low temperature for factual synthesis
      }
    });
    const responseText = response.text?.trim();
    if (!responseText) {
      throw new Error("Gemini returned an empty insights response.");
    }
    let parsedJson;
    try {
      parsedJson = JSON.parse(responseText);
    } catch {
      return {
        success: false,
        error: {
          code: "SCHEMA_VALIDATION_ERROR",
          message: "Gemini returned malformed non-JSON data."
        }
      };
    }
    parsedJson.mode = "ai";
    parsedJson.modelUsed = modelName;
    if (!parsedJson.generatedAt) {
      parsedJson.generatedAt = (/* @__PURE__ */ new Date()).toISOString();
    }
    const validationResult = SimulationInsightsSchema.safeParse(parsedJson);
    if (!validationResult.success) {
      return {
        success: false,
        error: {
          code: "SCHEMA_VALIDATION_ERROR",
          message: "AI insights response failed strict schema verification.",
          details: validationResult.error.format()
        }
      };
    }
    return {
      success: true,
      insights: validationResult.data
    };
  } catch (err) {
    const { clientError } = logGeminiDiagnostic({
      endpoint: "/api/insights",
      err,
      configuredModel: modelName,
      hasApiKey: Boolean(resolvedKey),
      endpointType: "insights"
    });
    return {
      success: false,
      error: {
        code: clientError.code,
        message: clientError.message
      }
    };
  }
}

// src/api/insights.ts
async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"]);
    return res.status(405).json({
      success: false,
      error: {
        code: "METHOD_NOT_ALLOWED",
        message: "Only POST requests are supported."
      }
    });
  }
  let body;
  try {
    body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
  } catch {
    return res.status(400).json({
      success: false,
      error: {
        code: "INVALID_JSON",
        message: "Request body must be valid JSON."
      }
    });
  }
  if (!body || typeof body !== "object") {
    return res.status(400).json({
      success: false,
      error: {
        code: "INVALID_REQUEST",
        message: "Request body must be an object containing simulation results."
      }
    });
  }
  const schemaValidation = InsightsRequestSchema.safeParse(body);
  if (!schemaValidation.success) {
    return res.status(400).json({
      success: false,
      error: {
        code: "INVALID_REQUEST",
        message: "Invalid simulation insights request parameters.",
        details: schemaValidation.error.format()
      }
    });
  }
  const validRequest = schemaValidation.data;
  const modelValidation = SupportedInsightsModelIdEnum.safeParse(validRequest.scenarioId);
  if (!modelValidation.success) {
    return res.status(400).json({
      success: false,
      error: {
        code: "INVALID_MODEL_ID",
        message: `Model ID "${validRequest.scenarioId}" is not supported. Supported models: compound-growth, study-productivity, business-pricing.`
      }
    });
  }
  try {
    const response = await executeGeminiInsights(validRequest);
    const statusCode = response.success ? 200 : response.error?.code === "API_KEY_MISSING" || response.error?.code === "API_UNAVAILABLE" ? 503 : response.error?.code === "RATE_LIMITED" ? 429 : response.error?.code === "AUTH_ERROR" ? 401 : response.error?.code === "PERMISSION_DENIED" ? 403 : response.error?.code === "MODEL_ERROR" || response.error?.code === "API_NOT_FOUND" ? 404 : response.error?.code === "TIMEOUT" ? 504 : response.error?.code === "INVALID_REQUEST" || response.error?.code === "INVALID_MODEL_ID" || response.error?.code === "INVALID_JSON" ? 400 : 500;
    return res.status(statusCode).json(response);
  } catch (err) {
    logGeminiDiagnostic({
      endpoint: "/api/insights",
      err,
      configuredModel: resolveGeminiModel(),
      hasApiKey: Boolean(typeof process !== "undefined" && process.env?.GEMINI_API_KEY),
      endpointType: "insights"
    });
    return res.status(500).json({
      success: false,
      error: {
        code: "GENERAL_ERROR",
        message: "An unexpected server error occurred during analytical insights generation."
      }
    });
  }
}
export {
  handler as default
};
