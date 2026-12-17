import React, { useMemo } from 'react';
import { Card, CardHeader } from '../ui/Card';
import { buildPaymentModeBreakdown } from '../../utils/analytics';
import { formatCurrency } from '../../utils/formatters';

export function PaymentModeCard({ transactions, currency }) {
  const { total, modes } = useMemo(
    () => buildPaymentModeBreakdown(transactions),
    [transactions]
  );

  return (
    <Card className="flex flex-col justify-between">
      <div>
        <CardHeader
          title="Payment Mode Split"
          subtitle="Current month expenses across UPI, Card & Cash"
          className="mb-4"
        />

        {/* Segmented Proportion Bar */}
        <div className="flex h-3 w-full overflow-hidden rounded-full bg-surface-subtle p-0.5 gap-0.5">
          {total === 0 ? (
            <div className="h-full w-full rounded-full bg-border-subtle/50" />
          ) : (
            modes
              .filter((m) => m.amount > 0)
              .map((mode) => (
                <div
                  key={mode.id}
                  title={`${mode.label}: ${Math.round(mode.percentage)}%`}
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.max(4, mode.percentage)}%`,
                    backgroundColor: mode.color,
                  }}
                />
              ))
          )}
        </div>
      </div>

      {/* Mode Breakdown Rows */}
      <div className="mt-5 space-y-3">
        {modes.map((mode) => {
          const Icon = mode.icon;
          return (
            <div
              key={mode.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-border-subtle/70 bg-surface-subtle/40 px-3 py-2.5"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                  style={{ backgroundColor: `${mode.color}20`, color: mode.color }}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-ink-primary">{mode.label}</p>
                  <p className="text-[11px] text-ink-muted tabular-nums">
                    {mode.count} {mode.count === 1 ? 'txn' : 'txns'} ·{' '}
                    {total > 0 ? `${Math.round(mode.percentage)}%` : '0%'}
                  </p>
                </div>
              </div>

              <span className="text-sm font-bold text-ink-primary tabular-nums">
                {formatCurrency(mode.amount, currency)}
              </span>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
