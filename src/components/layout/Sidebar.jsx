import React from 'react';
import {
  LayoutGrid,
  ListOrdered,
  PieChart,
  HandCoins,
  FileBarChart2,
  Settings,
  Sun,
  Moon,
  Database,
  PanelLeftClose,
  PanelLeftOpen,
  Wallet,
} from 'lucide-react';

const VIEW_ICONS = {
  overview: LayoutGrid,
  ledger: ListOrdered,
  dues: HandCoins,
  reports: FileBarChart2,
  budgets: PieChart,
};

export function Sidebar({
  activeView,
  onSelectView,
  collapsed,
  onToggleCollapse,
  theme,
  onToggleTheme,
  sampleDataLoaded,
  onToggleSampleData,
  onOpenSettings,
}) {
  const navItems = [
    { id: 'overview', label: 'Overview' },
    { id: 'ledger', label: 'Transactions' },
    { id: 'dues', label: 'Dues & Reminders' },
    { id: 'reports', label: 'Reports (PDF/Word)' },
    { id: 'budgets', label: 'Budgets' },
  ];

  return (
    <aside
      className={`hidden md:flex flex-col shrink-0 border-r border-border-subtle bg-surface transition-[width] duration-200 ease-out ${
        collapsed ? 'w-[72px]' : 'w-[240px]'
      }`}
    >
      {/* Brand header */}
      <div className="flex h-16 items-center justify-between border-b border-border-subtle px-4">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-primary-tint border border-accent-primary/25 text-accent-primary">
            <Wallet className="h-4 w-4" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <span className="block text-[15px] font-bold tracking-[-0.02em] text-ink-primary">
                Ledgr
              </span>
              <span className="block text-[11px] text-ink-muted truncate">
                Daily Expense OS
              </span>
            </div>
          )}
        </div>
        {!collapsed && (
          <button
            type="button"
            onClick={onToggleCollapse}
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
            className="rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink-primary"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Expand trigger when collapsed */}
      {collapsed && (
        <div className="flex justify-center pt-3">
          <button
            type="button"
            onClick={onToggleCollapse}
            title="Expand sidebar"
            aria-label="Expand sidebar"
            className="rounded-lg p-2 text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink-primary"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Primary navigation */}
      <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Main navigation">
        {navItems.map((item) => {
          const Icon = VIEW_ICONS[item.id];
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              title={collapsed ? item.label : undefined}
              className={`group flex w-full items-center gap-3 rounded-control px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-accent-primary-tint text-accent-primary'
                  : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary'
              } ${collapsed ? 'justify-center px-0' : ''}`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  isActive ? 'text-accent-primary' : 'text-ink-muted group-hover:text-ink-primary'
                }`}
              />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {/* Bottom utilities */}
      <div className="space-y-1.5 border-t border-border-subtle p-3">
        <button
          type="button"
          onClick={onToggleSampleData}
          title={collapsed ? (sampleDataLoaded ? 'Clear sample data' : 'Load sample data') : undefined}
          className={`flex w-full items-center justify-between rounded-control px-3 py-2 text-xs font-medium transition-colors ${
            sampleDataLoaded
              ? 'bg-accent-secondary-tint text-accent-secondary'
              : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary'
          } ${collapsed ? 'justify-center px-0' : ''}`}
        >
          <span className="flex items-center gap-2.5 truncate">
            <Database className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{sampleDataLoaded ? 'Sample Data On' : 'Load Sample Data'}</span>}
          </span>
          {!collapsed && (
            <span
              className={`h-2 w-2 rounded-full ${
                sampleDataLoaded ? 'bg-accent-secondary' : 'bg-border-strong'
              }`}
            />
          )}
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          title={collapsed ? 'Toggle theme' : undefined}
          className={`flex w-full items-center gap-2.5 rounded-control px-3 py-2 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink-primary ${
            collapsed ? 'justify-center px-0' : ''
          }`}
        >
          {theme === 'dark' ? (
            <Sun className="h-4 w-4 shrink-0 text-status-warning" />
          ) : (
            <Moon className="h-4 w-4 shrink-0 text-accent-secondary" />
          )}
          {!collapsed && <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>}
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          title={collapsed ? 'Settings' : undefined}
          className={`flex w-full items-center gap-2.5 rounded-control px-3 py-2 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink-primary ${
            collapsed ? 'justify-center px-0' : ''
          }`}
        >
          <Settings className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Settings</span>}
        </button>

        {!collapsed && (
          <p className="px-3 pt-2 text-[11px] text-ink-muted">
            Developed by <span className="font-medium text-ink-secondary">Rishvan A P</span>
          </p>
        )}
      </div>
    </aside>
  );
}
