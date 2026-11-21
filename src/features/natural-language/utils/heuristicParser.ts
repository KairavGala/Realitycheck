import {
  ScenarioInterpretation,
  SupportedModelId,
  MissingInputItem,
  AmbiguousFieldItem,
} from '../types/interpretation';

/**
 * Normalizes Indian currency expressions and units into pure numbers.
 * Supports:
 * - "5 lakhs" / "5 lacs" -> 500000
 * - "1.5 crore" / "1 crore" -> 15000000 / 10000000
 * - "10k" / "5k" -> 10000 / 5000
 * - "₹50,000" / "Rs. 50,000" -> 50000
 */
export function normalizeIndianNumber(text: string): number | null {
  // Strip currency prefixes, suffixes, commas, and excess spaces, keeping dots and multiplier words
  const clean = text
    .replace(/₹/g, '')
    .replace(/\brs\.?\s*/gi, '')
    .replace(/\brupees?\b/gi, '')
    .replace(/\binr\b/gi, '')
    .replace(/\bbucks\b/gi, '')
    .replace(/,/g, '')
    .trim()
    .toLowerCase();

  const croreMatch = clean.match(/([\d.]+)\s*(?:crores?|cr)\b/i);
  if (croreMatch) {
    const val = parseFloat(croreMatch[1]);
    return Number.isFinite(val) ? val * 10_000_000 : null;
  }

  const lakhMatch = clean.match(/([\d.]+)\s*(?:lakhs?|lacs?)\b/i);
  if (lakhMatch) {
    const val = parseFloat(lakhMatch[1]);
    return Number.isFinite(val) ? val * 100_000 : null;
  }

  const kMatch = clean.match(/([\d.]+)\s*k\b/i);
  if (kMatch) {
    const val = parseFloat(kMatch[1]);
    return Number.isFinite(val) ? val * 1_000 : null;
  }

  const numMatch = clean.match(/([\d.]+)/);
  if (numMatch) {
    const val = parseFloat(numMatch[1]);
    return Number.isFinite(val) ? val : null;
  }

  return null;
}

/**
 * Detects the most appropriate simulation model from keywords and intent.
 */
export function detectModelIntent(prompt: string, preferredModelId?: SupportedModelId): SupportedModelId {
  if (preferredModelId) {
    return preferredModelId;
  }

  const lower = prompt.toLowerCase();

  // Study & Productivity indicators
  const studyKeywords = ['study', 'hours daily', 'days a week', 'days/week', 'consistency', 'preparation', 'exam', 'hours every day', 'focus time'];
  if (studyKeywords.some((kw) => lower.includes(kw))) {
    return 'study-productivity';
  }

  // Business Pricing indicators
  const businessKeywords = ['sell', 'selling price', 'product', 'unit cost', 'units', 'fixed expenses', 'fixed costs', 'customers per month', 'variable cost', 'units per month', 'overhead'];
  if (businessKeywords.some((kw) => lower.includes(kw))) {
    return 'business-pricing';
  }

  // Default to Compound Growth for financial/investment queries
  return 'compound-growth';
}

export const parseIndianNumber = normalizeIndianNumber;
export const classifyModelByPrompt = detectModelIntent;

/**
 * Deterministic heuristic interpreter for scenario descriptions.
 * Used for offline verification, testing, and fallback when GEMINI_API_KEY is not configured.
 */
export function interpretScenarioHeuristic(
  prompt: string,
  preferredModelId?: SupportedModelId
): ScenarioInterpretation {
  const modelId = detectModelIntent(prompt, preferredModelId);

  if (modelId === 'compound-growth') {
    // 1. Initial Amount extraction
    let initialAmount: number | null = null;
    let initialSnippet: string | undefined = undefined;
    const initialMatches = [
      /(?:saved|have|invested|starting with|initial(?:ly)?|principal|corpus)(?:\s+(?:is|of|about|around))?\s*(?:₹|Rs\.?|INR\s*)?\s*([\d,.]+\s*(?:lakhs?|lacs?|crores?|cr|k)?)(?:\s*(?:rupees?|rs\.?|inr|bucks))?/i,
      /(?:₹|Rs\.?|INR\s*)\s*([\d,.]+\s*(?:lakhs?|lacs?|crores?|cr|k)?)(?:\s*(?:rupees?|rs\.?|inr|bucks))?\s*(?:saved|invested already|in bank|initial(?:ly)?|starting|upfront)/i,
      /([\d,.]+\s*(?:lakhs?|lacs?|crores?|cr|k)?)\s*(?:rupees?|rs\.?|inr|bucks)\s*(?:saved|invested|starting|in bank|initial(?:ly)?|upfront)/i,
      /([\d,.]+\s*(?:lakhs?|lacs?|crores?|cr|k))\s*(?:saved|invested)/i,
    ];
    for (const regex of initialMatches) {
      const match = prompt.match(regex);
      if (match) {
        initialAmount = normalizeIndianNumber(match[1]);
        initialSnippet = match[0];
        break;
      }
    }

    // 2. Monthly Contribution extraction
    let monthlyContribution: number | null = null;
    let monthlySnippet: string | undefined = undefined;
    const monthlyMatches = [
      /(?:invest|add|save|contribute|put in|deposit)(?:\s+(?:about|around|approx(?:\.|imately)?))?\s*(?:₹|Rs\.?|INR\s*)?\s*([\d,.]+\s*(?:lakhs?|lacs?|crores?|cr|k)?)(?:\s*(?:rupees?|rs\.?|inr|bucks))?\s*(?:every month|per month|monthly|\/month|\/mo|a month|each month)/i,
      /(?:₹|Rs\.?|INR\s*)\s*([\d,.]+\s*(?:lakhs?|lacs?|crores?|cr|k)?)(?:\s*(?:rupees?|rs\.?|inr|bucks))?\s*(?:every month|per month|monthly|\/month|\/mo|a month|each month)/i,
      /([\d,.]+\s*(?:lakhs?|lacs?|crores?|cr|k)?)\s*(?:rupees?|rs\.?|inr|bucks)\s*(?:every month|per month|monthly|\/month|\/mo|a month|each month)/i,
      /([\d,.]+\s*(?:k|lakhs?|lacs?|crores?|cr)?)\s*(?:every month|per month|monthly|\/month|\/mo|a month|each month)/i,
      /(?:monthly|per month)\s+(?:savings?|contribution|investment|deposit)?(?:\s+(?:of|is|about|around))?\s*(?:₹|Rs\.?|INR\s*)?\s*([\d,.]+\s*(?:lakhs?|lacs?|crores?|cr|k)?)(?:\s*(?:rupees?|rs\.?|inr|bucks))?/i,
    ];
    for (const regex of monthlyMatches) {
      const match = prompt.match(regex);
      if (match) {
        monthlyContribution = normalizeIndianNumber(match[1]);
        monthlySnippet = match[0];
        break;
      }
    }

    // 3. Annual Growth Rate extraction
    let annualGrowthRate: number | null = null;
    let rateSnippet: string | undefined = undefined;
    const rateMatch = prompt.match(/([\d.]+)\s*%\s*(?:annual|growth|return|interest|cagr)?/i);
    if (rateMatch) {
      annualGrowthRate = parseFloat(rateMatch[1]);
      rateSnippet = rateMatch[0];
    }

    // 4. Duration extraction (years)
    let duration: number | null = null;
    let durationSnippet: string | undefined = undefined;
    const yearMatch = prompt.match(/(\d+)\s*(?:years?|yrs?)\b/i);
    if (yearMatch) {
      duration = parseInt(yearMatch[1], 10);
      durationSnippet = yearMatch[0];
    } else {
      const monthMatch = prompt.match(/(\d+)\s*(?:months?|mos)\b(?!ly)/i);
      if (monthMatch) {
        duration = Math.round((parseInt(monthMatch[1], 10) / 12) * 10) / 10;
        durationSnippet = monthMatch[0];
      }
    }

    const missingInputs: MissingInputItem[] = [];
    const ambiguousFields: AmbiguousFieldItem[] = [];

    if (initialAmount === null) {
      missingInputs.push({
        fieldId: 'initialAmount',
        label: 'Initial Amount',
        description: 'Starting principal invested at inception.',
        defaultValue: 10000,
        unit: 'INR',
        suggestedPrompt: 'I have ₹50,000 saved initially...',
      });
    }

    if (monthlyContribution === null) {
      missingInputs.push({
        fieldId: 'monthlyContribution',
        label: 'Monthly Contribution',
        description: 'Recurring monthly deposit amount.',
        defaultValue: 2000,
        unit: 'INR',
        suggestedPrompt: '...and can invest ₹5,000 every month',
      });
    }

    if (annualGrowthRate === null) {
      missingInputs.push({
        fieldId: 'annualGrowthRate',
        label: 'Annual Growth Rate',
        description: 'Assumed annual compounding growth rate.',
        defaultValue: 8,
        unit: '%',
        suggestedPrompt: '...assuming an 8% annual return',
      });
    }

    if (duration === null) {
      missingInputs.push({
        fieldId: 'duration',
        label: 'Investment Duration',
        description: 'Total timeframe of the investment in years.',
        defaultValue: 10,
        unit: 'years',
        suggestedPrompt: '...over the next 10 years',
      });
    }

    const confidence =
      [initialAmount, monthlyContribution, annualGrowthRate, duration].filter((v) => v !== null).length / 4;

    return {
      selectedModelId: 'compound-growth',
      confidence: Math.max(0.6, confidence),
      interpretationSummary:
        'You want to estimate how an initial investment and recurring monthly contributions accumulate over time under compound interest.',
      extractedInputs: {
        initialAmount: {
          value: initialAmount ?? 10000,
          source: initialAmount !== null ? 'provided' : 'default',
          label: 'Initial Amount',
          unit: 'INR',
          originalTextSnippet: initialSnippet,
        },
        monthlyContribution: {
          value: monthlyContribution ?? 2000,
          source: monthlyContribution !== null ? 'provided' : 'default',
          label: 'Monthly Contribution',
          unit: 'INR',
          originalTextSnippet: monthlySnippet,
        },
        annualGrowthRate: {
          value: annualGrowthRate ?? 8,
          source: annualGrowthRate !== null ? 'provided' : 'default',
          label: 'Annual Growth Rate',
          unit: '%',
          originalTextSnippet: rateSnippet,
        },
        duration: {
          value: duration ?? 10,
          source: duration !== null ? 'provided' : 'default',
          label: 'Investment Duration',
          unit: 'years',
          originalTextSnippet: durationSnippet,
        },
      },
      missingInputs,
      ambiguousFields,
      assumptions: [
        'Growth is compounded monthly based on the annual growth rate.',
        'Monthly contributions occur reliably at the end of each monthly period.',
        'Inflation, taxes, and transaction fees are excluded from this deterministic model.',
      ],
      clarificationQuestions: missingInputs.map(
        (m) => `What value would you like for ${m.label}? (Default: ${m.defaultValue} ${m.unit || ''})`
      ),
    };
  }

  if (modelId === 'study-productivity') {
    // 1. Daily study hours
    let dailyStudyHours: number | null = null;
    let dailySnippet: string | undefined = undefined;
    const dailyMatch = prompt.match(/([\d.]+)\s*(?:hours?|hrs?)\s*(?:every day|per day|daily|\/day|each day)/i);
    if (dailyMatch) {
      dailyStudyHours = parseFloat(dailyMatch[1]);
      dailySnippet = dailyMatch[0];
    }

    // 2. Study days per week
    let studyDaysPerWeek: number | null = null;
    let daysSnippet: string | undefined = undefined;
    const daysMatch = prompt.match(/(\d+)\s*(?:days?|dys?)\s*(?:a week|per week|weekly|\/week|\/wk)/i);
    if (daysMatch) {
      studyDaysPerWeek = parseInt(daysMatch[1], 10);
      daysSnippet = daysMatch[0];
    }

    // 3. Consistency rate (adherence)
    let consistencyRate: number | null = null;
    let consistencySnippet: string | undefined = undefined;
    const consistencyMatch =
      prompt.match(/([\d.]+)\s*%\s*(?:consistency|adherence|reliable|schedule)/i) ||
      prompt.match(/(?:consistency|adherence|reliable)\s*(?:of|at|rate|is)?\s*([\d.]+)\s*%/i);
    if (consistencyMatch) {
      consistencyRate = parseFloat(consistencyMatch[1] || consistencyMatch[2]);
      consistencySnippet = consistencyMatch[0];
    }

    // 4. Duration in weeks
    let durationWeeks: number | null = null;
    let weeksSnippet: string | undefined = undefined;
    const weeksMatch = prompt.match(/(\d+)\s*(?:weeks?|wks?)\b/i);
    if (weeksMatch) {
      durationWeeks = parseInt(weeksMatch[1], 10);
      weeksSnippet = weeksMatch[0];
    } else {
      const monthsMatch = prompt.match(/(\d+)\s*(?:months?|mos)\b(?!ly)/i);
      if (monthsMatch) {
        durationWeeks = parseInt(monthsMatch[1], 10) * 4;
        weeksSnippet = monthsMatch[0];
      }
    }

    const missingInputs: MissingInputItem[] = [];
    if (dailyStudyHours === null) {
      missingInputs.push({
        fieldId: 'dailyStudyHours',
        label: 'Daily Study Hours',
        description: 'Target hours of focused study per active day.',
        defaultValue: 4,
        unit: 'Hours/day',
        suggestedPrompt: 'I plan to study 4 hours daily...',
      });
    }

    if (studyDaysPerWeek === null) {
      missingInputs.push({
        fieldId: 'studyDaysPerWeek',
        label: 'Study Days per Week',
        description: 'Number of study days planned per 7-day week (1 to 7).',
        defaultValue: 6,
        unit: 'Days/week',
        suggestedPrompt: '...for 6 days a week',
      });
    }

    if (consistencyRate === null) {
      missingInputs.push({
        fieldId: 'consistencyRate',
        label: 'Consistency Rate',
        description: 'Estimated adherence percentage (0% to 100%).',
        defaultValue: 80,
        unit: '%',
        suggestedPrompt: '...maintaining 80% consistency',
      });
    }

    if (durationWeeks === null) {
      missingInputs.push({
        fieldId: 'durationWeeks',
        label: 'Target Duration',
        description: 'Preparation timeline in weeks.',
        defaultValue: 12,
        unit: 'Weeks',
        suggestedPrompt: '...over a 12-week timeframe',
      });
    }

    return {
      selectedModelId: 'study-productivity',
      confidence: 0.85,
      interpretationSummary:
        'You want to simulate cumulative focused study hours and schedule adherence over a preparation timeline.',
      extractedInputs: {
        dailyStudyHours: {
          value: dailyStudyHours ?? 4,
          source: dailyStudyHours !== null ? 'provided' : 'default',
          label: 'Daily Study Hours',
          unit: 'Hours/day',
          originalTextSnippet: dailySnippet,
        },
        studyDaysPerWeek: {
          value: studyDaysPerWeek ?? 6,
          source: studyDaysPerWeek !== null ? 'provided' : 'default',
          label: 'Study Days per Week',
          unit: 'Days/week',
          originalTextSnippet: daysSnippet,
        },
        consistencyRate: {
          value: consistencyRate ?? 80,
          source: consistencyRate !== null ? 'provided' : 'default',
          label: 'Consistency Rate (%)',
          unit: '%',
          originalTextSnippet: consistencySnippet,
        },
        durationWeeks: {
          value: durationWeeks ?? 12,
          source: durationWeeks !== null ? 'provided' : 'default',
          label: 'Duration (Weeks)',
          unit: 'Weeks',
          originalTextSnippet: weeksSnippet,
        },
      },
      missingInputs,
      ambiguousFields: [],
      assumptions: [
        'Expected hours represent scheduled hours adjusted linearly by your adherence consistency rate.',
        'Schedule commitments remain uniform across each week of the projection.',
        'This model projects time allocation only; it does not predict exam percentiles, grades, or memory retention.',
      ],
      clarificationQuestions: missingInputs.map(
        (m) => `What value would you like for ${m.label}? (Default: ${m.defaultValue} ${m.unit || ''})`
      ),
    };
  }

  // Business Pricing
  // 1. Selling price
  let sellingPrice: number | null = null;
  let priceSnippet: string | undefined = undefined;
  const priceMatches = [
    /(?:selling\s+price|price|charge|pricing|sell)(?:\s+(?:is|for|at|each|of))?\s*(?:₹|Rs\.?|INR\s*)?\s*([\d,.]+\s*(?:k)?)(?:\s*(?:rupees?|rs\.?|inr|bucks))?/i,
    /(?:₹|Rs\.?|INR\s*)\s*([\d,.]+\s*(?:k)?)(?:\s*(?:rupees?|rs\.?|inr|bucks))?\s*(?:per unit|each|\/unit|price|selling)/i,
    /([\d,.]+\s*(?:k)?)\s*(?:rupees?|rs\.?|inr|bucks)\s*(?:per unit|each|\/unit)/i,
  ];
  for (const regex of priceMatches) {
    const match = prompt.match(regex);
    if (match) {
      sellingPrice = normalizeIndianNumber(match[1]);
      priceSnippet = match[0];
      break;
    }
  }

  // 2. Customers per month
  let customersPerMonth: number | null = null;
  let custSnippet: string | undefined = undefined;
  const custMatches = [
    /(\d+)\s*(?:customers?|units?|orders?|clients?|sales?)\s*(?:per month|monthly|\/month|\/mo)/i,
    /(?:expect(?:ing)?|target(?:ing)?|around|about)?\s*(\d+)\s*(?:customers?|units?|orders?|clients?)/i,
  ];
  for (const regex of custMatches) {
    const match = prompt.match(regex);
    if (match) {
      customersPerMonth = parseInt(match[1], 10);
      custSnippet = match[0];
      break;
    }
  }

  // 3. Variable cost per unit
  let variableCostPerUnit: number | null = null;
  let vcSnippet: string | undefined = undefined;
  const vcMatch = prompt.match(/(?:unit\s+costs?|costs?\s+me|direct\s+cost|production\s+cost|to\s+produce)(?:\s+(?:about|is|of))?\s*(?:₹|Rs\.?|INR\s*)?\s*([\d,.]+\s*(?:k)?)(?:\s*(?:rupees?|rs\.?|inr|bucks))?/i);
  if (vcMatch) {
    variableCostPerUnit = normalizeIndianNumber(vcMatch[1]);
    vcSnippet = vcMatch[0];
  }

  // 4. Fixed monthly costs
  let fixedMonthlyCosts: number | null = null;
  let fcSnippet: string | undefined = undefined;
  const fcMatch = prompt.match(/(?:fixed\s+(?:expenses?|costs?)|overhead|rent|salaries)(?:\s+(?:are|of|is|about))?\s*(?:₹|Rs\.?|INR\s*)?\s*([\d,.]+\s*(?:lakhs?|lacs?|k)?)(?:\s*(?:rupees?|rs\.?|inr|bucks))?/i);
  if (fcMatch) {
    fixedMonthlyCosts = normalizeIndianNumber(fcMatch[1]);
    fcSnippet = fcMatch[0];
  }

  // 5. Demand adjustment (Always 0 default unless explicitly mentioned)
  let demandAdjustmentPercent = 0;
  let demandSnippet: string | undefined = undefined;
  const demandMatch = prompt.match(/(?:demand\s+adjustment|customer\s+adjustment|volume\s+change)\s*(?:of)?\s*([+-]?\d+)\s*%/i);
  if (demandMatch) {
    demandAdjustmentPercent = parseInt(demandMatch[1], 10);
    demandSnippet = demandMatch[0];
  }

  const missingInputs: MissingInputItem[] = [];
  if (sellingPrice === null) {
    missingInputs.push({
      fieldId: 'sellingPrice',
      label: 'Selling Price per Unit',
      description: 'Retail selling price charged per unit.',
      defaultValue: 500,
      unit: 'INR',
      suggestedPrompt: 'I sell each unit for ₹600...',
    });
  }

  if (customersPerMonth === null) {
    missingInputs.push({
      fieldId: 'customersPerMonth',
      label: 'Expected Units Sold / Month',
      description: 'Expected monthly sales volume.',
      defaultValue: 100,
      unit: 'Units',
      suggestedPrompt: '...and expect 150 customers per month',
    });
  }

  if (variableCostPerUnit === null) {
    missingInputs.push({
      fieldId: 'variableCostPerUnit',
      label: 'Variable Cost per Unit',
      description: 'Direct production or fulfillment cost incurred per unit.',
      defaultValue: 200,
      unit: 'INR',
      suggestedPrompt: '...each unit costs ₹250 to produce',
    });
  }

  if (fixedMonthlyCosts === null) {
    missingInputs.push({
      fieldId: 'fixedMonthlyCosts',
      label: 'Monthly Fixed Costs',
      description: 'Monthly overhead expenses (rent, software, salaries).',
      defaultValue: 15000,
      unit: 'INR',
      suggestedPrompt: '...fixed overhead is ₹20,000 monthly',
    });
  }

  return {
    selectedModelId: 'business-pricing',
    confidence: 0.9,
    interpretationSummary:
      'You want to evaluate monthly unit economics, contribution margin, and break-even sales volume for your product or service.',
    extractedInputs: {
      sellingPrice: {
        value: sellingPrice ?? 500,
        source: sellingPrice !== null ? 'provided' : 'default',
        label: 'Selling Price per Unit',
        unit: 'INR',
        originalTextSnippet: priceSnippet,
      },
      customersPerMonth: {
        value: customersPerMonth ?? 100,
        source: customersPerMonth !== null ? 'provided' : 'default',
        label: 'Expected Units Sold / Month',
        unit: 'Units',
        originalTextSnippet: custSnippet,
      },
      variableCostPerUnit: {
        value: variableCostPerUnit ?? 200,
        source: variableCostPerUnit !== null ? 'provided' : 'default',
        label: 'Variable Cost per Unit',
        unit: 'INR',
        originalTextSnippet: vcSnippet,
      },
      fixedMonthlyCosts: {
        value: fixedMonthlyCosts ?? 15000,
        source: fixedMonthlyCosts !== null ? 'provided' : 'default',
        label: 'Monthly Fixed Costs',
        unit: 'INR',
        originalTextSnippet: fcSnippet,
      },
      demandAdjustmentPercent: {
        value: demandAdjustmentPercent,
        source: demandSnippet ? 'provided' : 'default',
        label: 'Expected Demand Adjustment (%)',
        unit: '%',
        originalTextSnippet: demandSnippet,
      },
    },
    missingInputs,
    ambiguousFields: [],
    assumptions: [
      'Selling price and variable cost per unit are assumed uniform across all customers.',
      'Expected demand adjustment is a baseline user-specified volume parameter, not an automated elasticity calculation.',
      'Break-even customer volume requires positive unit contribution margin (Price > Variable Cost).',
    ],
    clarificationQuestions: missingInputs.map(
      (m) => `What value would you like for ${m.label}? (Default: ${m.defaultValue} ${m.unit || ''})`
    ),
  };
}
