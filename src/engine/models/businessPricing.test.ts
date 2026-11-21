import { describe, it, expect, beforeEach } from 'vitest';
import {
  businessPricingModel,
  BUSINESS_PRICING_SCENARIO_ID,
  calculateBusinessPricing,
} from './businessPricing';
import {
  clearRegistry,
  registerModel,
  runSimulation,
} from '../index';

describe('Business Pricing Simulation Model (M6)', () => {
  beforeEach(() => {
    clearRegistry();
    registerModel(businessPricingModel);
  });

  // 1. Default input calculation
  it('1. calculates correct metrics with default inputs (Price: 500, Customers: 100, VC: 200, FC: 15,000)', () => {
    const rawOutput = businessPricingModel.execute({});
    const getMetric = (id: string) => rawOutput.metrics.find((m) => m.id === id);

    // Independent reference math:
    // revenue = 500 * 100 = 50,000
    // variableCosts = 200 * 100 = 20,000
    // totalCosts = 20,000 + 15,000 = 35,000
    // profit = 50,000 - 35,000 = 15,000
    // contributionPerUnit = 500 - 200 = 300
    // contributionMarginPercent = (300 / 500) * 100 = 60%
    // breakEvenCustomers = ceil(15,000 / 300) = 50

    expect(getMetric('revenue')?.value).toBe(50000);
    expect(getMetric('variableCosts')?.value).toBe(20000);
    expect(getMetric('fixedMonthlyCosts')?.value).toBe(15000);
    expect(getMetric('totalCosts')?.value).toBe(35000);
    expect(getMetric('profit')?.value).toBe(15000);
    expect(getMetric('contributionPerUnit')?.value).toBe(300);
    expect(getMetric('contributionMarginPercent')?.value).toBe(60);
    expect(getMetric('breakEvenCustomers')?.value).toBe(50);
    expect(getMetric('effectiveCustomers')?.value).toBe(100);
  });

  // 2. Revenue calculation
  it('2. verifies revenue formula (sellingPrice * customers)', () => {
    const res = calculateBusinessPricing(1200, 45, 300, 10000);
    // 1200 * 45 = 54,000
    expect(res.revenue).toBe(54000);
  });

  // 3. Variable cost calculation
  it('3. verifies variable cost formula (variableCostPerUnit * customers)', () => {
    const res = calculateBusinessPricing(1000, 80, 350, 20000);
    // 350 * 80 = 28,000
    expect(res.variableCosts).toBe(28000);
  });

  // 4. Fixed cost calculation
  it('4. verifies fixed costs are properly reflected and isolated', () => {
    const res = calculateBusinessPricing(800, 50, 200, 45000);
    expect(res.totalCosts).toBe(200 * 50 + 45000); // 55,000
  });

  // 5. Total cost calculation
  it('5. verifies total cost calculation (variableCosts + fixedMonthlyCosts)', () => {
    const res = calculateBusinessPricing(600, 120, 250, 18000);
    // variable: 250 * 120 = 30,000; fixed: 18,000 -> total: 48,000
    expect(res.totalCosts).toBe(48000);
  });

  // 6. Positive profit
  it('6. calculates positive operating profit when revenue exceeds total costs', () => {
    const res = calculateBusinessPricing(1000, 100, 400, 30000);
    // rev = 100,000; totalCosts = 40,000 + 30,000 = 70,000 -> profit = 30,000
    expect(res.profit).toBe(30000);
    expect(res.profit).toBeGreaterThan(0);
  });

  // 7. Zero profit (exact break-even volume)
  it('7. calculates exactly zero profit at exact break-even customer volume', () => {
    // sellingPrice: 500, VC: 200 -> contribution = 300
    // fixed: 15,000 -> break-even customers = 15000 / 300 = 50
    const res = calculateBusinessPricing(500, 50, 200, 15000);
    // rev: 25,000; totalCosts: 10,000 + 15,000 = 25,000
    expect(res.profit).toBe(0);
  });

  // 8. Negative profit (operating loss)
  it('8. calculates negative operating profit (loss) when below break-even', () => {
    // customers = 30 (below break-even 50)
    const res = calculateBusinessPricing(500, 30, 200, 15000);
    // rev: 15,000; totalCosts: 6,000 + 15,000 = 21,000 -> profit: -6,000
    expect(res.profit).toBe(-6000);
    expect(res.profit).toBeLessThan(0);
  });

  // 9. Contribution margin
  it('9. verifies contribution per unit and contribution margin percentage', () => {
    const res = calculateBusinessPricing(800, 100, 200, 10000);
    // contributionPerUnit: 800 - 200 = 600
    // marginPercent: (600 / 800) * 100 = 75%
    expect(res.contributionPerUnit).toBe(600);
    expect(res.contributionMarginPercent).toBe(75);
  });

  // 10. Break-even customer count
  it('10. calculates ceiling of break-even customer count when fractional', () => {
    // selling: 100, VC: 30 -> contribution = 70
    // fixed: 1000 -> 1000 / 70 = 14.2857 -> ceil = 15
    const res = calculateBusinessPricing(100, 20, 30, 1000);
    expect(res.breakEvenCustomers).toBe(15);
    expect(res.isBreakEvenAchievable).toBe(true);
  });

  // 11. Zero fixed costs
  it('11. handles zero fixed costs correctly (break-even customers is 0)', () => {
    const res = calculateBusinessPricing(500, 10, 200, 0);
    expect(res.breakEvenCustomers).toBe(0);
    expect(res.isBreakEvenAchievable).toBe(true);
    expect(res.profit).toBe(3000);
  });

  // 12. Variable cost equal to selling price
  it('12. handles variable cost equal to selling price (0 margin, break-even unachievable)', () => {
    const res = calculateBusinessPricing(500, 100, 500, 15000);
    expect(res.contributionPerUnit).toBe(0);
    expect(res.contributionMarginPercent).toBe(0);
    expect(res.isBreakEvenAchievable).toBe(false);
    expect(res.breakEvenCustomers).toBeNull();
    // rev: 50,000; totalCosts: 50,000 + 15,000 = 65,000 -> profit: -15,000
    expect(res.profit).toBe(-15000);

    const out = businessPricingModel.execute({
      sellingPrice: 500,
      customersPerMonth: 100,
      variableCostPerUnit: 500,
      fixedMonthlyCosts: 15000,
    });
    const beMetric = out.metrics.find((m) => m.id === 'breakEvenCustomers');
    expect(beMetric?.value).toBe('Not Achievable');
  });

  // 13. Variable cost greater than selling price
  it('13. handles variable cost strictly exceeding selling price safely (negative margin, loss on every unit)', () => {
    const res = calculateBusinessPricing(400, 100, 500, 10000);
    // contributionPerUnit: 400 - 500 = -100
    // marginPercent: (-100 / 400) * 100 = -25%
    expect(res.contributionPerUnit).toBe(-100);
    expect(res.contributionMarginPercent).toBe(-25);
    expect(res.isBreakEvenAchievable).toBe(false);
    expect(res.breakEvenCustomers).toBeNull();
    // rev: 40,000; totalCosts: 50,000 + 10,000 = 60,000 -> profit: -20,000
    expect(res.profit).toBe(-20000);
  });

  // 14. Zero customers
  it('14. handles zero customers safely (0 revenue, 0 variable cost, profit = -fixed costs)', () => {
    const res = calculateBusinessPricing(500, 0, 200, 25000);
    expect(res.revenue).toBe(0);
    expect(res.variableCosts).toBe(0);
    expect(res.totalCosts).toBe(25000);
    expect(res.profit).toBe(-25000);
    expect(res.contributionPerUnit).toBe(300);
    expect(res.breakEvenCustomers).toBe(84); // ceil(25000 / 300) = 84
  });

  // 15. Invalid inputs and boundaries
  it('15. rejects invalid selling prices, negative costs, negative customers, and non-finite inputs', () => {
    expect(() => businessPricingModel.execute({ sellingPrice: 0 })).toThrow();
    expect(() => businessPricingModel.execute({ sellingPrice: -50 })).toThrow();
    expect(() => businessPricingModel.execute({ sellingPrice: NaN })).toThrow();

    expect(() => businessPricingModel.execute({ customersPerMonth: -1 })).toThrow();
    expect(() => businessPricingModel.execute({ customersPerMonth: 2.5 })).toThrow();

    expect(() => businessPricingModel.execute({ variableCostPerUnit: -10 })).toThrow();
    expect(() => businessPricingModel.execute({ fixedMonthlyCosts: -500 })).toThrow();

    expect(() => businessPricingModel.execute({ demandAdjustmentPercent: -150 })).toThrow();
    expect(() => businessPricingModel.execute({ demandAdjustmentPercent: 150 })).toThrow();
    expect(() => businessPricingModel.execute({ demandAdjustmentPercent: NaN })).toThrow();
  });

  // 16. Demand adjustment behaviour
  it('16. adjusts effective customers deterministically when demandAdjustmentPercent is provided', () => {
    // 16a. Zero adjustment: volume unchanged
    const zeroAdj = calculateBusinessPricing(500, 100, 200, 15000, 0);
    expect(zeroAdj.effectiveCustomers).toBe(100);
    expect(zeroAdj.revenue).toBe(50000);
    expect(zeroAdj.profit).toBe(15000);

    // 16b. Positive adjustment: +25% on 100 -> 125 customers
    const posAdj = calculateBusinessPricing(500, 100, 200, 15000, 25);
    expect(posAdj.effectiveCustomers).toBe(125);
    expect(posAdj.revenue).toBe(62500); // 500 * 125
    expect(posAdj.variableCosts).toBe(25000); // 200 * 125
    expect(posAdj.totalCosts).toBe(40000); // 25000 + 15000
    expect(posAdj.profit).toBe(22500); // 62500 - 40000

    // 16c. Negative adjustment: -20% on 100 -> 80 customers
    const negAdj = calculateBusinessPricing(500, 100, 200, 15000, -20);
    expect(negAdj.effectiveCustomers).toBe(80);
    expect(negAdj.revenue).toBe(40000); // 500 * 80
    expect(negAdj.variableCosts).toBe(16000); // 200 * 80
    expect(negAdj.totalCosts).toBe(31000); // 16000 + 15000
    expect(negAdj.profit).toBe(9000); // 40000 - 31000

    // 16d. Complete drop: -100% on 100 -> 0 customers
    const maxDrop = calculateBusinessPricing(500, 100, 200, 15000, -100);
    expect(maxDrop.effectiveCustomers).toBe(0);
    expect(maxDrop.revenue).toBe(0);
    expect(maxDrop.variableCosts).toBe(0);
    expect(maxDrop.totalCosts).toBe(15000);
    expect(maxDrop.profit).toBe(-15000);

    // 16e. Rounding behaviour: 105 customers with +10% -> 105 * 1.1 = 115.5 -> round to 116
    const roundAdj = calculateBusinessPricing(500, 105, 200, 15000, 10);
    expect(roundAdj.effectiveCustomers).toBe(116);
    expect(roundAdj.revenue).toBe(58000);

    // 16f. Model execution with demandAdjustmentPercent
    const modelOut = businessPricingModel.execute({
      sellingPrice: 500,
      customersPerMonth: 100,
      variableCostPerUnit: 200,
      fixedMonthlyCosts: 15000,
      demandAdjustmentPercent: 20,
    });
    const effCustMetric = modelOut.metrics.find((m) => m.id === 'effectiveCustomers');
    expect(effCustMetric?.value).toBe(120);

    // 16g. Backwards compatibility alias: demandResponsePercent
    const legacyOut = businessPricingModel.execute({
      sellingPrice: 500,
      customersPerMonth: 100,
      variableCostPerUnit: 200,
      fixedMonthlyCosts: 15000,
      demandResponsePercent: -20,
    });
    const legacyEffMetric = legacyOut.metrics.find((m) => m.id === 'effectiveCustomers');
    expect(legacyEffMetric?.value).toBe(80);
  });

  // 17. Deterministic repeated execution
  it('17. guarantees identical results across repeated executions with identical inputs', () => {
    const run1 = businessPricingModel.execute({
      sellingPrice: 750,
      customersPerMonth: 200,
      variableCostPerUnit: 300,
      fixedMonthlyCosts: 25000,
    });
    const run2 = businessPricingModel.execute({
      sellingPrice: 750,
      customersPerMonth: 200,
      variableCostPerUnit: 300,
      fixedMonthlyCosts: 25000,
    });

    expect(run1.metrics).toEqual(run2.metrics);
    expect(run1.series).toEqual(run2.series);
  });

  // 18. Execution through the actual engine runner
  it('18. executes successfully through runSimulation and conforms to result schema', () => {
    const response = runSimulation(BUSINESS_PRICING_SCENARIO_ID, {
      sellingPrice: 500,
      customersPerMonth: 100,
      variableCostPerUnit: 200,
      fixedMonthlyCosts: 15000,
    });

    expect(response.success).toBe(true);
    expect(response.result).toBeDefined();
    expect(response.result?.scenarioId).toBe(BUSINESS_PRICING_SCENARIO_ID);
    expect(response.result?.status).toBe('success');
    expect(response.result?.metrics.length).toBeGreaterThanOrEqual(8);
    expect(response.result?.series).toEqual([]);
    expect(response.result?.assumptions.length).toBeGreaterThan(0);
    expect(response.result?.limitations.length).toBeGreaterThan(0);
  });
});
