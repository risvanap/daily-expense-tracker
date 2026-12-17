import React, { useMemo } from 'react';
import { SlidersHorizontal, AlertTriangle, AlertCircle } from 'lucide-react';
import { Card, CardHeader } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { buildBudgetStatuses } from '../../utils/analytics';
import { formatCurrency } from '../../utils/formatters';

function getBarColor(status) {
  if (status === 'exceeded') return 'bg-status-danger';
  if (status === 'warning') return 'bg-status-warning';
  return 'bg-accent-primary';
}

export function BudgetProgressCard({
  transactions,
  budgets,
  currency,
  onEditBudgets,
  expanded = false,
}) {
  const { overall, categoryRows } = useMemo(
    () => buildBudgetStatuses(transactions, budgets),
    [transactions, budgets]
  );

  const visibleRows = expanded
    ? categoryRows
    : categoryRows
        .filter((r) => r.limit > 0 || r.spent > 0)
        .sort((a, b) => b.pct - a.pct)
        .slice(0, 5);

  return (
    <Card className="flex flex-col">
      <CardHeader
        title="Monthly Budgets"
        subtitle="80% warning & 100% overspend alerts"
        action={
          <button
            type="button"
            onClick={onEditBudgets}
            className="inline-flex items-center gap-1.5 rounded-control border border-border-subtle bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink-primary transition-colors hover:border-border-strong"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-accent-secondary" />
            <span>Edit Limits</span>
          </button>
        }
        className="mb-4"
      />

      {/* Overall Monthly Cap */}
      <div className="rounded-xl border border-border-subtle bg-surface-subtle/50 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-ink-primary">Overall Monthly Cap</span>
            {overall.status === 'warning' && (
              <Badge variant="warning">
                <AlertTriangle className="h-3 w-3" />
                {Math.round(overall.pct)}% used
              </Badge>
            )}
            {overall.status === 'exceeded' && (
              <Badge variant="danger">
                <AlertCircle className="h-3 w-3" />
                Exceeded ({Math.round(overall.pct)}%)
              </Badge>
            )}
          </div>
          <div className="text-xs font-semibold tabular-nums text-ink-primary">
            {formatCurrency(overall.spent, currency)}{' '}
            <span className="font-normal text-ink-muted">
              / {overall.limit > 0 ? formatCurrency(overall.limit, currency) : 'No cap'}
            </span>
          </div>
        </div>
        <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-surface">
          <div
            className={`h-full rounded-full transition-all duration-300 ${getBarColor(overall.status)}`}
            style={{ width: `${Math.min(100, overall.pct)}%` }}
          />
        </div>
      </div>

      {/* Category Progress Rows */}
      <div className={`mt-4 grid gap-3.5 ${expanded ? 'sm:grid-cols-2' : 'grid-cols-1'}`}>
        {visibleRows.map((row) => {
          const Icon = row.icon;
          return (
            <div key={row.id} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg"
                    style={{ backgroundColor: row.tint, color: row.color }}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="font-medium text-ink-primary truncate">{row.label}</span>
                  {row.status === 'warning' && (
                    <Badge variant="warning">80%+</Badge>
                  )}
                  {row.status === 'exceeded' && (
                    <Badge variant="danger">Exceeded</Badge>
                  )}
                </div>

                <div className="shrink-0 tabular-nums">
                  <span
                    className={`font-semibold ${
                      row.status === 'exceeded'
                        ? 'text-status-danger'
                        : row.status === 'warning'
                        ? 'text-status-warning'
                        : 'text-ink-primary'
                    }`}
                  >
                    {formatCurrency(row.spent, currency)}
                  </span>
                  <span className="text-ink-muted">
                    {' '}
                    / {row.limit > 0 ? formatCurrency(row.limit, currency) : '—'}
                  </span>
                </div>
              </div>

              <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${getBarColor(row.status)}`}
                  style={{ width: `${Math.min(100, row.pct)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
