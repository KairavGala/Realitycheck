import React, { useState } from 'react';
import { Sparkles, Lightbulb, Copy, Check, Cpu } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface InsightsOverviewCardProps {
  summary: string;
  keyTakeaway: string;
  mode: 'ai' | 'offline';
  modelUsed?: string;
  generatedAt: string;
}

export const InsightsOverviewCard: React.FC<InsightsOverviewCardProps> = ({
  summary,
  keyTakeaway,
  mode,
  modelUsed,
  generatedAt,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    const textToCopy = `RealityCheck Insights:\n\nSummary: ${summary}\n\nKey Takeaway: ${keyTakeaway}`;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formattedTime = new Date(generatedAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="rounded-xl border border-border bg-surface p-5 sm:p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-border/50">
        <div className="flex items-center gap-2">
          {mode === 'ai' ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Sparkles className="w-3.5 h-3.5" />
              AI Synthesis {modelUsed ? `(${modelUsed})` : ''}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <Cpu className="w-3.5 h-3.5" />
              Deterministic Offline Analysis
            </span>
          )}
          <span className="text-xs text-muted-foreground">Generated at {formattedTime}</span>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={handleCopy}
          className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground gap-1.5"
          title="Copy insights summary"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </Button>
      </div>

      <div className="space-y-4">
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
            Executive Summary
          </h4>
          <p className="text-sm sm:text-base text-foreground leading-relaxed">
            {summary}
          </p>
        </div>

        <div className="rounded-lg border-l-4 border-indigo-500 bg-indigo-500/10 p-4">
          <div className="flex items-start gap-2.5">
            <Lightbulb className="w-4 h-4 text-indigo-400 mt-0.5 shrink-0" />
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-indigo-300 block mb-1">
                Strategic Takeaway
              </span>
              <p className="text-sm text-foreground/90 font-medium leading-normal">
                {keyTakeaway}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
