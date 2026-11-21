import { Scenario, ScenarioCategory } from '@/types/scenarios';

export const SCENARIO_CATEGORIES: Array<{ id: 'All' | ScenarioCategory; label: string }> = [
  { id: 'All', label: 'All Scenarios' },
  { id: 'Finance', label: 'Finance' },
  { id: 'Education & Productivity', label: 'Education & Productivity' },
  { id: 'Business', label: 'Business' },
];

export const SCENARIO_CATALOGUE: Scenario[] = [
  {
    id: 'compound-growth',
    title: 'Compound Growth',
    category: 'Finance',
    icon: 'trending-up',
    featured: true,
    description:
      'Explore how an initial amount, recurring contributions, growth assumptions and time influence projected financial growth.',
    whatItExplores:
      'Models long-term wealth accumulation by compounding periodic investment returns and continuous contributions over multi-year projection horizons.',
    variables: [
      { name: 'Initial amount', description: 'Starting capital invested at inception', defaultUnit: '$' },
      { name: 'Monthly contribution', description: 'Recurring savings or deposit amount added each month', defaultUnit: '$/mo' },
      { name: 'Annual growth rate', description: 'Assumed average yearly investment return', defaultUnit: '%' },
      { name: 'Duration', description: 'Total investment time horizon', defaultUnit: 'Years' },
    ],
    assumptions: [
      'Returns compound consistently on an annualized schedule.',
      'Contributions are deposited on a regular monthly frequency.',
      'All dividends and capital gains are automatically reinvested without interim liquidation.',
    ],
    limitations: [
      'Excludes dynamic tax bracket changes, capital gains liabilities, or currency volatility.',
      'Past market indices and annualized benchmarks do not guarantee future compounding.',
    ],
    keywords: [
      'finance',
      'compound',
      'growth',
      'investment',
      'savings',
      'interest',
      'wealth',
      'portfolio',
      'capital',
      'future',
    ],
  },
  {
    id: 'study-productivity',
    title: 'Study & Productivity',
    category: 'Education & Productivity',
    icon: 'book-open',
    featured: true,
    description:
      'Explore how available study time, consistency and duration influence accumulated productive study hours.',
    whatItExplores:
      'Simulates skill mastery and knowledge acquisition milestones based on daily focused hours, weekly session commitment, and realistic adherence consistency.',
    variables: [
      { name: 'Daily study hours', description: 'Target deliberate study allocation per active day', defaultUnit: 'Hours/day' },
      { name: 'Available days', description: 'Number of dedicated study days committed per week', defaultUnit: 'Days/week' },
      { name: 'Consistency assumption', description: 'Realistic schedule adherence probability', defaultUnit: '%' },
      { name: 'Duration', description: 'Projected study or preparation timeframe', defaultUnit: 'Months' },
    ],
    assumptions: [
      'Linear accumulation of skill mastery per deliberate, distraction-free study hour.',
      'Consistency factor accounts for routine interruptions, rest days, and recovery variance.',
    ],
    limitations: [
      'Does not directly measure deep retention quality or individual cognitive difficulty thresholds.',
      'Real-world schedule adherence may experience nonlinear disruption during burnout or external obligations.',
    ],
    keywords: [
      'study',
      'productivity',
      'education',
      'learning',
      'hours',
      'habits',
      'skills',
      'focus',
      'time',
      'consistency',
    ],
  },
  {
    id: 'business-pricing',
    title: 'Business Pricing',
    category: 'Business',
    icon: 'briefcase',
    featured: true,
    description:
      'Explore how pricing, customer demand, costs and operating expenses influence business revenue and profit.',
    whatItExplores:
      'Analyzes gross and net operating margins by evaluating the sensitivity of unit price variations against customer acquisition rates, variable fulfillment, and fixed overhead absorption.',
    variables: [
      { name: 'Product price', description: 'Unit retail price or monthly recurring subscription fee', defaultUnit: '$' },
      { name: 'Number of customers', description: 'Expected active subscriber base or unit volume sold', defaultUnit: 'Units' },
      { name: 'Variable cost', description: 'Direct fulfillment or delivery cost per unit sold', defaultUnit: '$/unit' },
      { name: 'Fixed costs', description: 'Monthly recurring overhead, salaries, and operating expenses', defaultUnit: '$/mo' },
      { name: 'Expected demand adjustment', description: 'User-specified percentage adjustment to baseline monthly customer volume', defaultUnit: '%' },
    ],
    assumptions: [
      'Customer volume is based on baseline customer units and any user-specified percentage adjustment.',
      'Fixed operating overhead remains static within the defined operational volume tiers.',
    ],
    limitations: [
      'Does not model unexpected supply chain disruptions, vendor price renegotiations, or sudden competitor price slashing.',
    ],
    keywords: [
      'business',
      'pricing',
      'revenue',
      'profit',
      'margin',
      'costs',
      'startup',
      'saas',
      'customers',
      'elasticity',
    ],
  },
];

export function getScenarioById(id: string): Scenario | undefined {
  return SCENARIO_CATALOGUE.find((s) => s.id === id);
}

export function filterScenarios(
  scenarios: Scenario[],
  query: string,
  category: 'All' | ScenarioCategory
): Scenario[] {
  const normalizedQuery = query.trim().toLowerCase();

  return scenarios.filter((scenario) => {
    // Category match
    const matchesCategory = category === 'All' || scenario.category === category;
    if (!matchesCategory) return false;

    // Search query match
    if (!normalizedQuery) return true;

    const matchesTitle = scenario.title.toLowerCase().includes(normalizedQuery);
    const matchesDesc = scenario.description.toLowerCase().includes(normalizedQuery);
    const matchesWhat = scenario.whatItExplores.toLowerCase().includes(normalizedQuery);
    const matchesKeywords = scenario.keywords.some((k) => k.toLowerCase().includes(normalizedQuery));
    const matchesVars = scenario.variables.some((v) =>
      v.name.toLowerCase().includes(normalizedQuery) || v.description.toLowerCase().includes(normalizedQuery)
    );

    return matchesTitle || matchesDesc || matchesWhat || matchesKeywords || matchesVars;
  });
}
