import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

export const QuickCreateInput: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const query = prompt.trim();
    navigate(query ? `/create?prompt=${encodeURIComponent(query)}` : '/create', {
      state: { naturalLanguagePrompt: query },
    });
  };

  return (
    <div className="rounded-xl border border-border bg-surface p-6 shadow-sm mb-10">
      <div className="flex items-center gap-2 mb-2 text-xs font-mono uppercase tracking-wider text-muted-foreground">
        <Sparkles className="h-3.5 w-3.5 text-primary" />
        <span>Quick Scenario Entry</span>
      </div>

      <h2 className="text-base font-semibold text-foreground mb-1">
        Explore a Decision in Plain Language
      </h2>
      <p className="text-xs text-muted-foreground mb-4">
        Enter a decision, hypothesis, or scenario in plain language. RealityCheck will interpret your description, map it to a simulation model, and extract its mathematical variables.
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe a decision you want to explore... (e.g. Taking a 20% salary cut for startup equity)"
            className="w-full rounded-lg border border-border bg-surface-elevated/80 px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-primary/60 focus:bg-surface-elevated focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all font-sans"
            aria-label="Describe a decision you want to explore"
          />
        </div>

        <Button type="submit" size="default" className="gap-2 shrink-0 font-medium">
          <span>Start Modeling</span>
          <ArrowRight className="h-4 w-4" />
        </Button>
      </form>
    </div>
  );
};
