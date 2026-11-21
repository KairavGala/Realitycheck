import { describe, it, expect } from 'vitest';
import {
  interpretScenarioHeuristic,
  classifyModelByPrompt,
  parseIndianNumber,
} from './heuristicParser';

describe('heuristicParser', () => {
  describe('parseIndianNumber', () => {
    it('parses direct numbers', () => {
      expect(parseIndianNumber('1000')).toBe(1000);
      expect(parseIndianNumber('50,000')).toBe(50000);
      expect(parseIndianNumber('₹25,000')).toBe(25000);
    });

    it('parses k notation', () => {
      expect(parseIndianNumber('5k')).toBe(5000);
      expect(parseIndianNumber('50K')).toBe(50000);
    });

    it('parses lakh notation', () => {
      expect(parseIndianNumber('1 lakh')).toBe(100000);
      expect(parseIndianNumber('2.5 lakhs')).toBe(250000);
      expect(parseIndianNumber('10 lac')).toBe(1000000);
    });

    it('parses crore notation', () => {
      expect(parseIndianNumber('1 crore')).toBe(10000000);
      expect(parseIndianNumber('1.5 cr')).toBe(15000000);
    });
  });

  describe('classifyModelByPrompt', () => {
    it('classifies investment prompts as compound-growth', () => {
      expect(classifyModelByPrompt('I want to invest 10k monthly for 10 years at 12% return')).toBe(
        'compound-growth'
      );
      expect(classifyModelByPrompt('SIP savings compounding over 15 years')).toBe(
        'compound-growth'
      );
    });

    it('classifies learning prompts as study-productivity', () => {
      expect(
        classifyModelByPrompt('I plan to study 4 hours per day for 12 weeks for an exam')
      ).toBe('study-productivity');
      expect(
        classifyModelByPrompt('Prep syllabus 5 days a week with 75% consistency')
      ).toBe('study-productivity');
    });

    it('classifies business prompts as business-pricing', () => {
      expect(
        classifyModelByPrompt('I sell handmade bags for 800 with cost of 300 each')
      ).toBe('business-pricing');
      expect(
        classifyModelByPrompt('Subscription pricing of 499 with 50 customers per month and 15000 rent')
      ).toBe('business-pricing');
    });
  });

  describe('interpretScenarioHeuristic', () => {
    it('interprets complete Compound Growth prompt', () => {
      const prompt =
        'I have ₹50,000 saved and can invest ₹5,000 every month for 10 years. Show me what happens at 8% annual growth.';
      const result = interpretScenarioHeuristic(prompt);

      expect(result.selectedModelId).toBe('compound-growth');
      expect(result.confidence).toBeGreaterThanOrEqual(0.7);

      expect(result.extractedInputs.initialAmount.value).toBe(50000);
      expect(result.extractedInputs.initialAmount.source).toBe('provided');

      expect(result.extractedInputs.monthlyContribution.value).toBe(5000);
      expect(result.extractedInputs.monthlyContribution.source).toBe('provided');

      expect(result.extractedInputs.annualGrowthRate.value).toBe(8);
      expect(result.extractedInputs.annualGrowthRate.source).toBe('provided');

      expect(result.extractedInputs.duration.value).toBe(10);
      expect(result.extractedInputs.duration.source).toBe('provided');
    });

    it('interprets Study & Productivity prompt with defaults for omitted fields', () => {
      const prompt = 'I want to study 5 hours daily for 16 weeks.';
      const result = interpretScenarioHeuristic(prompt);

      expect(result.selectedModelId).toBe('study-productivity');
      expect(result.extractedInputs.dailyStudyHours.value).toBe(5);
      expect(result.extractedInputs.dailyStudyHours.source).toBe('provided');

      expect(result.extractedInputs.durationWeeks.value).toBe(16);
      expect(result.extractedInputs.durationWeeks.source).toBe('provided');

      // Defaulted studyDaysPerWeek and consistencyRate
      expect(result.extractedInputs.studyDaysPerWeek.source).toBe('default');
      expect(result.extractedInputs.consistencyRate.source).toBe('default');

      // Missing inputs reported for omitted fields
      expect(result.missingInputs.length).toBeGreaterThanOrEqual(1);
    });

    it('interprets Business Pricing prompt', () => {
      const prompt =
        'Selling price is ₹999, unit cost ₹350, rent is 20000 per month, expecting 100 customers.';
      const result = interpretScenarioHeuristic(prompt);

      expect(result.selectedModelId).toBe('business-pricing');
      expect(result.extractedInputs.sellingPrice.value).toBe(999);
      expect(result.extractedInputs.sellingPrice.source).toBe('provided');

      expect(result.extractedInputs.variableCostPerUnit.value).toBe(350);
      expect(result.extractedInputs.variableCostPerUnit.source).toBe('provided');

      expect(result.extractedInputs.fixedMonthlyCosts.value).toBe(20000);
      expect(result.extractedInputs.fixedMonthlyCosts.source).toBe('provided');

      expect(result.extractedInputs.customersPerMonth.value).toBe(100);
      expect(result.extractedInputs.customersPerMonth.source).toBe('provided');
    });

    it('honors preferredModelId if passed', () => {
      const prompt = 'I have 10000 and 500 hours';
      const result = interpretScenarioHeuristic(prompt, 'study-productivity');
      expect(result.selectedModelId).toBe('study-productivity');
    });

    describe('Regression Tests: Currency and Amount Extraction', () => {
      it('accurately extracts 20000 rupees monthly (regression test for 10x discrepancy)', () => {
        const prompt = 'I want to save 20000 rupees monthly at 10% interest for 5 years';
        const result = interpretScenarioHeuristic(prompt);

        expect(result.selectedModelId).toBe('compound-growth');
        expect(result.extractedInputs.monthlyContribution.value).toBe(20000);
        expect(result.extractedInputs.monthlyContribution.source).toBe('provided');
        expect(result.extractedInputs.annualGrowthRate.value).toBe(10);
        expect(result.extractedInputs.annualGrowthRate.source).toBe('provided');
        expect(result.extractedInputs.duration.value).toBe(5);
        expect(result.extractedInputs.duration.source).toBe('provided');
        // Initial amount is defaulted because not stated
        expect(result.extractedInputs.initialAmount.source).toBe('default');
      });

      it('extracts monthly contribution formatted as "20,000 rupees monthly"', () => {
        const prompt = 'I can save 20,000 rupees monthly over 10 years at 12%';
        const result = interpretScenarioHeuristic(prompt);
        expect(result.extractedInputs.monthlyContribution.value).toBe(20000);
        expect(result.extractedInputs.monthlyContribution.source).toBe('provided');
      });

      it('extracts monthly contribution formatted as "₹20,000/month"', () => {
        const prompt = 'I plan to invest ₹20,000/month for 15 years with 8% annual return';
        const result = interpretScenarioHeuristic(prompt);
        expect(result.extractedInputs.monthlyContribution.value).toBe(20000);
        expect(result.extractedInputs.monthlyContribution.source).toBe('provided');
      });

      it('extracts monthly contribution formatted as "Rs. 20,000 per month"', () => {
        const prompt = 'I will contribute Rs. 20,000 per month for 7 years at 9% cagr';
        const result = interpretScenarioHeuristic(prompt);
        expect(result.extractedInputs.monthlyContribution.value).toBe(20000);
        expect(result.extractedInputs.monthlyContribution.source).toBe('provided');
      });

      it('extracts monthly contribution formatted as "2,000 rupees monthly"', () => {
        const prompt = 'I want to deposit 2,000 rupees monthly for 5 years at 7%';
        const result = interpretScenarioHeuristic(prompt);
        expect(result.extractedInputs.monthlyContribution.value).toBe(2000);
        expect(result.extractedInputs.monthlyContribution.source).toBe('provided');
      });

      it('handles comma-separated numbers and currency words across initial and monthly inputs', () => {
        const prompt =
          'Starting with 1,50,000 rupees initial and contributing 25,000 rupees per month for 10 years at 11%';
        const result = interpretScenarioHeuristic(prompt);
        expect(result.extractedInputs.initialAmount.value).toBe(150000);
        expect(result.extractedInputs.initialAmount.source).toBe('provided');
        expect(result.extractedInputs.monthlyContribution.value).toBe(25000);
        expect(result.extractedInputs.monthlyContribution.source).toBe('provided');
      });

      it('extracts Business Pricing variables with rupees suffix and commas', () => {
        const prompt =
          'Sell for 1,200 rupees per unit, unit cost 450 rupees, fixed rent 35,000 rupees monthly, 250 customers per month';
        const result = interpretScenarioHeuristic(prompt);
        expect(result.selectedModelId).toBe('business-pricing');
        expect(result.extractedInputs.sellingPrice.value).toBe(1200);
        expect(result.extractedInputs.variableCostPerUnit.value).toBe(450);
        expect(result.extractedInputs.fixedMonthlyCosts.value).toBe(35000);
        expect(result.extractedInputs.customersPerMonth.value).toBe(250);
      });
    });
  });
});
