import React from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { TimeSeriesPoint } from '@/types/simulation';
import { formatINR, formatCompactINR } from '@/lib/formatters';

export interface ProjectionChartProps {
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

  const yearLabel = typeof label === 'number' ? (label === 0 ? 'Start (Year 0)' : `Year ${label}`) : label;

  return (
    <div className="rounded-xl border border-border bg-surface-elevated/95 p-3.5 shadow-xl backdrop-blur-md min-w-[200px] space-y-2">
      <div className="font-mono text-xs font-semibold text-foreground border-b border-border/60 pb-1.5">
        {yearLabel}
      </div>

      <div className="space-y-1.5 font-mono text-xs">
        {payload.map((entry) => {
          const isPortfolio = entry.dataKey === 'portfolioValue';
          const labelName = isPortfolio ? 'Projected Portfolio' : 'Cumulative Deposited';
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
                {formatINR(entry.value, { maximumFractionDigits: 0 })}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const ProjectionChart: React.FC<ProjectionChartProps> = ({ dataPoints, className }) => {
  if (!dataPoints || dataPoints.length === 0) {
    return (
      <div className="flex h-72 items-center justify-center rounded-xl border border-border bg-surface/50 text-xs font-mono text-muted-foreground">
        No projection points available to display.
      </div>
    );
  }

  return (
    <div className={`w-full min-w-0 overflow-hidden rounded-2xl border border-border bg-surface p-4 sm:p-5 shadow-sm ${className || ''}`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 border-b border-border/60 pb-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-foreground font-mono uppercase tracking-wider">
            Portfolio Value Trajectory
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Annual projection comparing cumulative capital contributed against total compounded value
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-mono shrink-0">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#648CFF]" />
            <span className="text-muted-foreground">Portfolio Value</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#35C99A]" />
            <span className="text-muted-foreground">Contributions</span>
          </div>
        </div>
      </div>

      <div className="h-72 sm:h-80 w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <AreaChart
            data={dataPoints}
            margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
          >
            <defs>
              <linearGradient id="portfolioGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#648CFF" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#648CFF" stopOpacity={0.0} />
              </linearGradient>
              <linearGradient id="contributionsGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#35C99A" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#35C99A" stopOpacity={0.0} />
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
              fontFamily="JetBrains Mono, monospace"
              tickLine={false}
              axisLine={{ stroke: '#222938' }}
              tickFormatter={(p) => (p === 0 ? 'Start' : `Y${p}`)}
            />

            <YAxis
              stroke="#64748B"
              fontSize={11}
              fontFamily="JetBrains Mono, monospace"
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => formatCompactINR(v)}
              width={65}
            />

            <Tooltip content={<CustomTooltip />} />

            <Legend
              verticalAlign="bottom"
              height={36}
              content={() => null} // Using custom header legend
            />

            {/* Total Portfolio Value Area */}
            <Area
              type="monotone"
              dataKey="portfolioValue"
              name="Portfolio Value"
              stroke="#648CFF"
              strokeWidth={2.5}
              fillOpacity={1}
              fill="url(#portfolioGradient)"
            />

            {/* Cumulative Contributions Area */}
            <Area
              type="monotone"
              dataKey="cumulativeContributions"
              name="Cumulative Contributions"
              stroke="#35C99A"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#contributionsGradient)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
