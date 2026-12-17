import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Card, CardHeader } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { buildMonthlyCashflowSeries } from '../../utils/analytics';
import { formatCurrency } from '../../utils/formatters';

function CustomCashflowTooltip({ active, payload, currency }) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0].payload;
  const isPositive = item.net >= 0;

  return (
    <div className="rounded-xl border border-border-strong bg-surface-elevated px-3.5 py-2.5 shadow-modal space-y-1.5">
      <div className="flex items-center justify-between gap-4">
        <span className="text-xs font-semibold text-ink-primary">{item.label}</span>
        {item.income > 0 && (
          <span className="text-[11px] font-semibold text-accent-primary tabular-nums">
            {item.savingsRate >= 0 ? `${item.savingsRate}% saved` : `${item.savingsRate}%`}
          </span>
        )}
      </div>

      <div className="space-y-1 text-xs tabular-nums">
        <div className="flex items-center justify-between gap-5">
          <span className="flex items-center gap-1.5 text-ink-secondary">
            <span className="h-2 w-2 rounded-full bg-accent-secondary" />
            Income
          </span>
          <span className="font-semibold text-ink-primary">
            +{formatCurrency(item.income, currency)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-5">
          <span className="flex items-center gap-1.5 text-ink-secondary">
            <span className="h-2 w-2 rounded-full bg-accent-primary" />
            Expense
          </span>
          <span className="font-semibold text-ink-primary">
            -{formatCurrency(item.expense, currency)}
          </span>
        </div>
        <div className="border-t border-border-subtle pt-1 flex items-center justify-between gap-5">
          <span className="text-ink-muted">Net</span>
          <span
            className={`font-bold ${isPositive ? 'text-accent-primary' : 'text-status-danger'}`}
          >
            {isPositive ? '+' : '-'}
            {formatCurrency(Math.abs(item.net), currency)}
          </span>
        </div>
      </div>
    </div>
  );
}

export function MonthlyCashflowChart({ transactions, currency }) {
  const series = useMemo(
    () => buildMonthlyCashflowSeries(transactions, 6),
    [transactions]
  );

  const currentMonth = series[series.length - 1];
  const savingsRate = currentMonth?.savingsRate ?? 0;

  return (
    <Card className="flex flex-col">
      <CardHeader
        title="6-Month Income vs Expense"
        subtitle="Monthly വരവ് (indigo) compared to ചിലവ് (emerald)"
        action={
          currentMonth && currentMonth.income > 0 ? (
            <Badge variant={savingsRate >= 20 ? 'success' : savingsRate >= 0 ? 'indigo' : 'danger'}>
              {savingsRate >= 0 ? `${savingsRate}% savings rate` : `${savingsRate}% deficit`}
            </Badge>
          ) : null
        }
        className="mb-4"
      />

      <div className="h-[240px] w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={series}
            margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
            barGap={6}
          >
            <CartesianGrid
              stroke="var(--border-subtle)"
              strokeDasharray="3 3"
              vertical={false}
            />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
              dy={8}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              allowDecimals={false}
              domain={[0, (dataMax) => (dataMax <= 0 ? 1000 : Math.ceil(dataMax * 1.15))]}
              tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
              tickFormatter={(val) =>
                val === 0 ? '0' : formatCurrency(val, currency, { compact: true })
              }
              width={56}
            />
            <Tooltip
              content={<CustomCashflowTooltip currency={currency} />}
              cursor={{ fill: 'var(--bg-surface-subtle)', opacity: 0.45 }}
            />
            <Bar
              dataKey="income"
              name="Income"
              fill="#6366F1"
              radius={[6, 6, 0, 0]}
              maxBarSize={22}
            />
            <Bar
              dataKey="expense"
              name="Expense"
              fill="#10B981"
              radius={[6, 6, 0, 0]}
              maxBarSize={22}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
