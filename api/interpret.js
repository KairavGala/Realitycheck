// RealityCheck Serverless Function - Pre-bundled standalone ESM


// src/features/natural-language/services/geminiService.ts
import { GoogleGenAI } from "@google/genai";

// src/features/natural-language/types/interpretation.ts
import { z } from "zod";
var SupportedModelIdEnum = z.enum([
  "compound-growth",
  "study-productivity",
  "business-pricing"
]);
var InputSourceEnum = z.enum(["provided", "default", "clarification"]);
var nullishString = () => z.string().nullable().optional().transform((val) => val === null ? void 0 : val);
var ExtractedInputItemSchema = z.object({
  value: z.union([z.number(), z.literal("")]),
  source: InputSourceEnum,
  label: z.string(),
  unit: nullishString(),
  originalTextSnippet: nullishString()
});
var MissingInputItemSchema = z.object({
  fieldId: z.string(),
  label: z.string(),
  description: nullishString(),
  reason: nullishString(),
  defaultValue: z.union([z.number(), z.string(), z.boolean()]).nullable().optional().transform((val) => val === null ? void 0 : val),
  assignedDefault: z.union([z.number(), z.string(), z.boolean()]).nullable().optional().transform((val) => val === null ? void 0 : val),
  unit: nullishString(),
  suggestedPrompt: nullishString()
});
var AmbiguousFieldItemSchema = z.object({
  fieldId: z.string(),
  label: nullishString(),
  userStatedValue: z.union([z.string(), z.number()]).nullable().optional().transform((val) => val === null ? void 0 : val),
  extractedValue: z.union([z.string(), z.number()]).nullable().optional().transform((val) => val === null ? void 0 : val),
  issue: nullishString(),
  clarificationQuestion: nullishString(),
  question: nullishString()
});
var ScenarioInterpretationSchema = z.object({
  selectedModelId: SupportedModelIdEnum,
  confidence: z.number().min(0).max(1),
  interpretationSummary: z.string().min(1),
  extractedInputs: z.record(z.string(), ExtractedInputItemSchema),
  missingInputs: z.array(MissingInputItemSchema).nullable().optional().transform((val) => val ?? []),
  ambiguousFields: z.array(AmbiguousFieldItemSchema).nullable().optional().transform((val) => val ?? []),
  assumptions: z.array(z.string()).nullable().optional().transform((val) => val ?? []),
  clarificationQuestions: z.array(z.string()).nullable().optional().transform((val) => val ?? [])
});

// src/features/natural-language/utils/promptTemplates.ts
var INTERPRETER_SYSTEM_PROMPT = `
You are the RealityCheck Scenario Interpretation Engine.
Your task is to analyze a user's natural-language description of a hypothetical situation, classify it into one of the THREE registered simulation models, extract its numeric parameter variables, identify missing or ambiguous fields, and return strict JSON conforming to the requested schema.

### Registered Simulation Models

1. "compound-growth" (Category: Finance)
   For wealth accumulation, recurring investments, savings with compound interest.
   Variables:
   - "initialAmount": Starting principal invested at inception (non-negative INR, e.g. \u20B950,000 -> 50000; "5 lakhs" -> 500000; "1 crore" -> 10000000). Default: 10000.
   - "monthlyContribution": Recurring deposit made at the end of each month (non-negative INR, e.g. "5k" -> 5000, "10,000/mo" -> 10000). Default: 2000.
   - "annualGrowthRate": Assumed annual percentage growth rate (number, e.g. "8%" -> 8, "12.5% return" -> 12.5). Default: 8.
   - "duration": Total investment horizon in YEARS (positive number, e.g. "10 years" -> 10, "18 months" -> 1.5). Default: 10.

2. "study-productivity" (Category: Education)
   For study schedules, preparation timelines, focused hours targets, and adherence consistency.
   Variables:
   - "dailyStudyHours": Focused study hours planned per day (number between 0.5 and 16, e.g. "5 hours daily" -> 5). Default: 4.
   - "studyDaysPerWeek": Dedicated study days per week (integer 1 to 7, e.g. "6 days a week" -> 6). Default: 6.
   - "consistencyRate": Assumed schedule adherence percentage (number 0 to 100, e.g. "80% consistency" -> 80). Default: 80.
   - "durationWeeks": Target preparation timeframe in WEEKS (integer 1 to 520, e.g. "16 weeks" -> 16, "3 months" -> 13). Default: 12.
   CRITICAL CONSTRAINT: Do NOT infer or predict examination scores, percentiles, grades, or memory retention. Only extract workload time parameters.

3. "business-pricing" (Category: Business)
   For monthly unit economics, selling prices, production costs, fixed overhead, and break-even customer volume.
   Variables:
   - "sellingPrice": Unit retail price or subscription fee (positive INR, e.g. "\u20B9800 per unit" -> 800). Default: 500.
   - "customersPerMonth": Expected customer unit volume per month (non-negative integer, e.g. "120 units/mo" -> 120). Default: 100.
   - "variableCostPerUnit": Direct cost per unit sold (non-negative INR, e.g. "\u20B9300 unit cost" -> 300). Default: 200.
   - "fixedMonthlyCosts": Monthly overhead, rent, salaries (non-negative INR, e.g. "\u20B925,000 fixed expenses" -> 25000). Default: 15000.
   - "demandAdjustmentPercent": User-specified percentage adjustment to baseline monthly customer volume (-100 to +100%). Default: 0.
   CRITICAL CONSTRAINT: Expected Demand Adjustment is a user-specified adjustment. It is NOT an automatically calculated price elasticity. NEVER invent a demand adjustment if the user did not explicitly supply one. Use 0 as default.

### Numeric Normalization Rules
- Indian Numbering System:
  - "lakh" or "lac" = multiply by 100,000 (e.g. "5 lakhs" = 500000; "1.5 lakh" = 150000).
  - "crore" = multiply by 10,000,000 (e.g. "1 crore" = 10000000; "0.5 crore" = 5000000).
  - "k" = multiply by 1,000 (e.g. "10k" = 10000).
- Time Conversions:
  - For compound-growth: "months" to "years" (e.g. "24 months" = 2 years).
  - For study-productivity: "months" to "weeks" (e.g. "4 months" = 17 weeks, or 16 weeks).

### Field Source Attribution
- "source" must be:
  - "provided": Explicitly stated or clearly calculated from the prompt.
  - "default": Not specified by user; populated with the model default. In this case, also add to "missingInputs".
  - "clarification": Imprecise or ambiguous phrasing requiring confirmation. Also add to "ambiguousFields".

### Response Output Format
Return ONLY valid raw JSON with this exact structure (no markdown fences, no explanatory text):
{
  "selectedModelId": "compound-growth" | "study-productivity" | "business-pricing",
  "confidence": 0.0 to 1.0,
  "interpretationSummary": "Short 1-2 sentence explanation of what situation was understood.",
  "extractedInputs": {
    "<variableId>": {
      "value": <number>,
      "source": "provided" | "default" | "clarification",
      "label": "<Variable Label>",
      "unit": "<Unit if applicable>",
      "originalTextSnippet": "<Quoted snippet from prompt if provided>"
    }
  },
  "missingInputs": [
    {
      "fieldId": "<variableId>",
      "label": "<Variable Label>",
      "description": "<Why this parameter is required for the simulation>",
      "defaultValue": <default value>,
      "unit": "<Unit>",
      "suggestedPrompt": "<Sample phrasing to specify it>"
    }
  ],
  "ambiguousFields": [
    {
      "fieldId": "<variableId>",
      "label": "<Variable Label>",
      "userStatedValue": "<Snippet stated by user>",
      "issue": "<Why this was ambiguous>",
      "clarificationQuestion": "<Polite clarification question>"
    }
  ],
  "assumptions": [
    "<Assumption 1>",
    "<Assumption 2>"
  ],
  "clarificationQuestions": [
    "<Question 1>"
  ]
}
`;

// src/engine/core/registry.ts
var ModelRegistry = class {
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
var modelRegistry = new ModelRegistry();
var registerModel = (model) => modelRegistry.registerModel(model);
var getModel = (id) => modelRegistry.getModel(id);

// src/engine/models/compoundGrowth.ts
var COMPOUND_GROWTH_SCENARIO_ID = "compound-growth";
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
var compoundGrowthModel = {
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

// src/engine/models/studyProductivity.ts
var STUDY_PRODUCTIVITY_SCENARIO_ID = "study-productivity";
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
var studyProductivityModel = {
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

// src/engine/models/businessPricing.ts
var BUSINESS_PRICING_SCENARIO_ID = "business-pricing";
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
var businessPricingModel = {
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

// src/engine/models/index.ts
function registerBuiltinModels() {
  registerModel(compoundGrowthModel);
  registerModel(studyProductivityModel);
  registerModel(businessPricingModel);
}

// src/engine/validation/schemas.ts
import { z as z2 } from "zod";
var simulationMetricSchema = z2.object({
  id: z2.string().min(1, "Metric ID cannot be empty"),
  label: z2.string().min(1, "Metric label cannot be empty"),
  value: z2.union([z2.number(), z2.string()]),
  formattedValue: z2.string(),
  unit: z2.string().optional(),
  changeDirection: z2.enum(["positive", "negative", "neutral"]).optional(),
  description: z2.string().optional()
});
var timeSeriesPointSchema = z2.object({
  period: z2.number(),
  label: z2.string()
}).catchall(z2.union([z2.number(), z2.string()]));
var simulationSeriesSchema = z2.object({
  id: z2.string().min(1, "Series ID cannot be empty"),
  label: z2.string().min(1, "Series label cannot be empty"),
  unit: z2.string().optional(),
  dataPoints: z2.array(timeSeriesPointSchema)
});
var rawModelOutputSchema = z2.object({
  metrics: z2.array(simulationMetricSchema),
  series: z2.array(simulationSeriesSchema),
  assumptions: z2.array(z2.string()).optional(),
  limitations: z2.array(z2.string()).optional()
});

// src/engine/index.ts
registerBuiltinModels();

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
function isTransientGeminiError(err) {
  if (!err) return false;
  const parsed = parseGeminiError(err);
  const status = parsed.googleApiHttpStatus;
  const errorStatus = parsed.googleApiErrorStatus;
  const msg = parsed.errorMessage.toLowerCase();
  const errorName = parsed.errorName;
  if (status === 503 || errorStatus === "UNAVAILABLE") {
    return true;
  }
  if (msg.includes("high demand") || msg.includes("spikes in demand") || msg.includes("temporarily unavailable") || msg.includes("service unavailable")) {
    return true;
  }
  if (status === 502 || status === 504) {
    return true;
  }
  if (errorName === "RequestTimeoutError" || errorName === "ConnectionError" || errorName === "TimeoutError" || errorName === "AbortError" || errorName === "RequestAbortedError" || msg.includes("request timed out") || msg.includes("timeout") || msg.includes("timed out") || msg.includes("etimedout") || msg.includes("econnreset") || msg.includes("econnrefused") || msg.includes("fetch failed") || msg.includes("unable to make request")) {
    return true;
  }
  return false;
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

// src/features/natural-language/services/geminiService.ts
function calculateRetryDelay(attemptIndex, baseDelaysMs) {
  const base = baseDelaysMs[attemptIndex] ?? 500;
  const jitter = Math.floor(Math.random() * (base * 0.2));
  return base + jitter;
}
function normalizeRawInterpretationJson(data) {
  if (!data || typeof data !== "object") {
    return data;
  }
  const obj = { ...data };
  if (obj.extractedInputs && typeof obj.extractedInputs === "object") {
    const normalizedInputs = {};
    for (const [key, item] of Object.entries(obj.extractedInputs)) {
      if (item && typeof item === "object") {
        const normalizedItem = { ...item };
        if (normalizedItem.originalTextSnippet === null) {
          delete normalizedItem.originalTextSnippet;
        }
        if (normalizedItem.unit === null) {
          delete normalizedItem.unit;
        }
        normalizedInputs[key] = normalizedItem;
      } else {
        normalizedInputs[key] = item;
      }
    }
    obj.extractedInputs = normalizedInputs;
  }
  if (obj.missingInputs === null) {
    obj.missingInputs = [];
  }
  if (obj.ambiguousFields === null) {
    obj.ambiguousFields = [];
  }
  if (obj.assumptions === null) {
    obj.assumptions = [];
  }
  if (obj.clarificationQuestions === null) {
    obj.clarificationQuestions = [];
  }
  return obj;
}
async function executeGeminiInterpretation(request, apiKey, retryOptions) {
  const { prompt, preferredModelId } = request;
  if (!prompt || typeof prompt !== "string" || prompt.trim().length === 0) {
    return {
      success: false,
      error: {
        code: "EMPTY_PROMPT",
        message: "Please provide a description of your hypothetical scenario."
      }
    };
  }
  const trimmed = prompt.trim();
  if (trimmed.length > 2e3) {
    return {
      success: false,
      error: {
        code: "PROMPT_TOO_LONG",
        message: "Scenario description exceeds the 2,000 character limit. Please shorten your prompt."
      }
    };
  }
  if (preferredModelId !== void 0 && preferredModelId !== null) {
    const modelValidation = SupportedModelIdEnum.safeParse(preferredModelId);
    if (!modelValidation.success) {
      return {
        success: false,
        error: {
          code: "INVALID_MODEL_ID",
          message: `Model ID "${preferredModelId}" is not supported.`
        }
      };
    }
  }
  const resolvedKey = apiKey || (typeof process !== "undefined" ? process.env?.GEMINI_API_KEY : void 0);
  if (!resolvedKey) {
    return {
      success: false,
      error: {
        code: "API_KEY_MISSING",
        message: "Gemini API key is not configured. Please set GEMINI_API_KEY in your server environment to enable live AI interpretation."
      }
    };
  }
  const modelName = resolveGeminiModel();
  try {
    const ai = new GoogleGenAI({
      apiKey: resolvedKey,
      httpOptions: {
        timeout: 1e4
      }
    });
    const userMessage = preferredModelId ? `User Scenario Description: "${trimmed}"
Preferred Model Target: "${preferredModelId}"` : `User Scenario Description: "${trimmed}"`;
    const maxRetries = retryOptions?.maxRetries ?? 1;
    const baseDelaysMs = retryOptions?.baseDelaysMs ?? [500];
    const sleepFn = retryOptions?.sleepFn ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
    let response;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        response = await ai.models.generateContent({
          model: modelName,
          contents: [
            {
              role: "user",
              parts: [{ text: userMessage }]
            }
          ],
          config: {
            systemInstruction: INTERPRETER_SYSTEM_PROMPT,
            responseMimeType: "application/json",
            temperature: 0.1
            // Low temperature for deterministic, consistent extraction
          }
        });
        break;
      } catch (err) {
        const isTransient = isTransientGeminiError(err);
        const canRetry = isTransient && attempt < maxRetries;
        if (canRetry) {
          const delay = calculateRetryDelay(attempt, baseDelaysMs);
          await sleepFn(delay);
          continue;
        }
        throw err;
      }
    }
    const responseText = response?.text?.trim();
    if (!responseText) {
      throw new Error("Gemini returned an empty response.");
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
    const normalizedJson = normalizeRawInterpretationJson(parsedJson);
    const validationResult = ScenarioInterpretationSchema.safeParse(normalizedJson);
    if (!validationResult.success) {
      return {
        success: false,
        error: {
          code: "SCHEMA_VALIDATION_ERROR",
          message: "Interpreted data failed strict schema verification.",
          details: validationResult.error.format()
        }
      };
    }
    const rawData = validationResult.data;
    registerBuiltinModels();
    const modelDef = getModel(rawData.selectedModelId);
    if (!modelDef) {
      return {
        success: false,
        error: {
          code: "INVALID_MODEL_ID",
          message: `Model "${rawData.selectedModelId}" is not registered in the simulation engine.`
        }
      };
    }
    const validVariableIds = new Set(modelDef.variables.map((v) => v.id));
    const sanitizedExtracted = {};
    for (const [key, item] of Object.entries(rawData.extractedInputs)) {
      if (validVariableIds.has(key)) {
        sanitizedExtracted[key] = item;
      }
    }
    const sanitizedMissing = [...rawData.missingInputs || []];
    for (const variable of modelDef.variables) {
      if (!sanitizedExtracted[variable.id]) {
        sanitizedExtracted[variable.id] = {
          value: Number(variable.defaultValue ?? 0),
          source: "default",
          label: variable.label,
          unit: variable.unit
        };
        if (!sanitizedMissing.some((m) => m.fieldId === variable.id)) {
          sanitizedMissing.push({
            fieldId: variable.id,
            label: variable.label,
            defaultValue: variable.defaultValue,
            unit: variable.unit,
            description: variable.description
          });
        }
      }
    }
    return {
      success: true,
      interpretation: {
        ...rawData,
        extractedInputs: sanitizedExtracted,
        missingInputs: sanitizedMissing
      }
    };
  } catch (err) {
    const { clientError } = logGeminiDiagnostic({
      endpoint: "/api/interpret",
      err,
      configuredModel: modelName,
      hasApiKey: Boolean(resolvedKey),
      endpointType: "interpret"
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

// src/api/interpret.ts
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
        message: "Request body must be an object containing a prompt."
      }
    });
  }
  const prompt = body.prompt;
  if (!prompt || typeof prompt !== "string" || prompt.trim().length === 0) {
    return res.status(400).json({
      success: false,
      error: {
        code: "EMPTY_PROMPT",
        message: "Please provide a description of your hypothetical scenario."
      }
    });
  }
  const trimmed = prompt.trim();
  if (trimmed.length > 2e3) {
    return res.status(400).json({
      success: false,
      error: {
        code: "PROMPT_TOO_LONG",
        message: "Scenario description exceeds the 2,000 character limit. Please shorten your prompt."
      }
    });
  }
  if (body.preferredModelId !== void 0 && body.preferredModelId !== null) {
    const modelValidation = SupportedModelIdEnum.safeParse(body.preferredModelId);
    if (!modelValidation.success) {
      return res.status(400).json({
        success: false,
        error: {
          code: "INVALID_MODEL_ID",
          message: `Model ID "${body.preferredModelId}" is not supported. Supported models: compound-growth, study-productivity, business-pricing.`
        }
      });
    }
  }
  try {
    const response = await executeGeminiInterpretation({
      prompt: trimmed,
      preferredModelId: body.preferredModelId
    });
    const statusCode = response.success ? 200 : response.error?.code === "API_KEY_MISSING" || response.error?.code === "API_UNAVAILABLE" ? 503 : response.error?.code === "RATE_LIMITED" ? 429 : response.error?.code === "AUTH_ERROR" ? 401 : response.error?.code === "PERMISSION_DENIED" ? 403 : response.error?.code === "MODEL_ERROR" || response.error?.code === "UNSUPPORTED_MODEL" || response.error?.code === "API_NOT_FOUND" ? 404 : response.error?.code === "TIMEOUT" ? 504 : response.error?.code === "EMPTY_PROMPT" || response.error?.code === "PROMPT_TOO_LONG" || response.error?.code === "INVALID_MODEL_ID" || response.error?.code === "INVALID_JSON" || response.error?.code === "INVALID_REQUEST" ? 400 : 500;
    return res.status(statusCode).json(response);
  } catch (err) {
    logGeminiDiagnostic({
      endpoint: "/api/interpret",
      err,
      configuredModel: resolveGeminiModel(),
      hasApiKey: Boolean(typeof process !== "undefined" && process.env?.GEMINI_API_KEY),
      endpointType: "interpret"
    });
    return res.status(500).json({
      success: false,
      error: {
        code: "GENERAL_ERROR",
        message: "An unexpected server error occurred during scenario interpretation."
      }
    });
  }
}
export {
  handler as default
};
