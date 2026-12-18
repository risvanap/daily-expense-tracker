import React from 'react';
import { Plus, Sun, Moon, Settings, Wallet, FileBarChart2, Cloud, CloudOff, RefreshCw } from 'lucide-react';

const VIEW_META = {
  overview: {
    title: 'Overview',
    subtitle: 'Daily spending velocity, budgets, and breakdown',
  },
  ledger: {
    title: 'Transactions',
    subtitle: 'Search, filter, edit, and export your income & expense ledger',
  },
  dues: {
    title: 'Dues & Reminders',
    subtitle: 'Track money owed to you and send instant WhatsApp or SMS reminders',
  },
  reports: {
    title: 'Reports',
    subtitle: 'Generate Weekly, Monthly, and Yearly statements in PDF & Word (.docx)',
  },
  budgets: {
    title: 'Budgets & Limits',
    subtitle: 'Monthly spending caps and real-time category alerts',
  },
};

export function TopHeader({
  activeView,
  onSelectView,
  theme,
  onToggleTheme,
  onOpenQuickAdd,
  onOpenSettings,
  onOpenSyncModal,
  syncStatus = 'unlinked',
  currency,
}) {
  const meta = VIEW_META[activeView] || VIEW_META.overview;
  const nowLabel = new Date().toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-2 border-b border-border-subtle bg-canvas/85 px-3 backdrop-blur-md sm:px-6 lg:px-8">
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
        {/* Mobile brand mark */}
        <div className="flex md:hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-accent-primary-tint border border-accent-primary/25 text-accent-primary">
          <Wallet className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <h1 className="text-base sm:text-[22px] font-semibold tracking-[-0.02em] text-ink-primary truncate">
              {meta.title}
            </h1>
            <span className="hidden sm:inline-flex items-center rounded-full border border-border-subtle bg-surface px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary tabular-nums">
              {nowLabel} · {currency}
            </span>
          </div>
          <p className="hidden sm:block text-xs text-ink-secondary truncate">
            {meta.subtitle}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {/* Cloud Sync Pill */}
        <button
          type="button"
          onClick={onOpenSyncModal}
          title={
            syncStatus === 'synced'
              ? 'Synced to Neon Postgres — click to manage Sync PIN'
              : syncStatus === 'syncing'
              ? 'Syncing with Neon Postgres...'
              : syncStatus === 'error'
              ? 'Sync error — click to retry'
              : 'Set Sync PIN / Code for permanent cloud backup'
          }
          className={`inline-flex h-8 sm:h-9 items-center gap-1.5 rounded-control border px-2 sm:px-2.5 text-xs font-medium transition-colors ${
            syncStatus === 'synced'
              ? 'border-accent-primary/30 bg-accent-primary-tint text-accent-primary hover:bg-accent-primary/15'
              : syncStatus === 'syncing'
              ? 'border-accent-secondary/30 bg-accent-secondary-tint text-accent-secondary'
              : syncStatus === 'error'
              ? 'border-status-warning/40 bg-status-warning/10 text-status-warning'
              : 'border-border-subtle bg-surface text-ink-secondary hover:border-border-strong hover:text-ink-primary'
          }`}
        >
          {syncStatus === 'syncing' ? (
            <RefreshCw className="h-3.5 w-3.5 animate-spin" />
          ) : syncStatus === 'error' ? (
            <CloudOff className="h-3.5 w-3.5" />
          ) : (
            <Cloud className="h-3.5 w-3.5" />
          )}
          <span className="hidden sm:inline">
            {syncStatus === 'synced'
              ? 'Synced'
              : syncStatus === 'syncing'
              ? 'Syncing...'
              : syncStatus === 'error'
              ? 'Retry Sync'
              : 'Sync PIN'}
          </span>
        </button>

        {/* Quick Reports access on mobile */}
        <button
          type="button"
          onClick={() => onSelectView('reports')}
          aria-label="Open Reports"
          title="Reports (PDF & Word)"
          className={`inline-flex md:hidden h-8 w-8 items-center justify-center rounded-control border transition-colors ${
            activeView === 'reports'
              ? 'border-accent-primary/40 bg-accent-primary-tint text-accent-primary'
              : 'border-border-subtle bg-surface text-ink-secondary hover:text-ink-primary'
          }`}
        >
          <FileBarChart2 className="h-4 w-4" />
        </button>

        {/* Mobile compact theme + settings buttons */}
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label="Toggle color theme"
          className="inline-flex md:hidden h-8 w-8 items-center justify-center rounded-control border border-border-subtle bg-surface text-ink-secondary transition-colors hover:text-ink-primary"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4 text-status-warning" /> : <Moon className="h-4 w-4 text-accent-secondary" />}
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Open settings"
          className="inline-flex md:hidden h-8 w-8 items-center justify-center rounded-control border border-border-subtle bg-surface text-ink-secondary transition-colors hover:text-ink-primary"
        >
          <Settings className="h-4 w-4" />
        </button>

        {/* Primary CTA (hidden on <sm where centered mobile FAB sits in bottom nav) */}
        <button
          type="button"
          onClick={onOpenQuickAdd}
          className="hidden sm:inline-flex items-center gap-2 rounded-control bg-accent-primary px-3.5 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm transition-all hover:bg-accent-primary-hover active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-accent-primary/40"
        >
          <Plus className="h-4 w-4" />
          <span>Log Entry</span>
          <kbd className="hidden lg:inline-flex items-center rounded bg-black/20 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-white/90">
            N
          </kbd>
        </button>
      </div>
    </header>
  );
}
