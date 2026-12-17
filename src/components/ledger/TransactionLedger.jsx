import React, { useMemo, useRef, useState } from 'react';
import { Download, ReceiptText, SearchX, ArrowRight } from 'lucide-react';
import { Card, CardHeader } from '../ui/Card';
import { EmptyState } from '../ui/EmptyState';
import { LedgerFilters } from './LedgerFilters';
import { TransactionRow } from './TransactionRow';
import { ALL_CATEGORY_MAP, PAYMENT_MODE_MAP } from '../../utils/constants';
import { addDays, formatCurrency, toLocalDateKey } from '../../utils/formatters';
import { exportTransactionsToCsv } from '../../utils/csvExport';
import { useKeyboardShortcut } from '../../hooks/useKeyboardShortcut';

export function TransactionLedger({
  transactions,
  currency,
  onUpdate,
  onDelete,
  onOpenQuickAdd,
  onToggleSampleData,
  compact = false,
  onViewAll,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [txTypeFilter, setTxTypeFilter] = useState('all'); // 'all' | 'expense' | 'income'
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [paymentMode, setPaymentMode] = useState('all');
  const [datePreset, setDatePreset] = useState('all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const searchInputRef = useRef(null);

  useKeyboardShortcut(
    '/',
    () => {
      searchInputRef.current?.focus();
    },
    { enabled: !compact }
  );

  function toggleCategory(catId) {
    setSelectedCategories((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
  }

  function handleTypeFilterChange(nextType) {
    setTxTypeFilter(nextType);
    setSelectedCategories([]);
  }

  function resetFilters() {
    setSearchQuery('');
    setTxTypeFilter('all');
    setSelectedCategories([]);
    setPaymentMode('all');
    setDatePreset('all');
    setCustomStart('');
    setCustomEnd('');
  }

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    txTypeFilter !== 'all' ||
    selectedCategories.length > 0 ||
    paymentMode !== 'all' ||
    datePreset !== 'all';

  const filteredTransactions = useMemo(() => {
    const todayKey = toLocalDateKey();
    const sevenDaysAgo = addDays(todayKey, -6);
    const monthPrefix = todayKey.slice(0, 7);
    const query = searchQuery.trim().toLowerCase();

    return transactions.filter((tx) => {
      const txType = tx.type === 'income' ? 'income' : 'expense';
      if (txTypeFilter !== 'all' && txType !== txTypeFilter) {
        return false;
      }

      if (selectedCategories.length > 0 && !selectedCategories.includes(tx.category)) {
        return false;
      }

      if (paymentMode !== 'all' && tx.paymentMode !== paymentMode) {
        return false;
      }

      if (datePreset === 'today' && tx.date !== todayKey) return false;
      if (datePreset === '7d' && (tx.date < sevenDaysAgo || tx.date > todayKey)) return false;
      if (datePreset === 'month' && !tx.date.startsWith(monthPrefix)) return false;
      if (datePreset === 'custom') {
        if (customStart && tx.date < customStart) return false;
        if (customEnd && tx.date > customEnd) return false;
      }

      if (query) {
        const catLabel = (ALL_CATEGORY_MAP[tx.category]?.label || '').toLowerCase();
        const modeLabel = (PAYMENT_MODE_MAP[tx.paymentMode]?.label || '').toLowerCase();
        const note = (tx.note || '').toLowerCase();
        const amountStr = String(tx.amount);
        if (
          !note.includes(query) &&
          !catLabel.includes(query) &&
          !modeLabel.includes(query) &&
          !amountStr.includes(query) &&
          !txType.includes(query)
        ) {
          return false;
        }
      }

      return true;
    });
  }, [
    transactions,
    searchQuery,
    txTypeFilter,
    selectedCategories,
    paymentMode,
    datePreset,
    customStart,
    customEnd,
  ]);

  const displayedTransactions = compact
    ? filteredTransactions.slice(0, 7)
    : filteredTransactions;

  const { filteredIncome, filteredExpense } = useMemo(
    () =>
      filteredTransactions.reduce(
        (acc, tx) => {
          const amt = Number(tx.amount || 0);
          if (tx.type === 'income') acc.filteredIncome += amt;
          else acc.filteredExpense += amt;
          return acc;
        },
        { filteredIncome: 0, filteredExpense: 0 }
      ),
    [filteredTransactions]
  );

  const netFiltered = filteredIncome - filteredExpense;

  return (
    <Card className="flex flex-col">
      <CardHeader
        title={compact ? 'Recent Activity' : 'Income & Expense Ledger'}
        subtitle={
          transactions.length === 0
            ? 'No transactions recorded yet'
            : `${filteredTransactions.length} ${
                filteredTransactions.length === 1 ? 'entry' : 'entries'
              } · In +${formatCurrency(filteredIncome, currency)} · Out -${formatCurrency(
                filteredExpense,
                currency
              )} · Net ${netFiltered >= 0 ? '+' : '-'}${formatCurrency(
                Math.abs(netFiltered),
                currency
              )}`
        }
        action={
          <div className="flex items-center gap-2">
            {transactions.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  exportTransactionsToCsv(filteredTransactions, currency, 'ledgr-transactions')
                }
                disabled={filteredTransactions.length === 0}
                className="inline-flex items-center gap-1.5 rounded-control border border-border-subtle bg-surface-subtle px-3 py-1.5 text-xs font-medium text-ink-primary transition-colors hover:border-border-strong disabled:opacity-40"
              >
                <Download className="h-3.5 w-3.5 text-accent-primary" />
                <span>Export CSV</span>
              </button>
            )}
            {compact && onViewAll && transactions.length > 0 && (
              <button
                type="button"
                onClick={onViewAll}
                className="inline-flex items-center gap-1 rounded-control px-2.5 py-1.5 text-xs font-medium text-accent-secondary transition-colors hover:bg-accent-secondary-tint"
              >
                View all
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        }
        className="mb-4"
      />

      {!compact && transactions.length > 0 && (
        <LedgerFilters
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          txTypeFilter={txTypeFilter}
          onTxTypeFilterChange={handleTypeFilterChange}
          selectedCategories={selectedCategories}
          onToggleCategory={toggleCategory}
          paymentMode={paymentMode}
          onPaymentModeChange={setPaymentMode}
          datePreset={datePreset}
          onDatePresetChange={setDatePreset}
          customStart={customStart}
          customEnd={customEnd}
          onCustomStartChange={setCustomStart}
          onCustomEndChange={setCustomEnd}
          onResetFilters={resetFilters}
          hasActiveFilters={hasActiveFilters}
          searchInputRef={searchInputRef}
        />
      )}

      {transactions.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title="Your ledger is clean"
          description="Log your first income or expense in under 3 seconds, or load sample data to preview cashflow charts and budgets."
          primaryActionLabel="Log First Entry"
          onPrimaryAction={onOpenQuickAdd}
          secondaryActionLabel="Load Sample Data"
          onSecondaryAction={onToggleSampleData}
          compact={compact}
        />
      ) : filteredTransactions.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No matching transactions"
          description="Try broadening your search query or resetting active type, category, payment mode, or date filters."
          primaryActionLabel="Reset Filters"
          onPrimaryAction={resetFilters}
          compact
        />
      ) : (
        <div className="mt-2 divide-y divide-border-subtle/60">
          {displayedTransactions.map((tx) => (
            <TransactionRow
              key={tx.id}
              transaction={tx}
              currency={currency}
              onUpdate={onUpdate}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </Card>
  );
}
