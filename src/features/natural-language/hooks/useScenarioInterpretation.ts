import { useState, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ScenarioInterpretation,
  SupportedModelId,
  InputSource,
} from '../types/interpretation';
import {
  requestScenarioInterpretation,
  requestOfflineInterpretation,
} from '../services/interpretationClient';
import { validateConfigInputs } from '@/features/comparison/utils/comparisonValidation';
import { getModel, registerBuiltinModels } from '@/engine';
import { interpretScenarioHeuristic } from '../utils/heuristicParser';

export type InterpretationStatus = 'idle' | 'interpreting' | 'review' | 'error';

export function useScenarioInterpretation(initialPrompt = '') {
  const navigate = useNavigate();

  const [prompt, setPrompt] = useState<string>(initialPrompt);
  const [status, setStatus] = useState<InterpretationStatus>('idle');
  const [interpretation, setInterpretation] = useState<ScenarioInterpretation | null>(null);
  const [editedInputs, setEditedInputs] = useState<Record<string, number | ''>>({});
  const [inputSources, setInputSources] = useState<Record<string, InputSource>>({});
  const [hasUserEdits, setHasUserEdits] = useState<boolean>(false);
  const [errorState, setErrorState] = useState<{ code: string; message: string; details?: unknown } | null>(null);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(false);

  // Initialize input state when interpretation is loaded, filtering strictly against registered model variables
  const applyInterpretation = useCallback((data: ScenarioInterpretation, demo = false) => {
    registerBuiltinModels();
    const targetModel = getModel(data.selectedModelId);
    if (!targetModel) {
      setStatus('error');
      setErrorState({
        code: 'INVALID_MODEL_ID',
        message: `Model "${data.selectedModelId}" is not recognized by the simulation engine.`,
      });
      return;
    }

    setInterpretation(data);
    setIsDemoMode(demo);
    setHasUserEdits(false);

    const initialInputs: Record<string, number | ''> = {};
    const sources: Record<string, InputSource> = {};

    // Only accept registered variables for this model into application state
    targetModel.variables.forEach((v) => {
      const item = data.extractedInputs[v.id];
      if (item !== undefined && item.value !== undefined && item.value !== '') {
        initialInputs[v.id] = item.value;
        sources[v.id] = item.source || 'provided';
      } else {
        initialInputs[v.id] = Number(v.defaultValue ?? 0);
        sources[v.id] = 'default';
      }
    });

    setEditedInputs(initialInputs);
    setInputSources(sources);
    setStatus('review');
    setErrorState(null);
  }, []);

  // Submit prompt to server-side AI interpretation endpoint
  const interpretPrompt = useCallback(
    async (promptToInterpret?: string, preferredModel?: SupportedModelId) => {
      const targetPrompt = (promptToInterpret ?? prompt).trim();
      if (!targetPrompt) return;

      if (promptToInterpret && promptToInterpret !== prompt) {
        setPrompt(promptToInterpret);
      }

      setStatus('interpreting');
      setErrorState(null);

      const response = await requestScenarioInterpretation({
        prompt: targetPrompt,
        preferredModelId: preferredModel,
      });

      if (response.success && response.interpretation) {
        applyInterpretation(response.interpretation, false);
      } else {
        setStatus('error');
        setErrorState(
          response.error || {
            code: 'GENERAL_ERROR',
            message: 'Unable to interpret scenario. Please try again.',
          }
        );
      }
    },
    [prompt, applyInterpretation]
  );

  // Fallback demo interpretation (for testing or when API key is not configured)
  const interpretWithDemo = useCallback(
    (promptToInterpret?: string, preferredModel?: SupportedModelId) => {
      const targetPrompt = (promptToInterpret ?? prompt).trim();
      if (!targetPrompt) return;

      if (promptToInterpret && promptToInterpret !== prompt) {
        setPrompt(promptToInterpret);
      }

      setStatus('interpreting');
      setErrorState(null);

      // Simulate a brief realistic parsing transition
      setTimeout(() => {
        const result = requestOfflineInterpretation(targetPrompt, preferredModel);
        applyInterpretation(result, true);
      }, 400);
    },
    [prompt, applyInterpretation]
  );

  // Model switcher: switches model, recalculates missing inputs, and prevents variable leakage across models
  const switchModel = useCallback(
    (newModelId: SupportedModelId) => {
      if (!interpretation) return;

      registerBuiltinModels();
      const targetModel = getModel(newModelId);
      if (!targetModel) return;

      // Re-evaluate prompt against the newly selected model to extract domain-relevant parameters
      const reevaluated = interpretScenarioHeuristic(prompt, newModelId);

      const newInputs: Record<string, number | ''> = {};
      const newSources: Record<string, InputSource> = {};
      const newExtracted: ScenarioInterpretation['extractedInputs'] = {};

      targetModel.variables.forEach((v) => {
        const item = reevaluated.extractedInputs[v.id];
        const val =
          item?.value !== undefined && item?.value !== '' ? item.value : Number(v.defaultValue ?? 0);
        const source = item?.source || 'default';

        newInputs[v.id] = val;
        newSources[v.id] = source;
        newExtracted[v.id] = {
          value: val,
          source,
          label: v.label,
          unit: v.unit,
        };
      });

      setEditedInputs(newInputs);
      setInputSources(newSources);
      setHasUserEdits(false);

      setInterpretation({
        selectedModelId: newModelId,
        confidence: reevaluated.confidence,
        interpretationSummary: `Reconfigured for ${targetModel.name}. Parameters aligned to ${targetModel.name} model schema.`,
        extractedInputs: newExtracted,
        missingInputs: reevaluated.missingInputs,
        ambiguousFields: reevaluated.ambiguousFields,
        assumptions: reevaluated.assumptions,
        clarificationQuestions: reevaluated.clarificationQuestions,
      });
    },
    [interpretation, prompt]
  );

  // Update single input value (marks as user-provided and flags user edits)
  const updateInput = useCallback((fieldId: string, val: number | '') => {
    setEditedInputs((prev) => ({
      ...prev,
      [fieldId]: val,
    }));
    setInputSources((prev) => ({
      ...prev,
      [fieldId]: 'provided', // Editing explicitly marks it as user-provided
    }));
    setHasUserEdits(true);
  }, []);

  // Validation errors using authoritative model variable definitions
  const validation = useMemo(() => {
    if (!interpretation) return { isValid: true, errors: {} };
    return validateConfigInputs(interpretation.selectedModelId, editedInputs);
  }, [interpretation, editedInputs]);

  // Navigate to existing simulation workspace with prefilled validated query parameters
  const createSimulation = useCallback(() => {
    if (!interpretation || !validation.isValid) return;

    registerBuiltinModels();
    const targetModel = getModel(interpretation.selectedModelId);
    if (!targetModel) return;

    const queryParams = new URLSearchParams();
    // Only include variables belonging to the selected model
    targetModel.variables.forEach((v) => {
      const val = editedInputs[v.id];
      if (val !== undefined && val !== '') {
        queryParams.set(v.id, String(val));
      }
    });

    navigate(`/simulate/${interpretation.selectedModelId}?${queryParams.toString()}`);
  }, [interpretation, validation.isValid, editedInputs, navigate]);

  // Reset back to initial prompt input state
  const resetToPrompt = useCallback(() => {
    setStatus('idle');
    setInterpretation(null);
    setEditedInputs({});
    setInputSources({});
    setHasUserEdits(false);
    setErrorState(null);
    setIsDemoMode(false);
  }, []);

  return {
    prompt,
    setPrompt,
    status,
    interpretation,
    editedInputs,
    inputSources,
    hasUserEdits,
    validation,
    errorState,
    isDemoMode,
    interpretPrompt,
    interpretWithDemo,
    switchModel,
    updateInput,
    createSimulation,
    resetToPrompt,
  };
}
