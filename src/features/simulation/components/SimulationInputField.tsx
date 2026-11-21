import React from 'react';
import {
  formatINR,
  formatPercent,
  formatYears,
  formatHours,
  formatDays,
  formatWeeks,
  formatUnits,
  formatNumber,
} from '@/lib/formatters';
import { AlertCircle } from 'lucide-react';

export interface SimulationInputFieldProps {
  id: string;
  label: string;
  description?: string;
  value: number | '';
  onChange: (val: number | '') => void;
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
  placeholder?: string;
  error?: string;
  helperFormat?: 'inr' | 'percent' | 'years' | 'hours' | 'days' | 'weeks' | 'units' | 'number';
}

export const SimulationInputField: React.FC<SimulationInputFieldProps> = ({
  id,
  label,
  description,
  value,
  onChange,
  unit,
  min,
  max,
  step = 1,
  placeholder,
  error,
  helperFormat,
}) => {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (raw === '') {
      onChange('');
      return;
    }
    const parsed = Number(raw);
    if (!Number.isNaN(parsed)) {
      onChange(parsed);
    }
  };

  // Helper formatted preview
  let formattedPreview: string | null = null;
  if (typeof value === 'number' && Number.isFinite(value)) {
    switch (helperFormat) {
      case 'inr':
        formattedPreview = formatINR(value, { maximumFractionDigits: 0 });
        break;
      case 'percent':
        formattedPreview = formatPercent(value);
        break;
      case 'years':
        formattedPreview = formatYears(value);
        break;
      case 'hours':
        formattedPreview = formatHours(value);
        break;
      case 'days':
        formattedPreview = formatDays(value);
        break;
      case 'weeks':
        formattedPreview = formatWeeks(value);
        break;
      case 'units':
        formattedPreview = formatUnits(value);
        break;
      case 'number':
        formattedPreview = formatNumber(value);
        break;
      default:
        formattedPreview = null;
    }
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <label
          htmlFor={id}
          className="text-xs font-medium text-foreground/90 tracking-wide"
        >
          {label}
        </label>
        {unit && (
          <span className="font-mono text-[11px] text-muted-foreground bg-surface-elevated/80 px-2 py-0.5 rounded border border-border/80">
            {unit}
          </span>
        )}
      </div>

      {description && (
        <p className="text-[11px] text-muted-foreground leading-normal">
          {description}
        </p>
      )}

      <div className="relative mt-1">
        <input
          id={id}
          name={id}
          type="number"
          min={min}
          max={max}
          step={step}
          value={value === '' ? '' : value}
          onChange={handleChange}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`w-full rounded-lg border bg-surface-elevated/60 px-3.5 py-2 font-mono text-sm text-foreground placeholder:text-muted-foreground/50 transition-colors focus:outline-none focus:ring-1 ${
            error
              ? 'border-red-500/70 focus:border-red-500 focus:ring-red-500/30'
              : 'border-border/80 hover:border-border focus:border-primary focus:ring-primary/40'
          }`}
        />

        {formattedPreview && !error && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
            <span className="text-xs font-mono font-medium text-primary/80 bg-surface/90 px-1.5 py-0.5 rounded border border-primary/20 shadow-sm">
              {formattedPreview}
            </span>
          </div>
        )}
      </div>

      {/* Constraints & Errors */}
      <div className="flex items-center justify-between min-h-[18px]">
        {error ? (
          <div
            id={`${id}-error`}
            className="flex items-center gap-1.5 text-[11px] text-red-400 font-mono mt-0.5"
            role="alert"
          >
            <AlertCircle className="h-3 w-3 shrink-0" />
            <span>{error}</span>
          </div>
        ) : (
          <div className="text-[10px] font-mono text-muted-foreground/70">
            {min !== undefined && max !== undefined
              ? `Range: ${min.toLocaleString()} to ${max.toLocaleString()}`
              : min !== undefined
              ? `Min: ${min.toLocaleString()}`
              : max !== undefined
              ? `Max: ${max.toLocaleString()}`
              : null}
          </div>
        )}
      </div>
    </div>
  );
};
