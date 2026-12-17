import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Card, CardHeader } from '../ui/Card';
import { buildSpendingTrendSeries } from '../../utils/analytics';
import { formatCurrency, formatDisplayDate } from '../../utils/formatters';

function CustomTrendTooltip({ active, payload, currency, showIncome }) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-xl border border-border-strong bg-surface-elevated px-3.5 py-2.5 shadow-modal space-y-1">
      <p className="text-[11px] font-medium text-ink-secondary tabular-nums">
        {formatDisplayDate(item.date)} ({item.label})
      </p>
      <div className="flex items-center justify-between gap-4 text-xs tabular-nums">
        <span className="flex items-center gap-1.5 text-ink-secondary">
          <span className="h-2 w-2 rounded-full bg-accent-primary" />
          Expense
        </span>
        <span className="font-bold text-ink-primary">
          {formatCurrency(item.amount, currency)}
        </span>
      </div>
      {showIncome && (
        <div className="flex items-center justify-between gap-4 text-xs tabular-nums">
          <span className="flex items-center gap-1.5 text-ink-secondary">
            <span className="h-2 w-2 rounded-full bg-accent-secondary" />
            Income
          </span>
          <span className="font-bold text-accent-secondary">
            +{formatCurrency(item.income, currency)}
          </span>
        </div>
      )}
    </div>
  );
}

export function SpendingTrendChart({ transactions, currency, range, onRangeChange }) {
  const [mode, setMode] = useState('cashflow'); // 'cashflow' | 'expense'
  const days = range === '30d' ? 30 : 7;

  const series = useMemo(
    () => buildSpendingTrendSeries(transactions, days),
    [transactions, days]
  );

  const { totalExpense, totalIncome } = useMemo(
    () =>
      series.reduce(
        (acc, pt) => ({
          totalExpense: acc.totalExpense + pt.amount,
          totalIncome: acc.totalIncome + pt.income,
        }),
        { totalExpense: 0, totalIncome: 0 }
      ),
    [series]
  );

  const showIncome = mode === 'cashflow';

  return (
    <Card className="flex flex-col">
      <CardHeader
        title="Cashflow & Spending Trend"
        subtitle={
          showIncome
            ? `In ${formatCurrency(totalIncome, currency)} · Out ${formatCurrency(
                totalExpense,
                currency
              )} (${days}d)`
            : `Total ${formatCurrency(totalExpense, currency)} spent over last ${days} days`
        }
        action={
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-control border border-border-subtle bg-surface-subtle p-0.5">
              {[
                { id: 'cashflow', label: 'Both' },
                { id: 'expense', label: 'Spend' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`rounded-[8px] px-2 py-1 text-[11px] font-semibold transition-colors ${
                    mode === m.id
                      ? 'bg-surface text-ink-primary shadow-sm'
                      : 'text-ink-secondary hover:text-ink-primary'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="inline-flex rounded-control border border-border-subtle bg-surface-subtle p-0.5">
              {['7d', '30d'].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => onRangeChange(opt)}
                  className={`rounded-[8px] px-2.5 py-1 text-xs font-semibold uppercase transition-colors ${
                    range === opt
                      ? 'bg-surface text-ink-primary shadow-sm'
                      : 'text-ink-secondary hover:text-ink-primary'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        }
        className="mb-4"
      />

      <div className="h-[240px] w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={series} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
            <defs>
              <linearGradient id="spendAreaGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10B981" stopOpacity={0.32} />
                <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
              </linearGradient>
              <linearGradient id="incomeAreaGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6366F1" stopOpacity={0.28} />
                <stop offset="95%" stopColor="#6366F1" stopOpacity={0.0} />
              </linearGradient>
            </defs>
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
              interval={days === 30 ? 4 : 0}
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
              content={<CustomTrendTooltip currency={currency} showIncome={showIncome} />}
              cursor={{ stroke: 'var(--border-strong)', strokeWidth: 1 }}
            />
            {showIncome && (
              <Area
                type="monotone"
                dataKey="income"
                stroke="#6366F1"
                strokeWidth={2}
                strokeDasharray="4 3"
                fill="url(#incomeAreaGradient)"
                activeDot={{
                  r: 4,
                  fill: '#6366F1',
                  stroke: 'var(--bg-surface)',
                  strokeWidth: 2,
                }}
              />
            )}
            <Area
              type="monotone"
              dataKey="amount"
              stroke="#10B981"
              strokeWidth={2.25}
              fill="url(#spendAreaGradient)"
              activeDot={{
                r: 5,
                fill: '#10B981',
                stroke: 'var(--bg-surface)',
                strokeWidth: 2,
              }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
