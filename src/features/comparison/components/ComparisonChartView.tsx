import React from 'react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  ComparisonConfig,
  ComparisonModelId,
  ChartSeriesPoint,
  BusinessPricingBarPoint,
} from '../types/comparison';
import { formatINR, formatCompactINR, formatHours } from '@/lib/formatters';

export interface ComparisonChartViewProps {
  modelId: ComparisonModelId;
  configs: ComparisonConfig[];
  timeSeriesData: ChartSeriesPoint[];
  businessPricingData: BusinessPricingBarPoint[];
}

interface CustomLineTooltipProps {
  active?: boolean;
  payload?: Array<{
    value: number;
    name: string;
    color: string;
    dataKey: string;
  }>;
  label?: string | number;
  modelId: ComparisonModelId;
  configs: ComparisonConfig[];
}

const CustomLineTooltip: React.FC<CustomLineTooltipProps> = ({
  active,
  payload,
  label,
  modelId,
  configs,
}) => {
  if (!active || !payload || payload.length === 0) return null;

  const title =
    typeof label === 'number'
      ? label === 0
        ? 'Start'
        : modelId === 'compound-growth'
        ? `Year ${label}`
        : `Week ${label}`
      : label;

  return (
    <div className="rounded-xl border border-border bg-surface-elevated/95 p-3.5 shadow-xl backdrop-blur-md min-w-[220px] space-y-2">
      <div className="font-mono text-xs font-semibold text-foreground border-b border-border/60 pb-1.5">
        {title}
      </div>

      <div className="space-y-1.5 font-mono text-xs">
        {payload.map((entry) => {
          const config = configs.find((c) => c.id === entry.dataKey);
          const configName = config ? config.name : entry.dataKey;
          const formattedVal =
            modelId === 'compound-growth'
              ? formatINR(entry.value, { maximumFractionDigits: 0 })
              : formatHours(entry.value, 1);

          return (
            <div key={entry.dataKey} className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: entry.color }}
                />
                <span className="text-muted-foreground text-[11px] truncate max-w-[120px]">
                  {configName}
                </span>
              </div>
              <span className="font-bold text-foreground">
                {formattedVal}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface CustomBarTooltipProps {
  active?: boolean;
  payload?: Array<{
    value: number;
    name: string;
    fill: string;
    dataKey: string;
    payload: BusinessPricingBarPoint;
  }>;
}

const CustomBarTooltip: React.FC<CustomBarTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  const data = payload[0].payload;

  return (
    <div className="rounded-xl border border-border bg-surface-elevated/95 p-3.5 shadow-xl backdrop-blur-md min-w-[220px] space-y-2">
      <div className="font-mono text-xs font-semibold text-foreground border-b border-border/60 pb-1.5 flex items-center gap-1.5">
        <span
          className="h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: data.color }}
        />
        <span>{data.configName}</span>
      </div>

      <div className="space-y-1 font-mono text-xs">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[#648CFF]">Revenue:</span>
          <span className="font-bold">{formatINR(data.revenue)}</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-[#F0B65A]">Total Costs:</span>
          <span className="font-bold">{formatINR(data.totalCosts)}</span>
        </div>
        <div className="flex items-center justify-between gap-3 pt-1 border-t border-border/40">
          <span className={data.profit >= 0 ? 'text-[#35C99A]' : 'text-red-400'}>
            Operating Profit:
          </span>
          <span className={`font-bold ${data.profit >= 0 ? 'text-[#35C99A]' : 'text-red-400'}`}>
            {formatINR(data.profit, { showSign: true })}
          </span>
        </div>
      </div>
    </div>
  );
};

export const ComparisonChartView: React.FC<ComparisonChartViewProps> = ({
  modelId,
  configs,
  timeSeriesData,
  businessPricingData,
}) => {
  const executedConfigs = configs.filter((c) => c.result !== null);
  if (executedConfigs.length === 0) return null;

  return (
    <div className="w-full min-w-0 overflow-hidden rounded-2xl border border-border bg-surface p-4 sm:p-5 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-foreground font-mono uppercase tracking-wider">
            {modelId === 'compound-growth' && 'Multi-Scenario Portfolio Trajectory'}
            {modelId === 'study-productivity' && 'Study Hours Accumulation Comparison'}
            {modelId === 'business-pricing' && 'Monthly Economic Comparison (Revenue, Costs, Profit)'}
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            {modelId === 'compound-growth' && 'Yearly projected portfolio values across configured alternatives'}
            {modelId === 'study-productivity' && 'Cumulative expected focused study hours across weekly timeline'}
            {modelId === 'business-pricing' && 'Comparative monthly operating economics and profit margins across configurations'}
          </p>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-3 text-xs font-mono shrink-0">
          {modelId === 'business-pricing' ? (
            <>
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#648CFF]" />
                <span className="text-muted-foreground">Revenue</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#F0B65A]" />
                <span className="text-muted-foreground">Total Costs</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#35C99A]" />
                <span className="text-muted-foreground">Profit</span>
              </div>
            </>
          ) : (
            executedConfigs.map((c) => (
              <div key={c.id} className="flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-sm"
                  style={{ backgroundColor: c.color }}
                />
                <span className="text-muted-foreground">{c.name}</span>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="h-72 sm:h-84 w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          {modelId === 'business-pricing' ? (
            <BarChart
              data={businessPricingData}
              margin={{ top: 15, right: 10, left: -10, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#222938"
                vertical={false}
              />
              <XAxis
                dataKey="configName"
                stroke="#64748B"
                fontSize={11}
                fontFamily="monospace"
                tickLine={false}
                axisLine={{ stroke: '#222938' }}
              />
              <YAxis
                stroke="#64748B"
                fontSize={11}
                fontFamily="monospace"
                tickLine={false}
                axisLine={{ stroke: '#222938' }}
                tickFormatter={(val) => formatCompactINR(val)}
              />
              <Tooltip content={<CustomBarTooltip />} />

              <Bar dataKey="revenue" name="Revenue" fill="#648CFF" radius={[4, 4, 0, 0]} />
              <Bar dataKey="totalCosts" name="Total Costs" fill="#F0B65A" radius={[4, 4, 0, 0]} />
              <Bar dataKey="profit" name="Operating Profit" fill="#35C99A" radius={[4, 4, 0, 0]} />
            </BarChart>
          ) : (
            <LineChart
              data={timeSeriesData}
              margin={{ top: 15, right: 10, left: -10, bottom: 0 }}
            >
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
                tickFormatter={(p) =>
                  p === 0
                    ? 'Start'
                    : modelId === 'compound-growth'
                    ? `Yr ${p}`
                    : `Wk ${p}`
                }
              />
              <YAxis
                stroke="#64748B"
                fontSize={11}
                fontFamily="monospace"
                tickLine={false}
                axisLine={{ stroke: '#222938' }}
                tickFormatter={(val) =>
                  modelId === 'compound-growth'
                    ? formatCompactINR(val)
                    : `${val}h`
                }
              />
              <Tooltip
                content={
                  <CustomLineTooltip
                    modelId={modelId}
                    configs={executedConfigs}
                  />
                }
              />

              {executedConfigs.map((c) => (
                <Line
                  key={c.id}
                  type="monotone"
                  dataKey={c.id}
                  name={c.name}
                  stroke={c.color}
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: c.color }}
                  activeDot={{ r: 5 }}
                  connectNulls={false}
                />
              ))}
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
};
