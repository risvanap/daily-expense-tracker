import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';
import { Card, CardHeader } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { buildWeekdaySpendSeries } from '../../utils/analytics';
import { formatCurrency } from '../../utils/formatters';

function CustomWeekdayTooltip({ active, payload, currency }) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-xl border border-border-strong bg-surface-elevated px-3 py-2 shadow-modal">
      <p className="text-[11px] font-medium text-ink-secondary">
        {item.day} {item.isPeak ? '· Peak spending day' : ''}
      </p>
      <p className="mt-0.5 text-sm font-bold text-ink-primary tabular-nums">
        {formatCurrency(item.amount, currency)}
      </p>
      <p className="text-[11px] text-ink-muted tabular-nums">
        {item.count} {item.count === 1 ? 'expense' : 'expenses'} (30d)
      </p>
    </div>
  );
}

export function WeekdaySpendChart({ transactions, currency }) {
  const series = useMemo(
    () => buildWeekdaySpendSeries(transactions),
    [transactions]
  );

  const peakDay = useMemo(() => series.find((d) => d.isPeak) || null, [series]);

  return (
    <Card className="flex flex-col">
      <CardHeader
        title="Weekly Spending Rhythm"
        subtitle="Last 30 days spend by day of week"
        action={peakDay ? <Badge variant="indigo">Peak: {peakDay.day}</Badge> : null}
        className="mb-4"
      />

      <div className="h-[190px] w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={series} margin={{ top: 6, right: 4, left: -16, bottom: 0 }}>
            <XAxis
              dataKey="day"
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
              dy={6}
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
              width={52}
            />
            <Tooltip
              content={<CustomWeekdayTooltip currency={currency} />}
              cursor={{ fill: 'var(--bg-surface-subtle)', opacity: 0.45 }}
            />
            <Bar dataKey="amount" radius={[6, 6, 0, 0]} maxBarSize={28}>
              {series.map((entry) => (
                <Cell
                  key={entry.day}
                  fill={entry.isPeak ? '#6366F1' : '#10B981'}
                  opacity={entry.isPeak ? 1 : 0.72}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
