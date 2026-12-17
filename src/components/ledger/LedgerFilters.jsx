import React from 'react';
import { Search, X, Filter } from 'lucide-react';
import { ALL_CATEGORIES, CATEGORIES, INCOME_CATEGORIES, PAYMENT_MODES } from '../../utils/constants';

const DATE_PRESETS = [
  { id: 'all', label: 'All time' },
  { id: 'today', label: 'Today' },
  { id: '7d', label: 'Last 7 days' },
  { id: 'month', label: 'This month' },
  { id: 'custom', label: 'Custom' },
];

export function LedgerFilters({
  searchQuery,
  onSearchChange,
  txTypeFilter,
  onTxTypeFilterChange,
  selectedCategories,
  onToggleCategory,
  paymentMode,
  onPaymentModeChange,
  datePreset,
  onDatePresetChange,
  customStart,
  customEnd,
  onCustomStartChange,
  onCustomEndChange,
  onResetFilters,
  hasActiveFilters,
  searchInputRef,
}) {
  const categoryOptions =
    txTypeFilter === 'income'
      ? INCOME_CATEGORIES
      : txTypeFilter === 'expense'
      ? CATEGORIES
      : ALL_CATEGORIES;

  return (
    <div className="space-y-3 border-b border-border-subtle pb-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Search bar + Type filter */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search notes, categories, or amounts... (/)"
              aria-label="Search transactions"
              className="w-full rounded-control border border-border-subtle bg-surface-subtle pl-9 pr-8 py-2 text-xs sm:text-sm text-ink-primary placeholder:text-ink-muted focus:border-accent-primary focus:outline-none transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-ink-muted hover:text-ink-primary"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* All / Expense / Income */}
          <div className="inline-flex w-fit rounded-control border border-border-subtle bg-surface-subtle p-0.5">
            {[
              { id: 'all', label: 'All' },
              { id: 'expense', label: 'Expenses' },
              { id: 'income', label: 'Income' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onTxTypeFilterChange(opt.id)}
                className={`rounded-[8px] px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  txTypeFilter === opt.id
                    ? opt.id === 'income'
                      ? 'bg-surface text-accent-primary shadow-sm'
                      : 'bg-surface text-ink-primary shadow-sm'
                    : 'text-ink-secondary hover:text-ink-primary'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Date presets + Payment mode */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex max-w-full flex-wrap items-center rounded-control border border-border-subtle bg-surface-subtle p-0.5">
            {DATE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => onDatePresetChange(preset.id)}
                className={`rounded-[8px] px-2.5 py-1 text-xs font-medium transition-colors ${
                  datePreset === preset.id
                    ? 'bg-surface text-ink-primary shadow-sm'
                    : 'text-ink-secondary hover:text-ink-primary'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="flex max-w-full flex-wrap items-center rounded-control border border-border-subtle bg-surface-subtle p-0.5">
            <button
              type="button"
              onClick={() => onPaymentModeChange('all')}
              className={`rounded-[8px] px-2.5 py-1 text-xs font-medium transition-colors ${
                paymentMode === 'all'
                  ? 'bg-surface text-ink-primary shadow-sm'
                  : 'text-ink-secondary hover:text-ink-primary'
              }`}
            >
              All modes
            </button>
            {PAYMENT_MODES.map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => onPaymentModeChange(mode.id)}
                className={`rounded-[8px] px-2.5 py-1 text-xs font-medium transition-colors ${
                  paymentMode === mode.id
                    ? 'bg-surface text-accent-primary shadow-sm'
                    : 'text-ink-secondary hover:text-ink-primary'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Custom Date Range inputs */}
      {datePreset === 'custom' && (
        <div className="flex flex-wrap items-center gap-2 rounded-control border border-border-subtle bg-surface-subtle/60 px-3 py-2 text-xs">
          <span className="font-medium text-ink-secondary">Range:</span>
          <input
            type="date"
            value={customStart}
            onChange={(e) => onCustomStartChange(e.target.value)}
            aria-label="Start date"
            className="rounded-lg border border-border-subtle bg-surface px-2.5 py-1 text-xs text-ink-primary tabular-nums focus:border-accent-primary focus:outline-none"
          />
          <span className="text-ink-muted">to</span>
          <input
            type="date"
            value={customEnd}
            onChange={(e) => onCustomEndChange(e.target.value)}
            aria-label="End date"
            className="rounded-lg border border-border-subtle bg-surface px-2.5 py-1 text-xs text-ink-primary tabular-nums focus:border-accent-primary focus:outline-none"
          />
        </div>
      )}

      {/* Multi-select category pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-medium text-ink-muted">
          <Filter className="h-3 w-3" />
          Categories:
        </span>
        {categoryOptions.map((cat) => {
          const Icon = cat.icon;
          const active = selectedCategories.includes(cat.id);
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onToggleCategory(cat.id)}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                active
                  ? 'border-transparent'
                  : 'border-border-subtle bg-surface-subtle/50 text-ink-secondary hover:border-border-strong hover:text-ink-primary'
              }`}
              style={
                active
                  ? {
                      backgroundColor: cat.tint,
                      color: cat.color,
                      borderColor: cat.color,
                    }
                  : undefined
              }
            >
              <Icon className="h-3 w-3" />
              {cat.label}
            </button>
          );
        })}

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="ml-auto inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium text-accent-secondary hover:bg-accent-secondary-tint transition-colors"
          >
            <X className="h-3 w-3" />
            Reset filters
          </button>
        )}
      </div>
    </div>
  );
}
