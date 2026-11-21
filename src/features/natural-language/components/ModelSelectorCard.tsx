import React from 'react';
import { TrendingUp, BookOpen, Briefcase, RefreshCw, Check } from 'lucide-react';
import { SupportedModelId } from '../types/interpretation';

export interface ModelSelectorCardProps {
  selectedModelId: SupportedModelId;
  onModelChange: (modelId: SupportedModelId) => void;
}

const MODELS = [
  {
    id: 'compound-growth' as const,
    name: 'Compound Growth',
    category: 'Finance',
    icon: TrendingUp,
    description: 'Wealth accumulation with recurring monthly contributions and interest.',
  },
  {
    id: 'study-productivity' as const,
    name: 'Study & Productivity',
    category: 'Education',
    icon: BookOpen,
    description: 'Study schedules, focused hours accumulation, and schedule adherence.',
  },
  {
    id: 'business-pricing' as const,
    name: 'Business Pricing',
    category: 'Business',
    icon: Briefcase,
    description: 'Unit pricing, direct costs, monthly fixed overhead, and break-even.',
  },
];

export const ModelSelectorCard: React.FC<ModelSelectorCardProps> = ({
  selectedModelId,
  onModelChange,
}) => {
  const currentModel = MODELS.find((m) => m.id === selectedModelId) || MODELS[0];
  const IconComponent = currentModel.icon;

  return (
    <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/70 pb-3">
        <div>
          <h4 className="text-xs font-semibold text-foreground font-mono uppercase tracking-wider flex items-center gap-1.5">
            <RefreshCw className="h-3.5 w-3.5 text-primary" />
            <span>Assigned Simulation Model</span>
          </h4>
          <p className="text-xs text-muted-foreground mt-0.5">
            Classified based on your description. You may switch to another model below.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-xs font-mono font-semibold text-primary self-start sm:self-auto">
          <IconComponent className="h-3.5 w-3.5" />
          <span>{currentModel.name}</span>
          <span className="text-primary/60">• {currentModel.category}</span>
        </span>
      </div>

      {/* Model Selection Tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {MODELS.map((m) => {
          const isSelected = m.id === selectedModelId;
          const MIcon = m.icon;

          return (
            <button
              key={m.id}
              type="button"
              onClick={() => onModelChange(m.id)}
              className={`text-left rounded-xl border p-3 transition-all duration-150 flex flex-col justify-between ${
                isSelected
                  ? 'border-primary bg-primary/10 shadow-sm ring-1 ring-primary/40'
                  : 'border-border/70 bg-surface-elevated/40 hover:bg-surface-elevated/80 hover:border-border'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <MIcon
                    className={`h-4 w-4 ${
                      isSelected ? 'text-primary' : 'text-muted-foreground'
                    }`}
                  />
                  <span
                    className={`text-xs font-bold font-mono ${
                      isSelected ? 'text-foreground' : 'text-muted-foreground'
                    }`}
                  >
                    {m.name}
                  </span>
                </div>

                {isSelected && (
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-primary text-primary-foreground text-[10px]">
                    <Check className="h-2.5 w-2.5" />
                  </span>
                )}
              </div>

              <p className="text-[11px] text-muted-foreground font-sans line-clamp-2">
                {m.description}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
};
