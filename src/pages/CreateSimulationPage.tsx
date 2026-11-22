import React from 'react';
import { useLocation, useSearchParams, Link } from 'react-router-dom';
import { PageContainer } from '@/components/layout/PageContainer';
import { PageHeader } from '@/components/layout/PageHeader';
import { getScenarioById } from '@/features/scenarios/catalogue';
import {
  Sparkles,
  ArrowLeft,
  ArrowRight,
  SlidersHorizontal,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  Terminal,
  Cpu,
  RefreshCw,
  Info,
  ShieldCheck,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useScenarioInterpretation } from '@/features/natural-language/hooks/useScenarioInterpretation';
import { PromptInputSection } from '@/features/natural-language/components/PromptInputSection';
import { InterpretationSummaryCard } from '@/features/natural-language/components/InterpretationSummaryCard';
import { ModelSelectorCard } from '@/features/natural-language/components/ModelSelectorCard';
import { ExtractedInputsCard } from '@/features/natural-language/components/ExtractedInputsCard';
import { ClarificationCard } from '@/features/natural-language/components/ClarificationCard';
import { AssumptionsCard } from '@/features/natural-language/components/AssumptionsCard';

export const CreateSimulationPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const location = useLocation();

  const scenarioParam = searchParams.get('scenario');
  const promptParam = searchParams.get('prompt');
  const navigationState = location.state as {
    scenarioId?: string;
    scenarioTitle?: string;
    naturalLanguagePrompt?: string;
  } | null;

  const scenarioId = scenarioParam || navigationState?.scenarioId;
  const activeScenario = scenarioId ? getScenarioById(scenarioId) : undefined;
  const initialPrompt = promptParam || navigationState?.naturalLanguagePrompt || '';

  const {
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
  } = useScenarioInterpretation(initialPrompt);

  const [showReinterpretConfirm, setShowReinterpretConfirm] = React.useState<boolean>(false);

  React.useEffect(() => {
    if (!showReinterpretConfirm) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowReinterpretConfirm(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showReinterpretConfirm]);

  const handleReinterpretClick = () => {
    if (hasUserEdits) {
      setShowReinterpretConfirm(true);
    } else {
      if (isDemoMode) {
        interpretWithDemo(prompt);
      } else {
        interpretPrompt(prompt);
      }
    }
  };

  const confirmReinterpretation = () => {
    setShowReinterpretConfirm(false);
    if (isDemoMode) {
      interpretWithDemo(prompt);
    } else {
      interpretPrompt(prompt);
    }
  };

  const errorCount = Object.keys(validation.errors).length;

  return (
    <PageContainer>
      <PageHeader
        title="Create Simulation"
        description="Describe your situation in plain language or configure a simulation model from scratch."
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-2.5 py-0.5 text-xs font-mono font-medium text-primary">
            <Sparkles className="h-3 w-3" />
            <span>
              {status === 'review' && interpretation
                ? interpretation.selectedModelId
                : 'Natural Language Studio'}
            </span>
          </span>
        }
        actions={
          <div className="flex items-center gap-2">
            {status === 'review' && (
              <Button
                variant="outline"
                size="sm"
                onClick={resetToPrompt}
                className="gap-1.5 text-xs font-mono"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>New Prompt</span>
              </Button>
            )}
            <Link to="/explore">
              <Button variant="outline" size="sm" className="gap-2">
                <ArrowLeft className="h-4 w-4" />
                <span>Browse Catalogue</span>
              </Button>
            </Link>
          </div>
        }
      />

      {/* Active Scenario Template Banner (if navigated with ?scenario=...) */}
      {activeScenario && status === 'idle' && (
        <div className="mb-8 rounded-xl border border-primary/30 bg-primary/5 p-5 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-mono text-primary uppercase tracking-wider mb-1">
            <Info className="h-4 w-4" />
            <span>Active Scenario Template Selected</span>
          </div>
          <h2 className="text-base font-semibold text-foreground">
            {activeScenario.title} ({activeScenario.category})
          </h2>
          <p className="text-xs text-muted-foreground mt-1 max-w-2xl">
            {activeScenario.description}
          </p>

          <div className="mt-4 pt-3 border-t border-primary/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <span className="text-[11px] font-mono text-muted-foreground mr-1 self-center">
                Template variables:
              </span>
              {activeScenario.variables.map((v) => (
                <span
                  key={v.name}
                  className="rounded-md border border-primary/20 bg-surface px-2 py-0.5 font-mono text-[11px] text-foreground"
                >
                  {v.name} {v.defaultUnit && `(${v.defaultUnit})`}
                </span>
              ))}
            </div>

            {['compound-growth', 'study-productivity', 'business-pricing'].includes(activeScenario.id) && (
              <Link to={`/simulate/${activeScenario.id}`}>
                <Button size="sm" className="gap-2 font-medium shrink-0">
                  <SlidersHorizontal className="h-4 w-4" />
                  <span>Open Direct Workspace</span>
                </Button>
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Natural-Language Hypothesis Submitted Indicator */}
      {initialPrompt && status === 'idle' && (
        <div className="mb-6 rounded-xl border border-border bg-surface p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-mono text-primary uppercase tracking-wider mb-1">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Natural-Language Hypothesis Submitted</span>
          </div>
          <p className="text-sm italic font-sans text-foreground bg-surface-elevated/60 p-2.5 rounded-lg border border-border/80">
            "{initialPrompt}"
          </p>
        </div>
      )}

      {/* STATE 1: IDLE / PROMPT ENTRY */}
      {status === 'idle' && (
        <div className="space-y-8">
          <PromptInputSection
            prompt={prompt}
            onPromptChange={setPrompt}
            onSubmit={(p) => interpretPrompt(p)}
            isSubmitting={false}
          />

          {/* Educational Workflow Overview */}
          <div className="rounded-2xl border border-border/80 bg-surface/50 p-6 space-y-4">
            <h3 className="text-xs font-mono uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <span>How RealityCheck AI Modeling Works</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-xl border border-border/60 bg-surface p-4 space-y-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary font-mono text-xs font-bold border border-primary/20">
                  1
                </div>
                <h4 className="text-sm font-semibold text-foreground">Describe Plainly</h4>
                <p className="text-xs text-muted-foreground font-sans leading-relaxed">
                  State your hypothesis in natural language. Gemini extracts financial amounts, timeframes, or productivity goals into structured JSON.
                </p>
              </div>

              <div className="rounded-xl border border-border/60 bg-surface p-4 space-y-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary font-mono text-xs font-bold border border-primary/20">
                  2
                </div>
                <h4 className="text-sm font-semibold text-foreground">Review & Fine-Tune</h4>
                <p className="text-xs text-muted-foreground font-sans leading-relaxed">
                  Inspect extracted parameters with source badges (provided vs suggested default). Switch simulation models or edit numbers inline.
                </p>
              </div>

              <div className="rounded-xl border border-border/60 bg-surface p-4 space-y-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#35C99A]/10 text-[#35C99A] font-mono text-xs font-bold border border-[#35C99A]/20">
                  3
                </div>
                <h4 className="text-sm font-semibold text-foreground">Deterministic Math</h4>
                <p className="text-xs text-muted-foreground font-sans leading-relaxed">
                  The simulation workspace computes results using deterministic mathematical equations. Zero AI hallucinations in your calculations.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* STATE 2: INTERPRETING (LOADING) */}
      {status === 'interpreting' && (
        <div className="rounded-2xl border border-primary/30 bg-surface p-8 sm:p-12 shadow-lg space-y-8 max-w-3xl mx-auto text-center">
          <div className="flex flex-col items-center space-y-4">
            <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 border border-primary/30 text-primary shadow-inner">
              <Loader2 className="h-8 w-8 animate-spin" />
              <Sparkles className="h-4 w-4 absolute -top-1 -right-1 text-primary animate-pulse" />
            </div>

            <div className="space-y-1">
              <h3 className="text-xl font-bold text-foreground">
                Interpreting Your Scenario
              </h3>
              <p className="text-xs font-mono text-primary uppercase tracking-wider">
                Analyzing sentence semantics • Extracting mathematical inputs
              </p>
            </div>
          </div>

          {/* Quoted prompt preview */}
          {prompt && (
            <div className="rounded-xl border border-border/80 bg-surface-elevated/60 p-4 text-left max-w-xl mx-auto">
              <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground block mb-1">
                Your Scenario Prompt:
              </span>
              <p className="text-xs italic text-foreground font-sans line-clamp-3">
                "{prompt}"
              </p>
            </div>
          )}

          {/* Simulated Extraction Steps */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left max-w-xl mx-auto">
            <div className="rounded-lg border border-border/60 bg-surface-elevated/40 p-3 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-mono text-[#35C99A]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Classifying Model</span>
              </div>
              <p className="text-[11px] text-muted-foreground">Identifying target domain</p>
            </div>

            <div className="rounded-lg border border-primary/40 bg-primary/5 p-3 space-y-1 animate-pulse">
              <div className="flex items-center gap-1.5 text-xs font-mono text-primary">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Extracting Inputs</span>
              </div>
              <p className="text-[11px] text-muted-foreground">Parsing numbers & units</p>
            </div>

            <div className="rounded-lg border border-border/60 bg-surface-elevated/40 p-3 space-y-1 opacity-70">
              <div className="flex items-center gap-1.5 text-xs font-mono text-muted-foreground">
                <div className="h-2 w-2 rounded-full bg-muted-foreground/50" />
                <span>Preparing Review</span>
              </div>
              <p className="text-[11px] text-muted-foreground">Applying model schemas</p>
            </div>
          </div>
        </div>
      )}

      {/* STATE 3: ERROR / API KEY CONFIGURATION NEEDED */}
      {status === 'error' && (
        <div className="max-w-2xl mx-auto space-y-6">
          <div
            className={`rounded-2xl border p-6 sm:p-8 shadow-sm space-y-6 ${
              errorState?.code === 'API_KEY_MISSING'
                ? 'border-amber-500/30 bg-gradient-to-b from-amber-500/10 via-surface to-surface'
                : 'border-red-500/30 bg-gradient-to-b from-red-500/10 via-surface to-surface'
            }`}
          >
            <div className="flex items-start gap-4">
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-xl border shrink-0 ${
                  errorState?.code === 'API_KEY_MISSING'
                    ? 'border-amber-500/40 bg-amber-500/10 text-amber-400'
                    : 'border-red-500/40 bg-red-500/10 text-red-400'
                }`}
              >
                {errorState?.code === 'API_KEY_MISSING' ? (
                  <Terminal className="h-6 w-6" />
                ) : (
                  <AlertCircle className="h-6 w-6" />
                )}
              </div>

              <div className="space-y-1.5 flex-1">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[10px] font-mono uppercase font-semibold ${
                      errorState?.code === 'API_KEY_MISSING'
                        ? 'border-amber-500/40 bg-amber-500/20 text-amber-300'
                        : 'border-red-500/40 bg-red-500/20 text-red-300'
                    }`}
                  >
                    {errorState?.code || 'ERROR'}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-foreground">
                  {errorState?.code === 'API_KEY_MISSING'
                    ? 'Gemini API Key Required for Live AI Interpretation'
                    : 'Scenario Interpretation Could Not Be Completed'}
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed font-sans">
                  {errorState?.message || 'An unexpected error occurred while communicating with the service.'}
                </p>
              </div>
            </div>

            {/* Setup Guidance for API_KEY_MISSING */}
            {errorState?.code === 'API_KEY_MISSING' && (
              <div className="rounded-xl border border-amber-500/20 bg-surface-elevated/70 p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-amber-400">
                  <Info className="h-3.5 w-3.5" />
                  <span>How to Enable Live Gemini AI</span>
                </div>
                <p className="text-xs text-muted-foreground font-sans leading-relaxed">
                  To enable live Google Gemini interpretation, create a <code className="text-foreground bg-surface px-1.5 py-0.5 rounded border border-border font-mono text-[11px]">.env</code> file in the project root containing your API key:
                </p>
                <div className="rounded-lg bg-black/60 p-3 font-mono text-xs text-emerald-400 border border-white/10 overflow-x-auto">
                  GEMINI_API_KEY=your_gemini_api_key_here<br />
                  GEMINI_MODEL=gemini-3.5-flash-lite
                </div>
                <p className="text-[11px] text-muted-foreground font-sans">
                  Refer to <code className="text-foreground font-mono">.env.example</code> for configuration details. Alternatively, you can use the built-in offline demo parser below to test all functionality immediately.
                </p>
              </div>
            )}

            {/* Preserved Prompt Preview */}
            {prompt && (
              <div className="rounded-xl border border-border/70 bg-surface-elevated/40 p-3 text-xs font-sans text-muted-foreground">
                <span className="font-mono text-[10px] uppercase text-muted-foreground block mb-1">
                  Preserved Prompt:
                </span>
                <span className="italic text-foreground">"{prompt}"</span>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
              <Button
                onClick={() => interpretWithDemo(prompt)}
                className="w-full sm:w-auto gap-2 font-semibold bg-[#35C99A] text-black hover:bg-[#35C99A]/90 shadow-md"
              >
                <Cpu className="h-4 w-4" />
                <span>Run with Offline Demo Interpreter</span>
              </Button>

              {errorState?.code !== 'API_KEY_MISSING' && (
                <Button
                  onClick={() => interpretPrompt(prompt)}
                  variant="outline"
                  className="w-full sm:w-auto gap-2 text-xs font-mono"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Retry Live AI</span>
                </Button>
              )}

              <Button
                variant="ghost"
                onClick={resetToPrompt}
                className="w-full sm:w-auto text-xs font-mono text-muted-foreground hover:text-foreground"
              >
                Edit Description
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* STATE 4: REVIEW WORKFLOW */}
      {status === 'review' && interpretation && (
        <div className="space-y-8 animate-in fade-in-50 duration-200">
          {/* Top Status Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border/80 bg-surface p-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary font-mono text-xs font-bold border border-primary/20">
                ✓
              </span>
              <div className="text-xs">
                <span className="font-semibold text-foreground font-mono">
                  Review & Confirmation Step
                </span>
                <span className="text-muted-foreground ml-2 hidden sm:inline">
                  Inspect extracted parameters before launching the simulation.
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={resetToPrompt}
                className="gap-1.5 text-xs font-mono text-muted-foreground hover:text-foreground"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Start Over</span>
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={handleReinterpretClick}
                className="gap-1.5 text-xs font-mono"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Reinterpret</span>
              </Button>
            </div>
          </div>

          {/* Reinterpretation Manual Edits Warning Banner */}
          {showReinterpretConfirm && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 space-y-3 animate-in fade-in-50">
              <div className="flex items-center gap-2 text-xs font-mono uppercase text-amber-300 font-semibold">
                <AlertTriangle className="h-4 w-4" />
                <span>Reinterpretation Will Replace Manual Edits</span>
              </div>
              <p className="text-xs text-muted-foreground font-sans">
                You have manually edited simulation parameters. Reinterpreting will discard your manual changes and regenerate parameter values from your prompt description.
              </p>
              <div className="flex items-center gap-2 pt-1">
                <Button
                  size="sm"
                  variant="destructive"
                  className="text-xs font-semibold gap-1.5"
                  onClick={confirmReinterpretation}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Confirm Reinterpretation</span>
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="text-xs"
                  onClick={() => setShowReinterpretConfirm(false)}
                >
                  <span>Keep My Edits (Cancel)</span>
                </Button>
              </div>
            </div>
          )}

          {/* 1. Interpretation Summary Card */}
          <InterpretationSummaryCard
            interpretation={interpretation}
            originalPrompt={prompt}
            isDemoMode={isDemoMode}
          />

          {/* 2. Model Selector Card */}
          <ModelSelectorCard
            selectedModelId={interpretation.selectedModelId}
            onModelChange={switchModel}
          />

          {/* 3. Extracted Inputs Card (with inline editing and validation badges) */}
          <ExtractedInputsCard
            modelId={interpretation.selectedModelId}
            inputs={editedInputs}
            inputSources={inputSources}
            errors={validation.errors}
            onInputChange={updateInput}
          />

          {/* 4. Clarification & Missing Inputs Card */}
          <ClarificationCard
            missingInputs={interpretation.missingInputs}
            ambiguousFields={interpretation.ambiguousFields}
          />

          {/* 5. Assumptions & Modeling Scope Card */}
          <AssumptionsCard assumptions={interpretation.assumptions} />

          {/* Sticky Execution Action Footer */}
          <div className="sticky bottom-4 z-20 rounded-2xl border border-primary/30 bg-surface/95 backdrop-blur-md p-4 sm:p-5 shadow-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-xl border shrink-0 ${
                  validation.isValid
                    ? 'border-[#35C99A]/40 bg-[#35C99A]/10 text-[#35C99A]'
                    : 'border-red-500/40 bg-red-500/10 text-red-400'
                }`}
              >
                {validation.isValid ? (
                  <CheckCircle2 className="h-5 w-5" />
                ) : (
                  <AlertTriangle className="h-5 w-5" />
                )}
              </div>

              <div>
                <div className="text-xs font-mono font-semibold text-foreground uppercase tracking-wider">
                  {validation.isValid ? 'Validation Passed' : `${errorCount} Input Error(s)`}
                </div>
                <div className="text-xs text-muted-foreground font-sans">
                  {validation.isValid
                    ? 'All parameters conform to mathematical boundaries. Ready to execute.'
                    : 'Correct the flagged parameter errors above before continuing to workspace.'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 sm:self-center">
              <Button
                variant="outline"
                size="sm"
                onClick={resetToPrompt}
                className="font-mono text-xs"
              >
                Change Description
              </Button>

              <Button
                size="default"
                disabled={!validation.isValid}
                onClick={createSimulation}
                className="gap-2 font-semibold bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg px-6 shrink-0"
              >
                <SlidersHorizontal className="h-4 w-4" />
                <span>Open Simulation Workspace</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </PageContainer>
  );
};
