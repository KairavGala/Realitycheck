import React from 'react';
import { Sparkles, Loader2, ArrowRight, Lightbulb } from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface PromptInputSectionProps {
  prompt: string;
  onPromptChange: (val: string) => void;
  onSubmit: (promptToUse?: string) => void;
  isSubmitting: boolean;
}

const EXAMPLE_PROMPTS = [
  {
    label: 'Compound Growth',
    category: 'Finance',
    prompt:
      'I have ₹50,000 saved and can invest ₹5,000 every month for 10 years. Show me what happens at 8% annual growth.',
  },
  {
    label: 'Study & Productivity',
    category: 'Education',
    prompt:
      'I want to study 5 hours every day, 6 days a week, for the next 16 weeks. Assume I can maintain 80% consistency.',
  },
  {
    label: 'Business Pricing',
    category: 'Business',
    prompt:
      'I sell a product for ₹800. Each unit costs me ₹300, my monthly fixed expenses are ₹25,000, and I expect to sell 120 units per month.',
  },
  {
    label: 'Incomplete Scenario',
    category: 'Clarification',
    prompt:
      'I want to see how much my investment grows if I save ₹5,000 monthly.',
  },
];

export const PromptInputSection: React.FC<PromptInputSectionProps> = ({
  prompt,
  onPromptChange,
  onSubmit,
  isSubmitting,
}) => {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isSubmitting) return;
    onSubmit();
  };

  const handleSelectExample = (examplePrompt: string) => {
    onPromptChange(examplePrompt);
    onSubmit(examplePrompt);
  };

  const charCount = prompt.length;
  const isOverLimit = charCount > 2000;

  return (
    <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm space-y-6">
      {/* Header */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-primary">
          <Sparkles className="h-4 w-4" />
          <span>Natural-Language Scenario Builder</span>
        </div>
        <h2 className="text-xl sm:text-2xl font-bold text-foreground font-sans tracking-tight">
          Describe your situation. RealityCheck builds the simulation.
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed max-w-2xl font-sans">
          State your investment, study schedule, or business pricing hypothesis in ordinary language. RealityCheck will identify the appropriate model, extract parameters, and prepare your review.
        </p>
      </div>

      {/* Main Prompt Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="relative">
          <textarea
            value={prompt}
            onChange={(e) => onPromptChange(e.target.value)}
            disabled={isSubmitting}
            placeholder="e.g. 'I have ₹50,000 saved and can invest ₹5,000 every month for 10 years at 8% annual growth.' or 'I plan to study 5 hours every day, 6 days a week...'"
            rows={4}
            className={`w-full rounded-xl border bg-surface-elevated/70 p-4 text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none transition-all duration-150 resize-y min-h-[110px] ${
              isOverLimit
                ? 'border-red-500 focus:border-red-500 focus:ring-1 focus:ring-red-500'
                : 'border-border/80 focus:border-primary focus:ring-1 focus:ring-primary'
            }`}
          />

          <div className="flex items-center justify-between mt-1.5 px-1 text-[11px] font-mono text-muted-foreground">
            <span>Powered by Gemini AI • Structured Extraction Only</span>
            <span className={isOverLimit ? 'text-red-400 font-bold' : ''}>
              {charCount} / 2,000
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2 text-xs text-muted-foreground font-sans">
            <Lightbulb className="h-4 w-4 text-amber-400 shrink-0" />
            <span>Click any example below or type your own hypothesis above.</span>
          </div>

          <Button
            type="submit"
            disabled={!prompt.trim() || isSubmitting || isOverLimit}
            className="gap-2 font-semibold shadow-md bg-primary text-primary-foreground hover:bg-primary/90 px-6 shrink-0"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Interpreting Scenario...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 fill-current" />
                <span>Interpret Scenario</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>
        </div>
      </form>

      {/* Suggested Examples */}
      <div className="space-y-2.5 pt-2 border-t border-border/60">
        <span className="text-xs font-mono uppercase tracking-wider text-muted-foreground block">
          Try an example prompt:
        </span>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {EXAMPLE_PROMPTS.map((ex) => (
            <button
              key={ex.label}
              type="button"
              onClick={() => handleSelectExample(ex.prompt)}
              disabled={isSubmitting}
              className="text-left rounded-xl border border-border/70 bg-surface-elevated/40 hover:bg-surface-elevated/80 p-3 transition-all duration-150 group hover:border-primary/50 focus:outline-none focus:ring-1 focus:ring-primary"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-semibold text-foreground group-hover:text-primary transition-colors font-mono">
                  {ex.label}
                </span>
                <span className="text-[10px] font-mono text-muted-foreground/80 px-1.5 py-0.2 rounded border border-border/60 bg-surface">
                  {ex.category}
                </span>
              </div>
              <p className="text-xs text-muted-foreground line-clamp-2 font-sans group-hover:text-foreground/90 transition-colors">
                "{ex.prompt}"
              </p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
