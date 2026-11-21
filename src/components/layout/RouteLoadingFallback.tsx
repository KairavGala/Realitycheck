import React from 'react';

export const RouteLoadingFallback: React.FC = () => {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading page content"
      className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-pulse space-y-6"
    >
      {/* Header skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-6">
        <div className="space-y-2.5">
          <div className="h-8 w-64 bg-surface-elevated/70 rounded-lg" />
          <div className="h-4 w-96 max-w-full bg-surface-elevated/40 rounded" />
        </div>
        <div className="h-9 w-32 bg-surface-elevated/50 rounded-lg shrink-0" />
      </div>

      {/* Content skeleton grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 rounded-2xl border border-border/60 bg-surface/80 p-6 space-y-4">
          <div className="h-5 w-40 bg-surface-elevated/60 rounded" />
          <div className="space-y-3 pt-2">
            <div className="h-10 w-full bg-surface-elevated/40 rounded-lg" />
            <div className="h-10 w-full bg-surface-elevated/40 rounded-lg" />
            <div className="h-10 w-full bg-surface-elevated/40 rounded-lg" />
          </div>
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-border/60 bg-surface/80 p-6 space-y-4">
          <div className="h-5 w-48 bg-surface-elevated/60 rounded" />
          <div className="h-64 w-full bg-surface-elevated/30 rounded-xl" />
        </div>
      </div>
      <span className="sr-only">Loading simulation workspace...</span>
    </div>
  );
};
