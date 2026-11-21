/**
 * RealityCheck - Scenario Catalogue Types
 * Module M2: Dashboard and Scenario Library
 */

export type ScenarioCategory = 'Finance' | 'Education & Productivity' | 'Business';

export interface ScenarioVariable {
  name: string;
  description: string;
  defaultUnit?: string;
}

export interface Scenario {
  id: string;
  title: string;
  description: string;
  category: ScenarioCategory;
  keywords: string[];
  icon: 'trending-up' | 'book-open' | 'briefcase';
  whatItExplores: string;
  variables: ScenarioVariable[];
  assumptions: string[];
  limitations: string[];
  featured?: boolean;
}
