import { registerModel } from '../core/registry';
import { compoundGrowthModel } from './compoundGrowth';
import { studyProductivityModel } from './studyProductivity';
import { businessPricingModel } from './businessPricing';

export {
  compoundGrowthModel,
  COMPOUND_GROWTH_SCENARIO_ID,
  calculateCompoundGrowthPoint,
} from './compoundGrowth';

export {
  studyProductivityModel,
  STUDY_PRODUCTIVITY_SCENARIO_ID,
  calculateStudyProductivity,
} from './studyProductivity';

export {
  businessPricingModel,
  BUSINESS_PRICING_SCENARIO_ID,
  calculateBusinessPricing,
} from './businessPricing';

/**
 * Registers all core built-in simulation models into the engine model registry.
 */
export function registerBuiltinModels(): void {
  registerModel(compoundGrowthModel);
  registerModel(studyProductivityModel);
  registerModel(businessPricingModel);
}
