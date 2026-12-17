import React, { useMemo, useState } from 'react';
import {
  FileText,
  FileSpreadsheet,
  FileDown,
  ChevronLeft,
  ChevronRight,
  CalendarRange,
  ArrowDownLeft,
  ArrowUpRight,
  Scale,
  Percent,
  Loader2,
} from 'lucide-react';
import { Card, CardHeader } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { EmptyState } from '../ui/EmptyState';
import { buildReportData } from '../../utils/reportData';
import { exportReportToPdf, exportReportToWord } from '../../utils/reportExport';
import { exportTransactionsToCsv } from '../../utils/csvExport';
import { formatCurrency, formatDisplayDate } from '../../utils/formatters';

const PERIOD_TABS = [
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'yearly', label: 'Yearly' },
];

export function ReportsView({
  transactions,
  receivables,
  currency,
  onOpenQuickAdd,
  onToggleSampleData,
}) {
  const [periodType, setPeriodType] = useState('monthly');
  const [offset, setOffset] = useState(0);
  const [exportingWord, setExportingWord] = useState(false);

  const report = useMemo(
    () => buildReportData(transactions, receivables, periodType, offset),
    [transactions, receivables, periodType, offset]
  );

  function handlePeriodChange(nextType) {
    setPeriodType(nextType);
    setOffset(0);
  }

  async function handleDownloadWord() {
    setExportingWord(true);
    try {
      await exportReportToWord(report, currency);
    } finally {
      setExportingWord(false);
    }
  }

  const isPositiveNet = report.netBalance >= 0;

  return (
    <div className="space-y-5">
      {/* Control Header Card */}
      <Card>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Weekly / Monthly / Yearly Switcher */}
              <div className="inline-flex rounded-control border border-border-subtle bg-surface-subtle p-0.5">
                {PERIOD_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handlePeriodChange(tab.id)}
                    className={`rounded-[8px] px-3 py-1.5 text-xs font-semibold transition-colors ${
                      periodType === tab.id
                        ? 'bg-surface text-accent-primary shadow-sm'
                        : 'text-ink-secondary hover:text-ink-primary'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Period Stepper */}
              <div className="inline-flex items-center gap-1 rounded-control border border-border-subtle bg-surface-subtle p-0.5">
                <button
                  type="button"
                  onClick={() => setOffset((o) => o - 1)}
                  aria-label="Previous period"
                  className="rounded-lg p-1.5 text-ink-secondary hover:bg-surface hover:text-ink-primary"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span className="px-2.5 text-xs font-semibold text-ink-primary tabular-nums">
                  {report.periodLabel}
                </span>
                <button
                  type="button"
                  onClick={() => setOffset((o) => Math.min(0, o + 1))}
                  disabled={offset >= 0}
                  aria-label="Next period"
                  className="rounded-lg p-1.5 text-ink-secondary hover:bg-surface hover:text-ink-primary disabled:opacity-35"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <p className="flex items-center gap-1.5 text-xs text-ink-secondary tabular-nums">
              <CalendarRange className="h-3.5 w-3.5 text-ink-muted" />
              Window: {report.startDate} to {report.endDate} · {report.transactions.length}{' '}
              {report.transactions.length === 1 ? 'transaction' : 'transactions'}
            </p>
          </div>

          {/* Export Buttons: PDF, Word (.docx), CSV */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => exportReportToPdf(report, currency)}
              className="inline-flex items-center gap-2 rounded-control bg-accent-primary px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-accent-primary-hover"
            >
              <FileDown className="h-4 w-4" />
              Download PDF
            </button>

            <button
              type="button"
              onClick={handleDownloadWord}
              disabled={exportingWord}
              className="inline-flex items-center gap-2 rounded-control bg-accent-secondary px-4 py-2 text-xs font-semibold text-white shadow-sm transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {exportingWord ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileText className="h-4 w-4" />
              )}
              {exportingWord ? 'Generating...' : 'Download Word (.docx)'}
            </button>

            <button
              type="button"
              onClick={() =>
                exportTransactionsToCsv(report.transactions, currency, report.filenameSlug)
              }
              disabled={report.transactions.length === 0}
              className="inline-flex items-center gap-1.5 rounded-control border border-border-subtle bg-surface-subtle px-3 py-2 text-xs font-medium text-ink-primary hover:border-border-strong disabled:opacity-40"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-ink-secondary" />
              CSV
            </button>
          </div>
        </div>
      </Card>

      {/* Summary KPI Bento Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-secondary">Period Income (വരവ്)</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent-primary-tint text-accent-primary">
              <ArrowDownLeft className="h-3.5 w-3.5" />
            </span>
          </div>
          <div className="mt-3 text-2xl font-bold text-accent-primary tabular-nums">
            +{formatCurrency(report.totalIncome, currency)}
          </div>
          <p className="mt-1 text-xs text-ink-muted tabular-nums">
            {report.incomeCount} {report.incomeCount === 1 ? 'credit' : 'credits'}
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-secondary">Period Expense (ചിലവ്)</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-status-danger-tint text-status-danger">
              <ArrowUpRight className="h-3.5 w-3.5" />
            </span>
          </div>
          <div className="mt-3 text-2xl font-bold text-ink-primary tabular-nums">
            -{formatCurrency(report.totalExpense, currency)}
          </div>
          <p className="mt-1 text-xs text-ink-muted tabular-nums">
            {report.expenseCount} {report.expenseCount === 1 ? 'expense' : 'expenses'}
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-secondary">Net Cashflow (ബാക്കി)</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent-secondary-tint text-accent-secondary">
              <Scale className="h-3.5 w-3.5" />
            </span>
          </div>
          <div
            className={`mt-3 text-2xl font-bold tabular-nums ${
              isPositiveNet ? 'text-accent-primary' : 'text-status-danger'
            }`}
          >
            {isPositiveNet ? '+' : '-'}
            {formatCurrency(Math.abs(report.netBalance), currency)}
          </div>
          <p className="mt-1 text-xs text-ink-muted">Income minus expenses</p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-secondary">Savings Rate</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-surface-subtle text-ink-secondary">
              <Percent className="h-3.5 w-3.5" />
            </span>
          </div>
          <div className="mt-3 text-2xl font-bold text-ink-primary tabular-nums">
            {report.totalIncome > 0 ? `${report.savingsRate}%` : '—'}
          </div>
          <p className="mt-1 text-xs text-ink-muted tabular-nums">
            Pending dues: {formatCurrency(report.pendingDuesTotal, currency)}
          </p>
        </Card>
      </section>

      {/* Report Breakdown Preview */}
      {report.transactions.length === 0 ? (
        <Card>
          <EmptyState
            icon={FileText}
            title={`No data for ${report.periodLabel}`}
            description="Switch to another week/month/year, log a new transaction, or load sample data to preview and export reports."
            primaryActionLabel="Log Entry"
            onPrimaryAction={onOpenQuickAdd}
            secondaryActionLabel="Load Sample Data"
            onSecondaryAction={onToggleSampleData}
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Category Breakdown Table */}
          <Card className="lg:col-span-5">
            <CardHeader
              title="Category Summary"
              subtitle="Included in PDF & Word exports"
              className="mb-4"
            />
            {report.categorySummary.length === 0 ? (
              <p className="text-xs text-ink-muted py-4">No expenses in this period.</p>
            ) : (
              <div className="space-y-3">
                {report.categorySummary.map((cat) => (
                  <div key={cat.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: cat.color }}
                        />
                        <span className="font-medium text-ink-primary">{cat.label}</span>
                        <span className="text-ink-muted tabular-nums">({cat.count})</span>
                      </div>
                      <div className="flex items-center gap-2 tabular-nums">
                        <span className="text-ink-muted">{cat.percentage.toFixed(1)}%</span>
                        <span className="font-semibold text-ink-primary">
                          {formatCurrency(cat.amount, currency)}
                        </span>
                      </div>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.min(100, cat.percentage)}%`,
                          backgroundColor: cat.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Statement Transactions Preview */}
          <Card className="lg:col-span-7">
            <CardHeader
              title="Statement Preview"
              subtitle={`Showing ${report.transactions.length} itemized entries`}
              action={<Badge variant="neutral">{report.periodType}</Badge>}
              className="mb-4"
            />
            <div className="max-h-[340px] overflow-y-auto divide-y divide-border-subtle/60 pr-1">
              {report.transactions.map((tx) => {
                const isIncome = tx.type === 'income';
                return (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between gap-3 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-ink-primary truncate">
                          {tx.note || tx.categoryLabel}
                        </span>
                        <Badge variant={isIncome ? 'success' : 'neutral'}>
                          {tx.categoryLabel}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-[11px] text-ink-muted tabular-nums">
                        {formatDisplayDate(tx.date)} · {tx.modeLabel}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 font-semibold tabular-nums ${
                        isIncome ? 'text-accent-primary' : 'text-ink-primary'
                      }`}
                    >
                      {isIncome ? '+' : '-'}
                      {formatCurrency(tx.amount, currency)}
                    </span>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
