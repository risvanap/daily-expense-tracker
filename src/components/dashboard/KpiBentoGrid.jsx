import React, { useState } from 'react';
import {
  TrendingUp,
  TrendingDown,
  ShieldCheck,
  AlertTriangle,
  CalendarDays,
  Sparkles,
  ArrowDownLeft,
  ArrowUpRight,
  Scale,
  Pencil,
  Check,
  X,
} from 'lucide-react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { CURRENCIES } from '../../utils/constants';
import { formatCurrency } from '../../utils/formatters';

function DeltaBadge({ pct, label = 'vs last mo' }) {
  if (pct === null || pct === undefined || !Number.isFinite(pct)) {
    return <Badge variant="neutral">Baseline</Badge>;
  }
  const rounded = Math.round(Math.abs(pct) * 10) / 10;
  const isUp = pct > 0.5;
  const isDown = pct < -0.5;

  if (!isUp && !isDown) {
    return <Badge variant="neutral">0% {label}</Badge>;
  }

  return (
    <Badge variant={isUp ? 'danger' : 'success'}>
      {isUp ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
      {isUp ? '+' : '-'}
      {rounded}% {label}
    </Badge>
  );
}

export function KpiBentoGrid({ kpis, currency, onEditBudgets, onUpdateMonthlyLimit }) {
  const {
    todaySpend,
    todayCount,
    todayIncome,
    monthSpend,
    monthCount,
    monthIncome,
    monthIncomeCount,
    monthDeltaPct,
    netMonthBalance,
    allTimeBalance,
    monthlyLimit,
    remainingBudget,
    daysRemaining,
    dailySafeToSpend,
    isOverBudget,
    topCategory,
  } = kpis;

  const [editingSafe, setEditingSafe] = useState(false);
  const [editMode, setEditMode] = useState('daily'); // 'daily' | 'monthly'
  const [draftValue, setDraftValue] = useState('');

  const currencySymbol = (CURRENCIES[currency] || CURRENCIES.INR).symbol;

  function openSafeEditor(mode = 'daily') {
    setEditMode(mode);
    if (mode === 'daily') {
      const initialDaily = monthlyLimit > 0 ? Math.round(dailySafeToSpend * 100) / 100 : 0;
      setDraftValue(initialDaily > 0 ? String(initialDaily) : '');
    } else {
      setDraftValue(monthlyLimit > 0 ? String(monthlyLimit) : '');
    }
    setEditingSafe(true);
  }

  function handleModeSwitch(nextMode) {
    setEditMode(nextMode);
    if (nextMode === 'daily') {
      const currentNum = parseFloat(draftValue);
      if (Number.isFinite(currentNum) && currentNum >= 0) {
        const calcDaily = Math.max(0, (currentNum - monthSpend) / daysRemaining);
        setDraftValue(String(Math.round(calcDaily * 100) / 100));
      } else {
        setDraftValue(String(Math.round(dailySafeToSpend * 100) / 100));
      }
    } else {
      const currentDaily = parseFloat(draftValue);
      if (Number.isFinite(currentDaily) && currentDaily >= 0) {
        const calcMonthly = Math.round((monthSpend + currentDaily * daysRemaining) * 100) / 100;
        setDraftValue(String(calcMonthly));
      } else {
        setDraftValue(String(monthlyLimit));
      }
    }
  }

  function handleSaveSafeEdit(e) {
    e.preventDefault();
    const parsed = parseFloat(draftValue);
    if (!Number.isFinite(parsed) || parsed < 0) return;

    const nextMonthlyTotal =
      editMode === 'daily'
        ? Math.round((monthSpend + parsed * daysRemaining) * 100) / 100
        : Math.round(parsed * 100) / 100;

    onUpdateMonthlyLimit?.(nextMonthlyTotal);
    setEditingSafe(false);
  }

  const previewNum = parseFloat(draftValue);
  const previewComputed =
    Number.isFinite(previewNum) && previewNum >= 0
      ? editMode === 'daily'
        ? monthSpend + previewNum * daysRemaining
        : Math.max(0, (previewNum - monthSpend) / daysRemaining)
      : null;

  const isPositiveNet = netMonthBalance >= 0;

  return (
    <div className="space-y-4">
      {/* Cashflow Strip (Income / Expense / Net Balance) */}
      <section
        aria-label="Monthly income and expense cashflow"
        className="grid grid-cols-1 gap-3 sm:grid-cols-3"
      >
        <Card padding="p-4" className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-xs font-medium text-ink-secondary">
              Monthly Income (വരവ്)
            </span>
            <div className="mt-1 text-xl font-bold tracking-[-0.02em] text-accent-primary tabular-nums">
              +{formatCurrency(monthIncome, currency)}
            </div>
            <p className="mt-0.5 text-[11px] text-ink-muted tabular-nums">
              {monthIncomeCount} {monthIncomeCount === 1 ? 'credit' : 'credits'} this month
              {todayIncome > 0 ? ` · +${formatCurrency(todayIncome, currency)} today` : ''}
            </p>
          </div>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-primary-tint text-accent-primary">
            <ArrowDownLeft className="h-4 w-4" />
          </span>
        </Card>

        <Card padding="p-4" className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-xs font-medium text-ink-secondary">
              Monthly Expense (ചിലവ്)
            </span>
            <div className="mt-1 text-xl font-bold tracking-[-0.02em] text-ink-primary tabular-nums">
              -{formatCurrency(monthSpend, currency)}
            </div>
            <p className="mt-0.5 text-[11px] text-ink-muted tabular-nums">
              {monthCount} {monthCount === 1 ? 'expense' : 'expenses'} this month
            </p>
          </div>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-status-danger-tint text-status-danger">
            <ArrowUpRight className="h-4 w-4" />
          </span>
        </Card>

        <Card padding="p-4" className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-xs font-medium text-ink-secondary">
              Net Cashflow (ബാക്കി)
            </span>
            <div
              className={`mt-1 text-xl font-bold tracking-[-0.02em] tabular-nums ${
                isPositiveNet ? 'text-accent-primary' : 'text-status-danger'
              }`}
            >
              {isPositiveNet ? '+' : '-'}
              {formatCurrency(Math.abs(netMonthBalance), currency)}
            </div>
            <p className="mt-0.5 text-[11px] text-ink-muted tabular-nums">
              All-time net: {allTimeBalance >= 0 ? '+' : '-'}
              {formatCurrency(Math.abs(allTimeBalance), currency)}
            </p>
          </div>
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
              isPositiveNet
                ? 'bg-accent-secondary-tint text-accent-secondary'
                : 'bg-status-danger-tint text-status-danger'
            }`}
          >
            <Scale className="h-4 w-4" />
          </span>
        </Card>
      </section>

      {/* 4-Card Expense & Pacing KPI Bento Row */}
      <section
        aria-label="Key spending metrics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {/* 1. Today's Spend */}
        <Card className="flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-ink-secondary">Today&apos;s Spend</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent-secondary-tint text-accent-secondary">
              <CalendarDays className="h-3.5 w-3.5" />
            </span>
          </div>
          <div className="mt-3">
            <div className="text-[28px] font-bold tracking-[-0.025em] text-ink-primary tabular-nums leading-tight">
              {formatCurrency(todaySpend, currency)}
            </div>
            <p className="mt-1.5 text-xs text-ink-secondary tabular-nums">
              {todayCount === 0
                ? 'No expenses logged today'
                : `${todayCount} ${todayCount === 1 ? 'expense' : 'expenses'} today`}
            </p>
          </div>
        </Card>

        {/* 2. This Month's Spend */}
        <Card className="flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-ink-secondary">This Month&apos;s Spend</span>
            <DeltaBadge pct={monthDeltaPct} label="pace" />
          </div>
          <div className="mt-3">
            <div className="text-[28px] font-bold tracking-[-0.025em] text-ink-primary tabular-nums leading-tight">
              {formatCurrency(monthSpend, currency)}
            </div>
            <p className="mt-1.5 text-xs text-ink-secondary tabular-nums">
              {monthCount} {monthCount === 1 ? 'entry' : 'entries'} across current month
            </p>
          </div>
        </Card>

        {/* 3. Daily Safe-to-Spend Allowance (Inline Editable) */}
        <Card className="flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-ink-secondary">Daily Safe-to-Spend</span>
            <div className="flex items-center gap-1.5">
              {monthlyLimit <= 0 ? (
                <button
                  type="button"
                  onClick={() => openSafeEditor('monthly')}
                  className="text-[11px] font-semibold text-accent-primary hover:underline"
                >
                  Set budget
                </button>
              ) : isOverBudget ? (
                <Badge variant="danger">
                  <AlertTriangle className="h-3 w-3" />
                  Over budget
                </Badge>
              ) : (
                <Badge variant="success">
                  <ShieldCheck className="h-3 w-3" />
                  {daysRemaining}d left
                </Badge>
              )}

              {!editingSafe && (
                <button
                  type="button"
                  onClick={() => openSafeEditor('daily')}
                  title="Edit Daily Safe-to-Spend / Monthly Budget"
                  aria-label="Edit Daily Safe-to-Spend"
                  className="rounded-md p-1 text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink-primary"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {editingSafe ? (
            <form
              onSubmit={handleSaveSafeEdit}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.preventDefault();
                  setEditingSafe(false);
                }
              }}
              className="mt-2.5 space-y-2"
            >
              <div className="grid grid-cols-2 gap-1 rounded-lg border border-border-subtle bg-surface-subtle p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => handleModeSwitch('daily')}
                  className={`rounded-md py-1 font-medium transition-colors ${
                    editMode === 'daily'
                      ? 'bg-surface text-accent-primary shadow-sm'
                      : 'text-ink-secondary hover:text-ink-primary'
                  }`}
                >
                  Daily Limit
                </button>
                <button
                  type="button"
                  onClick={() => handleModeSwitch('monthly')}
                  className={`rounded-md py-1 font-medium transition-colors ${
                    editMode === 'monthly'
                      ? 'bg-surface text-accent-primary shadow-sm'
                      : 'text-ink-secondary hover:text-ink-primary'
                  }`}
                >
                  Monthly Cap
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <div className="flex flex-1 items-center rounded-lg border border-accent-primary/50 bg-surface-subtle px-2.5 py-1.5">
                  <span className="mr-1 text-xs font-semibold text-ink-muted">
                    {currencySymbol}
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    autoFocus
                    value={draftValue}
                    onChange={(e) => setDraftValue(e.target.value)}
                    placeholder={editMode === 'daily' ? 'Daily amount' : 'Monthly budget'}
                    className="w-full bg-transparent text-sm font-bold text-ink-primary tabular-nums focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  aria-label="Save budget limit"
                  className="rounded-lg bg-accent-primary p-1.5 text-white hover:bg-accent-primary-hover"
                >
                  <Check className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setEditingSafe(false)}
                  aria-label="Cancel budget edit"
                  className="rounded-lg border border-border-subtle bg-surface-subtle p-1.5 text-ink-secondary hover:text-ink-primary"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 text-[11px] text-ink-secondary tabular-nums">
                <span className="truncate">
                  {previewComputed !== null
                    ? editMode === 'daily'
                      ? `Monthly cap: ${formatCurrency(previewComputed, currency)}`
                      : `Daily safe: ${formatCurrency(previewComputed, currency)}/d`
                    : 'Enter amount'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setEditingSafe(false);
                    onEditBudgets();
                  }}
                  className="shrink-0 font-medium text-accent-secondary hover:underline"
                >
                  All limits
                </button>
              </div>
            </form>
          ) : (
            <div className="mt-3">
              <button
                type="button"
                onClick={() => openSafeEditor('daily')}
                title="Click to edit Daily Safe-to-Spend or Monthly Cap"
                className="group text-left focus:outline-none"
              >
                <div
                  className={`text-[28px] font-bold tracking-[-0.025em] tabular-nums leading-tight transition-opacity group-hover:opacity-85 ${
                    isOverBudget ? 'text-status-danger' : 'text-accent-primary'
                  }`}
                >
                  {monthlyLimit > 0 ? formatCurrency(dailySafeToSpend, currency) : '—'}
                </div>
                <p className="mt-1.5 text-xs text-ink-secondary tabular-nums">
                  {monthlyLimit <= 0
                    ? 'Click to set monthly cap & daily pacing'
                    : isOverBudget
                    ? `Exceeded cap by ${formatCurrency(Math.abs(remainingBudget), currency)}`
                    : `${formatCurrency(remainingBudget, currency)} remaining this month`}
                </p>
              </button>
            </div>
          )}
        </Card>

        {/* 4. Top Spending Category */}
        <Card className="flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-ink-secondary">Top Category</span>
            {topCategory ? (
              <DeltaBadge pct={topCategory.changePct} label="vs last mo" />
            ) : (
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-surface-subtle text-ink-muted">
                <Sparkles className="h-3.5 w-3.5" />
              </span>
            )}
          </div>
          <div className="mt-3">
            {topCategory ? (
              <>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[24px] font-bold tracking-[-0.025em] text-ink-primary truncate">
                    {topCategory.label}
                  </span>
                  <span
                    className="text-sm font-semibold tabular-nums"
                    style={{ color: topCategory.color }}
                  >
                    {Math.round(topCategory.sharePct)}%
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-ink-secondary tabular-nums">
                  {formatCurrency(topCategory.amount, currency)} spent this month
                </p>
              </>
            ) : (
              <>
                <div className="text-[24px] font-bold tracking-[-0.025em] text-ink-muted">
                  No data yet
                </div>
                <p className="mt-1.5 text-xs text-ink-secondary">
                  Log expenses to reveal your top category
                </p>
              </>
            )}
          </div>
        </Card>
      </section>
    </div>
  );
}
