import React from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface SimulationErrorStateProps {
  title?: string;
  message: string;
  details?: string;
  onReset?: () => void;
}

export const SimulationErrorState: React.FC<SimulationErrorStateProps> = ({
  title = 'Simulation Calculation Error',
  message,
  details,
  onReset,
}) => {
  return (
    <div className="rounded-2xl border border-red-500/30 bg-red-500/5 p-6 sm:p-8 text-center shadow-sm">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 mb-4">
        <AlertCircle className="h-6 w-6" />
      </div>

      <h3 className="text-base font-bold text-foreground sm:text-lg mb-1">
        {title}
      </h3>

      <p className="max-w-md mx-auto text-xs sm:text-sm text-red-300/90 leading-relaxed mb-4">
        {message}
      </p>

      {details && (
        <div className="max-w-md mx-auto rounded-lg border border-red-500/20 bg-surface/80 p-3 text-left font-mono text-xs text-red-400 mb-6 overflow-x-auto">
          {details}
        </div>
      )}

      {onReset && (
        <Button
          variant="outline"
          size="sm"
          onClick={onReset}
          className="gap-2 border-red-500/30 text-red-300 hover:bg-red-500/10"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset Configuration</span>
        </Button>
      )}
    </div>
  );
};
