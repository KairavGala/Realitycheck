import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { formatINR, formatCompactINR } from '@/lib/formatters';

export interface BusinessPricingChartProps {
  revenue: number;
  variableCosts: number;
  fixedCosts: number;
  profit: number;
  className?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    value: number;
    name: string;
    payload: { category: string; value: number; fill: string; description: string };
  }>;
}

const CustomTooltip: React.FC<CustomTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;

  return (
    <div className="rounded-xl border border-border bg-surface-elevated/95 p-3.5 shadow-xl backdrop-blur-md min-w-[200px] space-y-1.5">
      <div className="font-mono text-xs font-semibold text-foreground border-b border-border/60 pb-1.5">
        {item.category}
      </div>
      <div className="flex items-center justify-between gap-3 font-mono text-xs">
        <span className="text-muted-foreground text-[11px]">Monthly Total:</span>
        <span className="font-bold text-foreground">
          {formatINR(item.value, { showSign: true, maximumFractionDigits: 0 })}
        </span>
      </div>
      <div className="text-[11px] text-muted-foreground/80 font-mono leading-normal pt-1">
        {item.description}
      </div>
    </div>
  );
};

export const BusinessPricingChart: React.FC<BusinessPricingChartProps> = ({
  revenue,
  variableCosts,
  fixedCosts,
  profit,
  className,
}) => {
  const chartData = [
    {
      category: 'Revenue',
      value: revenue,
      fill: '#648CFF',
      description: 'Gross receipts earned from customer unit sales',
    },
    {
      category: 'Variable Costs',
      value: variableCosts,
      fill: '#F0B65A',
      description: 'Direct fulfillment and unit production costs',
    },
    {
      category: 'Fixed Costs',
      value: fixedCosts,
      fill: '#A78BFA',
      description: 'Monthly fixed operating overhead and administrative expenses',
    },
    {
      category: 'Operating Profit',
      value: profit,
      fill: profit >= 0 ? '#35C99A' : '#EF4444',
      description: profit >= 0 ? 'Net operating earnings remaining' : 'Operating cash shortfall (loss)',
    },
  ];

  return (
    <div className={`w-full min-w-0 overflow-hidden rounded-2xl border border-border bg-surface p-4 sm:p-5 shadow-sm ${className || ''}`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 border-b border-border/60 pb-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-foreground font-mono uppercase tracking-wider">
            Monthly Cost & Revenue Structure
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Operational snapshot comparing top-line revenue, expense categories, and net profit
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-mono shrink-0">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#648CFF]" />
            <span className="text-muted-foreground">Revenue</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#F0B65A]" />
            <span className="text-muted-foreground">Variable</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#A78BFA]" />
            <span className="text-muted-foreground">Fixed</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className={`h-2.5 w-2.5 rounded-sm ${profit >= 0 ? 'bg-[#35C99A]' : 'bg-[#EF4444]'}`} />
            <span className="text-muted-foreground">Profit</span>
          </div>
        </div>
      </div>

      <div className="h-72 sm:h-80 w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart
            data={chartData}
            margin={{ top: 15, right: 10, left: -10, bottom: 0 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#222938"
              vertical={false}
            />

            <XAxis
              dataKey="category"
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

            <Tooltip content={<CustomTooltip />} />

            <Bar dataKey="value" radius={[6, 6, 0, 0]}>
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.fill} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
