import React from 'react';
import { Search, X, SlidersHorizontal } from 'lucide-react';

interface SavedSimulationFiltersProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedModel: string;
  onModelChange: (model: string) => void;
  sortBy: string;
  onSortChange: (sort: string) => void;
  counts: {
    all: number;
    'compound-growth': number;
    'study-productivity': number;
    'business-pricing': number;
  };
}

export const SavedSimulationFilters: React.FC<SavedSimulationFiltersProps> = ({
  searchQuery,
  onSearchChange,
  selectedModel,
  onModelChange,
  sortBy,
  onSortChange,
  counts,
}) => {
  const modelTabs = [
    { id: 'all', label: 'All Models', count: counts.all },
    { id: 'compound-growth', label: 'Compound Growth', count: counts['compound-growth'] },
    { id: 'study-productivity', label: 'Study & Productivity', count: counts['study-productivity'] },
    { id: 'business-pricing', label: 'Business Pricing', count: counts['business-pricing'] },
  ];

  return (
    <div className="space-y-4 mb-6">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Search input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search saved simulations by name or notes..."
            className="w-full pl-9 pr-8 py-2 rounded-xl border border-border bg-surface text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground"
              title="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Sort Dropdown */}
        <div className="flex items-center gap-2 shrink-0">
          <SlidersHorizontal className="w-4 h-4 text-muted-foreground" />
          <select
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value)}
            className="px-3 py-2 rounded-xl border border-border bg-surface text-xs font-medium text-foreground focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
          >
            <option value="updated">Recently Updated</option>
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="name">Name (A-Z)</option>
          </select>
        </div>
      </div>

      {/* Model Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-border/50 pb-3">
        {modelTabs.map((tab) => {
          const isActive = selectedModel === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onModelChange(tab.id)}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                isActive
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'bg-surface hover:bg-surface-elevated text-muted-foreground hover:text-foreground border border-border/60'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-[11px] px-1.5 py-0.2 rounded-full font-mono ${
                  isActive ? 'bg-primary-foreground/20 text-primary-foreground' : 'bg-background text-muted-foreground'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
