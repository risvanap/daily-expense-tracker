import React, { useMemo, useState } from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { PieChart as PieIcon } from 'lucide-react';
import { Card, CardHeader } from '../ui/Card';
import { EmptyState } from '../ui/EmptyState';
import { buildCategoryBreakdown } from '../../utils/analytics';
import { formatCurrency } from '../../utils/formatters';

function CustomDonutTooltip({ active, payload, currency }) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-xl border border-border-strong bg-surface-elevated px-3 py-2 shadow-modal">
      <div className="flex items-center gap-2">
        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
        <span className="text-xs font-semibold text-ink-primary">{item.label}</span>
      </div>
      <p className="mt-1 text-sm font-bold text-ink-primary tabular-nums">
        {formatCurrency(item.amount, currency)}
      </p>
      <p className="text-[11px] text-ink-secondary tabular-nums">
        {item.percentage.toFixed(1)}% · {item.count} {item.count === 1 ? 'entry' : 'entries'}
      </p>
    </div>
  );
}

export function CategoryBreakdown({ transactions, currency, onOpenQuickAdd }) {
  const [activeIndex, setActiveIndex] = useState(null);

  const breakdown = useMemo(
    () => buildCategoryBreakdown(transactions),
    [transactions]
  );

  const totalMonthSpend = useMemo(
    () => breakdown.reduce((sum, item) => sum + item.amount, 0),
    [breakdown]
  );

  const activeSlice = activeIndex !== null ? breakdown[activeIndex] : null;

  return (
    <Card className="flex flex-col">
      <CardHeader
        title="Category Breakdown"
        subtitle="Current month share by category"
        className="mb-3"
      />

      {breakdown.length === 0 ? (
        <EmptyState
          icon={PieIcon}
          title="No spending this month"
          description="Log an expense in the current month to visualize your category mix."
          primaryActionLabel="Log Expense"
          onPrimaryAction={onOpenQuickAdd}
          compact
        />
      ) : (
        <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
          {/* Donut Chart */}
          <div className="relative h-[210px] sm:col-span-6">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={breakdown}
                  dataKey="amount"
                  nameKey="label"
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={84}
                  paddingAngle={3}
                  stroke="none"
                  onMouseEnter={(_, idx) => setActiveIndex(idx)}
                  onMouseLeave={() => setActiveIndex(null)}
                >
                  {breakdown.map((entry, idx) => (
                    <Cell
                      key={entry.id}
                      fill={entry.color}
                      opacity={activeIndex === null || activeIndex === idx ? 1 : 0.35}
                      className="transition-opacity duration-150 cursor-pointer outline-none"
                    />
                  ))}
                </Pie>
                <Tooltip content={<CustomDonutTooltip currency={currency} />} />
              </PieChart>
            </ResponsiveContainer>

            {/* Center readout */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-4">
              <span className="text-[11px] font-medium text-ink-secondary truncate max-w-[100px]">
                {activeSlice ? activeSlice.label : 'Month Total'}
              </span>
              <span className="mt-0.5 text-sm font-bold text-ink-primary tabular-nums">
                {formatCurrency(
                  activeSlice ? activeSlice.amount : totalMonthSpend,
                  currency,
                  { compact: true }
                )}
              </span>
            </div>
          </div>

          {/* Interactive Legend */}
          <div className="space-y-2 sm:col-span-6">
            {breakdown.map((item, idx) => (
              <div
                key={item.id}
                onMouseEnter={() => setActiveIndex(idx)}
                onMouseLeave={() => setActiveIndex(null)}
                className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition-colors cursor-default ${
                  activeIndex === idx ? 'bg-surface-subtle' : ''
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="truncate font-medium text-ink-primary">{item.label}</span>
                </div>
                <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
                  <span className="text-ink-muted">{Math.round(item.percentage)}%</span>
                  <span className="font-semibold text-ink-primary">
                    {formatCurrency(item.amount, currency)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
