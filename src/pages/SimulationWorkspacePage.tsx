import React, { useState, useMemo, useEffect } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { PageContainer } from '@/components/layout/PageContainer';
import { runSimulation } from '@/engine';
import { getScenarioById } from '@/features/scenarios/catalogue';
import { SimulationResult } from '@/types/simulation';
import { SimulationWorkspaceHeader } from '@/features/simulation/components/SimulationWorkspaceHeader';
import {
  SimulationInputPanel,
  CompoundGrowthFormInputs,
} from '@/features/simulation/components/SimulationInputPanel';
import {
  StudyProductivityInputPanel,
  StudyProductivityFormInputs,
} from '@/features/simulation/components/StudyProductivityInputPanel';
import {
  BusinessPricingInputPanel,
  BusinessPricingFormInputs,
} from '@/features/simulation/components/BusinessPricingInputPanel';
import { SimulationResultsPanel } from '@/features/simulation/components/SimulationResultsPanel';
import { StudyProductivityResultsView } from '@/features/simulation/components/StudyProductivityResultsView';
import { BusinessPricingResultsView } from '@/features/simulation/components/BusinessPricingResultsView';
import { SimulationInsightsSection } from '@/features/insights';
import {
  savedSimulationRepository,
  SavedSimulation,
  SaveSimulationDialog,
} from '@/features/saved';
import { SimulationEmptyState } from '@/features/simulation/components/SimulationEmptyState';
import { SimulationErrorState } from '@/features/simulation/components/SimulationErrorState';
import { Button } from '@/components/ui/button';
import { AlertCircle, ArrowLeft, SlidersHorizontal, CheckCircle2 } from 'lucide-react';

/* =========================================================================
   COMPOUND GROWTH WORKSPACE CONTROLLER
   ========================================================================= */
const DEFAULT_COMPOUND_INPUTS: CompoundGrowthFormInputs = {
  initialAmount: 10000,
  monthlyContribution: 2000,
  annualGrowthRate: 8,
  duration: 10,
};

const CompoundGrowthWorkspace: React.FC = () => {
  const [searchParams] = useSearchParams();
  const savedId = searchParams.get('savedId');
  const scenarioData = getScenarioById('compound-growth');

  const initialInputs = useMemo((): CompoundGrowthFormInputs => {
    const initParam = searchParams.get('initialAmount');
    const contribParam = searchParams.get('monthlyContribution');
    const rateParam = searchParams.get('annualGrowthRate');
    const durParam = searchParams.get('duration');

    return {
      initialAmount: initParam ? Number(initParam) : DEFAULT_COMPOUND_INPUTS.initialAmount,
      monthlyContribution: contribParam ? Number(contribParam) : DEFAULT_COMPOUND_INPUTS.monthlyContribution,
      annualGrowthRate: rateParam ? Number(rateParam) : DEFAULT_COMPOUND_INPUTS.annualGrowthRate,
      duration: durParam ? Number(durParam) : DEFAULT_COMPOUND_INPUTS.duration,
    };
  }, [searchParams]);

  const [inputs, setInputs] = useState<CompoundGrowthFormInputs>(initialInputs);
  const [executedInputs, setExecutedInputs] = useState<CompoundGrowthFormInputs | null>(null);
  const [simulationResult, setSimulationResult] = useState<SimulationResult | null>(null);
  const [savedRecord, setSavedRecord] = useState<SavedSimulation | null>(null);
  const [isSaveOpen, setIsSaveOpen] = useState(false);
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [executionError, setExecutionError] = useState<string | null>(null);

  // Load saved record snapshot if opening from saved simulations library
  useEffect(() => {
    if (savedId) {
      savedSimulationRepository.getById(savedId).then((rec) => {
        if (rec && rec.scenarioId === 'compound-growth') {
          setSavedRecord(rec);
          const restoredInputs: CompoundGrowthFormInputs = {
            initialAmount: rec.inputs.initialAmount ?? DEFAULT_COMPOUND_INPUTS.initialAmount,
            monthlyContribution:
              rec.inputs.monthlyContribution ?? DEFAULT_COMPOUND_INPUTS.monthlyContribution,
            annualGrowthRate:
              rec.inputs.annualGrowthRate ?? DEFAULT_COMPOUND_INPUTS.annualGrowthRate,
            duration: rec.inputs.duration ?? DEFAULT_COMPOUND_INPUTS.duration,
          };
          setInputs(restoredInputs);
          setExecutedInputs(restoredInputs);
          setSimulationResult(rec.result as unknown as SimulationResult);
        }
      });
    }
  }, [savedId]);

  const validateField = (field: keyof CompoundGrowthFormInputs, val: number | ''): string | undefined => {
    if (field === 'initialAmount') {
      if (val === '') return 'Initial amount is required.';
      if (val < 0) return 'Initial amount must be non-negative (>= 0).';
      if (val > 1_000_000_000) return 'Initial amount cannot exceed ₹100 Crore.';
    }
    if (field === 'monthlyContribution') {
      if (val === '') return 'Monthly contribution is required.';
      if (val < 0) return 'Monthly contribution must be non-negative (>= 0).';
      if (val > 100_000_000) return 'Monthly contribution cannot exceed ₹10 Crore.';
    }
    if (field === 'annualGrowthRate') {
      if (val === '') return 'Annual growth rate is required.';
      if (val <= -100) return 'Annual growth rate must be greater than -100%.';
      if (val > 1000) return 'Annual growth rate cannot exceed 1000%.';
    }
    if (field === 'duration') {
      if (val === '') return 'Duration is required.';
      if (val <= 0) return 'Duration must be positive (at least 1 year).';
      if (val > 100) return 'Duration cannot exceed 100 years.';
    }
    return undefined;
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    (Object.keys(inputs) as Array<keyof CompoundGrowthFormInputs>).forEach((field) => {
      const err = validateField(field, inputs[field]);
      if (err) newErrors[field] = err;
    });
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (field: keyof CompoundGrowthFormInputs, val: number | '') => {
    setInputs((prev) => ({ ...prev, [field]: val }));
    const fieldError = validateField(field, val);
    setErrors((prev) => {
      const next = { ...prev };
      if (fieldError) next[field] = fieldError;
      else delete next[field];
      return next;
    });
  };

  const handleRunSimulation = () => {
    if (!validate()) return;

    const response = runSimulation('compound-growth', {
      initialAmount: Number(inputs.initialAmount),
      monthlyContribution: Number(inputs.monthlyContribution),
      annualGrowthRate: Number(inputs.annualGrowthRate),
      duration: Number(inputs.duration),
    });

    if (response.success && response.result) {
      setSimulationResult(response.result);
      setExecutedInputs({ ...inputs });
      setExecutionError(null);
    } else {
      const errorMsg =
        response.errors && response.errors.length > 0
          ? response.errors.map((e) => e.message).join('; ')
          : 'Failed to execute compound growth simulation.';
      setExecutionError(errorMsg);
    }
  };

  const handleResetDefaults = () => {
    setInputs(DEFAULT_COMPOUND_INPUTS);
    setErrors({});
    setExecutionError(null);
  };

  const isOutdated = Boolean(
    simulationResult &&
      executedInputs &&
      (inputs.initialAmount !== executedInputs.initialAmount ||
        inputs.monthlyContribution !== executedInputs.monthlyContribution ||
        inputs.annualGrowthRate !== executedInputs.annualGrowthRate ||
        inputs.duration !== executedInputs.duration)
  );

  return (
    <>
      <SimulationWorkspaceHeader
        scenarioTitle={scenarioData?.title || 'Compound Growth'}
        category={scenarioData?.category || 'Finance'}
        description={
          scenarioData?.description ||
          'Calculate how an initial amount and recurring monthly contributions grow over time with compound interest.'
        }
        hasRun={Boolean(simulationResult)}
        isOutdated={isOutdated}
        savedRecord={savedRecord}
        onSaveClick={() => setIsSaveOpen(true)}
      />

      {saveToast && (
        <div className="mb-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-200 flex items-center justify-between gap-3 shadow-sm animate-in fade-in duration-200">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{saveToast}</span>
          </div>
          <Link
            to="/saved"
            className="font-semibold underline hover:text-emerald-100 shrink-0"
          >
            View in Saved Library →
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start min-w-0 max-w-full">
        <div className="lg:col-span-5 xl:col-span-4 min-w-0 max-w-full w-full">
          <SimulationInputPanel
            inputs={inputs}
            errors={errors}
            isOutdated={isOutdated}
            hasRun={Boolean(simulationResult)}
            onInputChange={handleInputChange}
            onRunSimulation={handleRunSimulation}
            onResetDefaults={handleResetDefaults}
          />
        </div>

        <div className="lg:col-span-7 xl:col-span-8 min-w-0 max-w-full w-full overflow-hidden">
          {executionError ? (
            <SimulationErrorState
              message={executionError}
              onReset={handleResetDefaults}
            />
          ) : simulationResult ? (
            <>
              <SimulationResultsPanel
                result={simulationResult}
                isOutdated={isOutdated}
              />
              <SimulationInsightsSection
                scenarioId="compound-growth"
                scenarioTitle={scenarioData?.title || 'Compound Growth'}
                inputs={{
                  initialAmount: Number(executedInputs?.initialAmount ?? inputs.initialAmount),
                  monthlyContribution: Number(
                    executedInputs?.monthlyContribution ?? inputs.monthlyContribution
                  ),
                  annualGrowthRate: Number(
                    executedInputs?.annualGrowthRate ?? inputs.annualGrowthRate
                  ),
                  duration: Number(executedInputs?.duration ?? inputs.duration),
                }}
                result={simulationResult}
                isOutdated={isOutdated}
              />
            </>
          ) : (
            <SimulationEmptyState
              onRunDefault={handleRunSimulation}
              modelTitle="Compound Growth"
              description="Configure your initial starting capital, monthly deposits, assumed growth rate, and duration on the left, or run with standard benchmark defaults to see instant projections."
              pipelineDescription="Deterministic monthly compounding pipeline."
            />
          )}
        </div>
      </div>

      {simulationResult && (
        <SaveSimulationDialog
          isOpen={isSaveOpen}
          onClose={() => setIsSaveOpen(false)}
          scenarioId="compound-growth"
          scenarioTitle={scenarioData?.title || 'Compound Growth'}
          inputs={{
            initialAmount: Number(executedInputs?.initialAmount ?? inputs.initialAmount),
            monthlyContribution: Number(
              executedInputs?.monthlyContribution ?? inputs.monthlyContribution
            ),
            annualGrowthRate: Number(
              executedInputs?.annualGrowthRate ?? inputs.annualGrowthRate
            ),
            duration: Number(executedInputs?.duration ?? inputs.duration),
          }}
          result={simulationResult}
          existingSaved={savedRecord}
          onSaveSuccess={(saved) => {
            setSavedRecord(saved);
            const isPersistent = savedSimulationRepository.isPersistent();
            if (isPersistent) {
              setSaveToast(`Simulation "${saved.name}" successfully saved to your local library.`);
            } else {
              setSaveToast(
                `Simulation "${saved.name}" saved in temporary session memory (IndexedDB unavailable; will be lost on refresh).`
              );
            }
            setTimeout(() => setSaveToast(null), 6000);
          }}
        />
      )}
    </>
  );
};

/* =========================================================================
   STUDY & PRODUCTIVITY WORKSPACE CONTROLLER
   ========================================================================= */
const DEFAULT_STUDY_INPUTS: StudyProductivityFormInputs = {
  dailyStudyHours: 4,
  studyDaysPerWeek: 6,
  consistencyRate: 80,
  durationWeeks: 12,
};

const StudyProductivityWorkspace: React.FC = () => {
  const [searchParams] = useSearchParams();
  const savedId = searchParams.get('savedId');
  const scenarioData = getScenarioById('study-productivity');

  const initialInputs = useMemo((): StudyProductivityFormInputs => {
    const dailyParam = searchParams.get('dailyStudyHours');
    const daysParam = searchParams.get('studyDaysPerWeek');
    const rateParam = searchParams.get('consistencyRate');
    const weeksParam = searchParams.get('durationWeeks') || searchParams.get('duration');

    return {
      dailyStudyHours: dailyParam ? Number(dailyParam) : DEFAULT_STUDY_INPUTS.dailyStudyHours,
      studyDaysPerWeek: daysParam ? Number(daysParam) : DEFAULT_STUDY_INPUTS.studyDaysPerWeek,
      consistencyRate: rateParam ? Number(rateParam) : DEFAULT_STUDY_INPUTS.consistencyRate,
      durationWeeks: weeksParam ? Number(weeksParam) : DEFAULT_STUDY_INPUTS.durationWeeks,
    };
  }, [searchParams]);

  const [inputs, setInputs] = useState<StudyProductivityFormInputs>(initialInputs);
  const [executedInputs, setExecutedInputs] = useState<StudyProductivityFormInputs | null>(null);
  const [simulationResult, setSimulationResult] = useState<SimulationResult | null>(null);
  const [savedRecord, setSavedRecord] = useState<SavedSimulation | null>(null);
  const [isSaveOpen, setIsSaveOpen] = useState(false);
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [executionError, setExecutionError] = useState<string | null>(null);

  // Load saved record snapshot if opening from saved simulations library
  useEffect(() => {
    if (savedId) {
      savedSimulationRepository.getById(savedId).then((rec) => {
        if (rec && rec.scenarioId === 'study-productivity') {
          setSavedRecord(rec);
          const restoredInputs: StudyProductivityFormInputs = {
            dailyStudyHours:
              rec.inputs.dailyStudyHours ?? DEFAULT_STUDY_INPUTS.dailyStudyHours,
            studyDaysPerWeek:
              rec.inputs.studyDaysPerWeek ?? DEFAULT_STUDY_INPUTS.studyDaysPerWeek,
            consistencyRate:
              rec.inputs.consistencyRate ?? DEFAULT_STUDY_INPUTS.consistencyRate,
            durationWeeks:
              rec.inputs.durationWeeks ?? DEFAULT_STUDY_INPUTS.durationWeeks,
          };
          setInputs(restoredInputs);
          setExecutedInputs(restoredInputs);
          setSimulationResult(rec.result as unknown as SimulationResult);
        }
      });
    }
  }, [savedId]);

  const validateField = (field: keyof StudyProductivityFormInputs, val: number | ''): string | undefined => {
    if (field === 'dailyStudyHours') {
      if (val === '') return 'Daily study hours are required.';
      if (val <= 0) return 'Daily study hours must be greater than 0.';
      if (val > 16) return 'Daily study hours cannot exceed 16 hours.';
    }
    if (field === 'studyDaysPerWeek') {
      if (val === '') return 'Study days per week are required.';
      if (!Number.isInteger(Number(val)) || val < 1 || val > 7) {
        return 'Study days per week must be a whole integer from 1 to 7.';
      }
    }
    if (field === 'consistencyRate') {
      if (val === '') return 'Consistency rate is required.';
      if (val < 0 || val > 100) return 'Consistency rate must be between 0% and 100%.';
    }
    if (field === 'durationWeeks') {
      if (val === '') return 'Duration is required.';
      if (!Number.isInteger(Number(val)) || val < 1) {
        return 'Duration must be at least 1 whole week.';
      }
      if (val > 520) return 'Duration cannot exceed 520 weeks (10 years).';
    }
    return undefined;
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    (Object.keys(inputs) as Array<keyof StudyProductivityFormInputs>).forEach((field) => {
      const err = validateField(field, inputs[field]);
      if (err) newErrors[field] = err;
    });
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (field: keyof StudyProductivityFormInputs, val: number | '') => {
    setInputs((prev) => ({ ...prev, [field]: val }));
    const fieldError = validateField(field, val);
    setErrors((prev) => {
      const next = { ...prev };
      if (fieldError) next[field] = fieldError;
      else delete next[field];
      return next;
    });
  };

  const handleRunSimulation = () => {
    if (!validate()) return;

    const response = runSimulation('study-productivity', {
      dailyStudyHours: Number(inputs.dailyStudyHours),
      studyDaysPerWeek: Number(inputs.studyDaysPerWeek),
      consistencyRate: Number(inputs.consistencyRate),
      durationWeeks: Number(inputs.durationWeeks),
    });

    if (response.success && response.result) {
      setSimulationResult(response.result);
      setExecutedInputs({ ...inputs });
      setExecutionError(null);
    } else {
      const errorMsg =
        response.errors && response.errors.length > 0
          ? response.errors.map((e) => e.message).join('; ')
          : 'Failed to execute study & productivity simulation.';
      setExecutionError(errorMsg);
    }
  };

  const handleResetDefaults = () => {
    setInputs(DEFAULT_STUDY_INPUTS);
    setErrors({});
    setExecutionError(null);
  };

  const isOutdated = Boolean(
    simulationResult &&
      executedInputs &&
      (inputs.dailyStudyHours !== executedInputs.dailyStudyHours ||
        inputs.studyDaysPerWeek !== executedInputs.studyDaysPerWeek ||
        inputs.consistencyRate !== executedInputs.consistencyRate ||
        inputs.durationWeeks !== executedInputs.durationWeeks)
  );

  return (
    <>
      <SimulationWorkspaceHeader
        scenarioTitle={scenarioData?.title || 'Study & Productivity'}
        category={scenarioData?.category || 'Education & Productivity'}
        description={
          scenarioData?.description ||
          'Explore how planned study hours, active weekly days and schedule consistency affect accumulated study time.'
        }
        hasRun={Boolean(simulationResult)}
        isOutdated={isOutdated}
        savedRecord={savedRecord}
        onSaveClick={() => setIsSaveOpen(true)}
      />

      {saveToast && (
        <div className="mb-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-200 flex items-center justify-between gap-3 shadow-sm animate-in fade-in duration-200">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{saveToast}</span>
          </div>
          <Link
            to="/saved"
            className="font-semibold underline hover:text-emerald-100 shrink-0"
          >
            View in Saved Library →
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start min-w-0 max-w-full">
        <div className="lg:col-span-5 xl:col-span-4 min-w-0 max-w-full w-full">
          <StudyProductivityInputPanel
            inputs={inputs}
            errors={errors}
            isOutdated={isOutdated}
            hasRun={Boolean(simulationResult)}
            onInputChange={handleInputChange}
            onRunSimulation={handleRunSimulation}
            onResetDefaults={handleResetDefaults}
          />
        </div>

        <div className="lg:col-span-7 xl:col-span-8 min-w-0 max-w-full w-full overflow-hidden">
          {executionError ? (
            <SimulationErrorState
              message={executionError}
              onReset={handleResetDefaults}
            />
          ) : simulationResult ? (
            <>
              <StudyProductivityResultsView
                result={simulationResult}
                isOutdated={isOutdated}
              />
              <SimulationInsightsSection
                scenarioId="study-productivity"
                scenarioTitle={scenarioData?.title || 'Study & Productivity'}
                inputs={{
                  dailyStudyHours: Number(
                    executedInputs?.dailyStudyHours ?? inputs.dailyStudyHours
                  ),
                  studyDaysPerWeek: Number(
                    executedInputs?.studyDaysPerWeek ?? inputs.studyDaysPerWeek
                  ),
                  consistencyRate: Number(
                    executedInputs?.consistencyRate ?? inputs.consistencyRate
                  ),
                  durationWeeks: Number(
                    executedInputs?.durationWeeks ?? inputs.durationWeeks
                  ),
                }}
                result={simulationResult}
                isOutdated={isOutdated}
              />
            </>
          ) : (
            <SimulationEmptyState
              onRunDefault={handleRunSimulation}
              modelTitle="Study & Productivity"
              description="Configure your planned daily study hours, active study days, and schedule consistency rate on the left to project cumulative completed study hours."
              pipelineDescription="Deterministic weekly accumulation pipeline."
            />
          )}
        </div>
      </div>

      {simulationResult && (
        <SaveSimulationDialog
          isOpen={isSaveOpen}
          onClose={() => setIsSaveOpen(false)}
          scenarioId="study-productivity"
          scenarioTitle={scenarioData?.title || 'Study & Productivity'}
          inputs={{
            dailyStudyHours: Number(
              executedInputs?.dailyStudyHours ?? inputs.dailyStudyHours
            ),
            studyDaysPerWeek: Number(
              executedInputs?.studyDaysPerWeek ?? inputs.studyDaysPerWeek
            ),
            consistencyRate: Number(
              executedInputs?.consistencyRate ?? inputs.consistencyRate
            ),
            durationWeeks: Number(
              executedInputs?.durationWeeks ?? inputs.durationWeeks
            ),
          }}
          result={simulationResult}
          existingSaved={savedRecord}
          onSaveSuccess={(saved) => {
            setSavedRecord(saved);
            const isPersistent = savedSimulationRepository.isPersistent();
            if (isPersistent) {
              setSaveToast(`Simulation "${saved.name}" successfully saved to your local library.`);
            } else {
              setSaveToast(
                `Simulation "${saved.name}" saved in temporary session memory (IndexedDB unavailable; will be lost on refresh).`
              );
            }
            setTimeout(() => setSaveToast(null), 6000);
          }}
        />
      )}
    </>
  );
};

/* =========================================================================
   BUSINESS PRICING WORKSPACE CONTROLLER
   ========================================================================= */
const DEFAULT_BUSINESS_INPUTS: BusinessPricingFormInputs = {
  sellingPrice: 500,
  customersPerMonth: 100,
  variableCostPerUnit: 200,
  fixedMonthlyCosts: 15000,
  demandAdjustmentPercent: 0,
};

const BusinessPricingWorkspace: React.FC = () => {
  const [searchParams] = useSearchParams();
  const savedId = searchParams.get('savedId');
  const scenarioData = getScenarioById('business-pricing');

  const initialInputs = useMemo((): BusinessPricingFormInputs => {
    const priceParam = searchParams.get('sellingPrice');
    const custParam = searchParams.get('customersPerMonth');
    const vcParam = searchParams.get('variableCostPerUnit');
    const fcParam = searchParams.get('fixedMonthlyCosts');
    const demandParam =
      searchParams.get('demandAdjustmentPercent') || searchParams.get('demandResponsePercent');

    return {
      sellingPrice: priceParam ? Number(priceParam) : DEFAULT_BUSINESS_INPUTS.sellingPrice,
      customersPerMonth: custParam ? Number(custParam) : DEFAULT_BUSINESS_INPUTS.customersPerMonth,
      variableCostPerUnit: vcParam ? Number(vcParam) : DEFAULT_BUSINESS_INPUTS.variableCostPerUnit,
      fixedMonthlyCosts: fcParam ? Number(fcParam) : DEFAULT_BUSINESS_INPUTS.fixedMonthlyCosts,
      demandAdjustmentPercent: demandParam ? Number(demandParam) : DEFAULT_BUSINESS_INPUTS.demandAdjustmentPercent,
    };
  }, [searchParams]);

  const [inputs, setInputs] = useState<BusinessPricingFormInputs>(initialInputs);
  const [executedInputs, setExecutedInputs] = useState<BusinessPricingFormInputs | null>(null);
  const [simulationResult, setSimulationResult] = useState<SimulationResult | null>(null);
  const [savedRecord, setSavedRecord] = useState<SavedSimulation | null>(null);
  const [isSaveOpen, setIsSaveOpen] = useState(false);
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [executionError, setExecutionError] = useState<string | null>(null);

  // Load saved record snapshot if opening from saved simulations library
  useEffect(() => {
    if (savedId) {
      savedSimulationRepository.getById(savedId).then((rec) => {
        if (rec && rec.scenarioId === 'business-pricing') {
          setSavedRecord(rec);
          const restoredInputs: BusinessPricingFormInputs = {
            sellingPrice:
              rec.inputs.sellingPrice ?? DEFAULT_BUSINESS_INPUTS.sellingPrice,
            customersPerMonth:
              rec.inputs.customersPerMonth ?? DEFAULT_BUSINESS_INPUTS.customersPerMonth,
            variableCostPerUnit:
              rec.inputs.variableCostPerUnit ?? DEFAULT_BUSINESS_INPUTS.variableCostPerUnit,
            fixedMonthlyCosts:
              rec.inputs.fixedMonthlyCosts ?? DEFAULT_BUSINESS_INPUTS.fixedMonthlyCosts,
            demandAdjustmentPercent:
              rec.inputs.demandAdjustmentPercent ??
              DEFAULT_BUSINESS_INPUTS.demandAdjustmentPercent,
          };
          setInputs(restoredInputs);
          setExecutedInputs(restoredInputs);
          setSimulationResult(rec.result as unknown as SimulationResult);
        }
      });
    }
  }, [savedId]);

  const validateField = (field: keyof BusinessPricingFormInputs, val: number | ''): string | undefined => {
    if (field === 'sellingPrice') {
      if (val === '') return 'Selling price is required.';
      if (val <= 0) return 'Selling price must be strictly greater than ₹0.';
      if (val > 100_000_000) return 'Selling price cannot exceed ₹10 Crore.';
    }
    if (field === 'customersPerMonth') {
      if (val === '') return 'Customers per month is required.';
      if (!Number.isInteger(Number(val)) || val < 0) {
        return 'Customers per month must be a non-negative integer (>= 0).';
      }
      if (val > 10_000_000) return 'Customers per month cannot exceed 1 Crore units.';
    }
    if (field === 'variableCostPerUnit') {
      if (val === '') return 'Variable cost per unit is required.';
      if (val < 0) return 'Variable cost per unit must be non-negative (>= ₹0).';
      if (val > 100_000_000) return 'Variable cost cannot exceed ₹10 Crore.';
    }
    if (field === 'fixedMonthlyCosts') {
      if (val === '') return 'Fixed monthly costs are required.';
      if (val < 0) return 'Fixed monthly costs must be non-negative (>= ₹0).';
      if (val > 1_000_000_000) return 'Fixed costs cannot exceed ₹100 Crore.';
    }
    if (field === 'demandAdjustmentPercent') {
      if (val === '') return 'Demand adjustment percent is required.';
      if (val < -100 || val > 100) return 'Demand adjustment must be between -100% and +100%.';
    }
    return undefined;
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    (Object.keys(inputs) as Array<keyof BusinessPricingFormInputs>).forEach((field) => {
      const err = validateField(field, inputs[field]);
      if (err) newErrors[field] = err;
    });
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (field: keyof BusinessPricingFormInputs, val: number | '') => {
    setInputs((prev) => ({ ...prev, [field]: val }));
    const fieldError = validateField(field, val);
    setErrors((prev) => {
      const next = { ...prev };
      if (fieldError) next[field] = fieldError;
      else delete next[field];
      return next;
    });
  };

  const handleRunSimulation = () => {
    if (!validate()) return;

    const response = runSimulation('business-pricing', {
      sellingPrice: Number(inputs.sellingPrice),
      customersPerMonth: Number(inputs.customersPerMonth),
      variableCostPerUnit: Number(inputs.variableCostPerUnit),
      fixedMonthlyCosts: Number(inputs.fixedMonthlyCosts),
      demandAdjustmentPercent: Number(inputs.demandAdjustmentPercent),
    });

    if (response.success && response.result) {
      setSimulationResult(response.result);
      setExecutedInputs({ ...inputs });
      setExecutionError(null);
    } else {
      const errorMsg =
        response.errors && response.errors.length > 0
          ? response.errors.map((e) => e.message).join('; ')
          : 'Failed to execute business pricing simulation.';
      setExecutionError(errorMsg);
    }
  };

  const handleResetDefaults = () => {
    setInputs(DEFAULT_BUSINESS_INPUTS);
    setErrors({});
    setExecutionError(null);
  };

  const isOutdated = Boolean(
    simulationResult &&
      executedInputs &&
      (inputs.sellingPrice !== executedInputs.sellingPrice ||
        inputs.customersPerMonth !== executedInputs.customersPerMonth ||
        inputs.variableCostPerUnit !== executedInputs.variableCostPerUnit ||
        inputs.fixedMonthlyCosts !== executedInputs.fixedMonthlyCosts ||
        inputs.demandAdjustmentPercent !== executedInputs.demandAdjustmentPercent)
  );

  return (
    <>
      <SimulationWorkspaceHeader
        scenarioTitle={scenarioData?.title || 'Business Pricing'}
        category={scenarioData?.category || 'Business'}
        description={
          scenarioData?.description ||
          'Explore how product price, customer volume, variable costs and fixed overhead affect monthly revenue, margins and profit.'
        }
        hasRun={Boolean(simulationResult)}
        isOutdated={isOutdated}
        savedRecord={savedRecord}
        onSaveClick={() => setIsSaveOpen(true)}
      />

      {saveToast && (
        <div className="mb-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-200 flex items-center justify-between gap-3 shadow-sm animate-in fade-in duration-200">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{saveToast}</span>
          </div>
          <Link
            to="/saved"
            className="font-semibold underline hover:text-emerald-100 shrink-0"
          >
            View in Saved Library →
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start min-w-0 max-w-full">
        <div className="lg:col-span-5 xl:col-span-4 min-w-0 max-w-full w-full">
          <BusinessPricingInputPanel
            inputs={inputs}
            errors={errors}
            isOutdated={isOutdated}
            hasRun={Boolean(simulationResult)}
            onInputChange={handleInputChange}
            onRunSimulation={handleRunSimulation}
            onResetDefaults={handleResetDefaults}
          />
        </div>

        <div className="lg:col-span-7 xl:col-span-8 min-w-0 max-w-full w-full overflow-hidden">
          {executionError ? (
            <SimulationErrorState
              message={executionError}
              onReset={handleResetDefaults}
            />
          ) : simulationResult ? (
            <>
              <BusinessPricingResultsView
                result={simulationResult}
                isOutdated={isOutdated}
              />
              <SimulationInsightsSection
                scenarioId="business-pricing"
                scenarioTitle={scenarioData?.title || 'Business Pricing'}
                inputs={{
                  sellingPrice: Number(
                    executedInputs?.sellingPrice ?? inputs.sellingPrice
                  ),
                  customersPerMonth: Number(
                    executedInputs?.customersPerMonth ?? inputs.customersPerMonth
                  ),
                  variableCostPerUnit: Number(
                    executedInputs?.variableCostPerUnit ?? inputs.variableCostPerUnit
                  ),
                  fixedMonthlyCosts: Number(
                    executedInputs?.fixedMonthlyCosts ?? inputs.fixedMonthlyCosts
                  ),
                  demandAdjustmentPercent: Number(
                    executedInputs?.demandAdjustmentPercent ??
                      inputs.demandAdjustmentPercent
                  ),
                }}
                result={simulationResult}
                isOutdated={isOutdated}
              />
            </>
          ) : (
            <SimulationEmptyState
              onRunDefault={handleRunSimulation}
              modelTitle="Business Pricing"
              description="Configure your product price, monthly customer volume, variable unit costs, and fixed overhead on the left to evaluate unit margins and monthly operating profit."
              pipelineDescription="Deterministic unit economics & margins pipeline."
            />
          )}
        </div>
      </div>

      {simulationResult && (
        <SaveSimulationDialog
          isOpen={isSaveOpen}
          onClose={() => setIsSaveOpen(false)}
          scenarioId="business-pricing"
          scenarioTitle={scenarioData?.title || 'Business Pricing'}
          inputs={{
            sellingPrice: Number(
              executedInputs?.sellingPrice ?? inputs.sellingPrice
            ),
            customersPerMonth: Number(
              executedInputs?.customersPerMonth ?? inputs.customersPerMonth
            ),
            variableCostPerUnit: Number(
              executedInputs?.variableCostPerUnit ?? inputs.variableCostPerUnit
            ),
            fixedMonthlyCosts: Number(
              executedInputs?.fixedMonthlyCosts ?? inputs.fixedMonthlyCosts
            ),
            demandAdjustmentPercent: Number(
              executedInputs?.demandAdjustmentPercent ??
                inputs.demandAdjustmentPercent
            ),
          }}
          result={simulationResult}
          existingSaved={savedRecord}
          onSaveSuccess={(saved) => {
            setSavedRecord(saved);
            const isPersistent = savedSimulationRepository.isPersistent();
            if (isPersistent) {
              setSaveToast(`Simulation "${saved.name}" successfully saved to your local library.`);
            } else {
              setSaveToast(
                `Simulation "${saved.name}" saved in temporary session memory (IndexedDB unavailable; will be lost on refresh).`
              );
            }
            setTimeout(() => setSaveToast(null), 6000);
          }}
        />
      )}
    </>
  );
};

/* =========================================================================
   MAIN SIMULATION WORKSPACE PAGE
   ========================================================================= */
const SUPPORTED_SCENARIOS = ['compound-growth', 'study-productivity', 'business-pricing'];

export const SimulationWorkspacePage: React.FC = () => {
  const { scenarioId = 'compound-growth' } = useParams<{ scenarioId: string }>();
  const isSupported = SUPPORTED_SCENARIOS.includes(scenarioId);
  const scenarioData = getScenarioById(scenarioId);

  // If scenario is unknown or unsupported
  if (!isSupported) {
    return (
      <PageContainer>
        <div className="py-12">
          <div className="max-w-xl mx-auto rounded-2xl border border-border bg-surface p-8 text-center shadow-sm">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-400 mb-4">
              <AlertCircle className="h-7 w-7" />
            </div>

            <h2 className="text-xl font-bold text-foreground mb-2">
              {scenarioData ? `${scenarioData.title} Model Pending` : 'Unknown Scenario'}
            </h2>

            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed mb-6">
              {scenarioData
                ? `The mathematical simulation model for "${scenarioData.title}" is not yet active.`
                : `The scenario ID "${scenarioId}" was not found in the RealityCheck catalogue.`}
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link to="/explore">
                <Button variant="outline" size="sm" className="gap-2">
                  <ArrowLeft className="h-4 w-4" />
                  <span>Return to Scenario Library</span>
                </Button>
              </Link>

              <Link to="/simulate/compound-growth">
                <Button size="sm" className="gap-2">
                  <SlidersHorizontal className="h-4 w-4" />
                  <span>Open Compound Growth</span>
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      {scenarioId === 'compound-growth' && <CompoundGrowthWorkspace key="compound-growth" />}
      {scenarioId === 'study-productivity' && <StudyProductivityWorkspace key="study-productivity" />}
      {scenarioId === 'business-pricing' && <BusinessPricingWorkspace key="business-pricing" />}
    </PageContainer>
  );
};
