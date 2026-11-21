import React from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { TimeSeriesPoint } from '@/types/simulation';
import { formatHours } from '@/lib/formatters';

export interface StudyProductivityChartProps {
  dataPoints: TimeSeriesPoint[];
  className?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    value: number;
    name: string;
    color: string;
    dataKey: string;
  }>;
  label?: string | number;
}

const CustomTooltip: React.FC<CustomTooltipProps> = ({ active, payload, label }) => {
  if (!active || !payload || payload.length === 0) return null;

  const weekLabel = typeof label === 'number' ? (label === 0 ? 'Start (Week 0)' : `Week ${label}`) : label;

  return (
    <div className="rounded-xl border border-border bg-surface-elevated/95 p-3.5 shadow-xl backdrop-blur-md min-w-[200px] space-y-2">
      <div className="font-mono text-xs font-semibold text-foreground border-b border-border/60 pb-1.5">
        {weekLabel}
      </div>

      <div className="space-y-1.5 font-mono text-xs">
        {payload.map((entry) => {
          let labelName = 'Completed Hours';
          if (entry.dataKey === 'plannedHours') labelName = 'Planned Target';
          if (entry.dataKey === 'missedHours') labelName = 'Estimated Missed';

          return (
            <div key={entry.dataKey} className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: entry.color }}
                />
                <span className="text-muted-foreground text-[11px]">{labelName}</span>
              </div>
              <span className="font-bold text-foreground">
                {formatHours(entry.value)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const StudyProductivityChart: React.FC<StudyProductivityChartProps> = ({
  dataPoints,
  className,
}) => {
  if (!dataPoints || dataPoints.length === 0) {
    return (
      <div className="flex h-72 items-center justify-center rounded-xl border border-border bg-surface/50 text-xs font-mono text-muted-foreground">
        No study projection data available.
      </div>
    );
  }

  return (
    <div className={`w-full min-w-0 overflow-hidden rounded-2xl border border-border bg-surface p-4 sm:p-5 shadow-sm ${className || ''}`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 border-b border-border/60 pb-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-foreground font-mono uppercase tracking-wider">
            Study Hours Accumulation Trajectory
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Weekly projection comparing cumulative planned study targets against expected completed hours
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-mono shrink-0">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#35C99A]" />
            <span className="text-muted-foreground">Expected Completed</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#648CFF]" />
            <span className="text-muted-foreground">Planned Target</span>
          </div>
        </div>
      </div>

      <div className="h-72 sm:h-80 w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <AreaChart
            data={dataPoints}
            margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
          >
            <defs>
              <linearGradient id="completedGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#35C99A" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#35C99A" stopOpacity={0.0} />
              </linearGradient>
              <linearGradient id="plannedGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#648CFF" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#648CFF" stopOpacity={0.0} />
              </linearGradient>
            </defs>

            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#222938"
              vertical={false}
            />

            <XAxis
              dataKey="period"
              stroke="#64748B"
              fontSize={11}
              fontFamily="monospace"
              tickLine={false}
              axisLine={{ stroke: '#222938' }}
              tickFormatter={(period) => (period === 0 ? 'Start' : `Wk ${period}`)}
            />

            <YAxis
              stroke="#64748B"
              fontSize={11}
              fontFamily="monospace"
              tickLine={false}
              axisLine={{ stroke: '#222938' }}
              tickFormatter={(val) => `${val}h`}
            />

            <Tooltip content={<CustomTooltip />} />

            <Area
              type="monotone"
              dataKey="plannedHours"
              stroke="#648CFF"
              strokeWidth={2}
              strokeDasharray="4 4"
              fillOpacity={1}
              fill="url(#plannedGrad)"
              name="Planned Target"
            />

            <Area
              type="monotone"
              dataKey="completedHours"
              stroke="#35C99A"
              strokeWidth={2.5}
              fillOpacity={1}
              fill="url(#completedGrad)"
              name="Expected Completed"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
