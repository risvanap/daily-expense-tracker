import React from 'react';
import { Sidebar } from './Sidebar';
import { TopHeader } from './TopHeader';
import { MobileNav } from './MobileNav';

export function AppShell({
  activeView,
  onSelectView,
  sidebarCollapsed,
  onToggleSidebar,
  theme,
  onToggleTheme,
  currency,
  sampleDataLoaded,
  onToggleSampleData,
  onOpenQuickAdd,
  onOpenSettings,
  onOpenSyncModal,
  syncStatus,
  children,
}) {
  return (
    <div className="flex min-h-screen bg-canvas text-ink-primary">
      <Sidebar
        activeView={activeView}
        onSelectView={onSelectView}
        collapsed={sidebarCollapsed}
        onToggleCollapse={onToggleSidebar}
        theme={theme}
        onToggleTheme={onToggleTheme}
        sampleDataLoaded={sampleDataLoaded}
        onToggleSampleData={onToggleSampleData}
        onOpenSettings={onOpenSettings}
      />

      <div className="relative flex min-w-0 flex-1 flex-col">
        {/* Subtle ambient fintech aura */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-72 overflow-hidden opacity-60 dark:opacity-100"
        >
          <div className="mx-auto h-full max-w-5xl bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.09),rgba(99,102,241,0.05)_45%,transparent_75%)]" />
        </div>

        <TopHeader
          activeView={activeView}
          onSelectView={onSelectView}
          theme={theme}
          onToggleTheme={onToggleTheme}
          onOpenQuickAdd={onOpenQuickAdd}
          onOpenSettings={onOpenSettings}
          onOpenSyncModal={onOpenSyncModal}
          syncStatus={syncStatus}
          currency={currency}
        />

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 pb-4 sm:px-6 lg:px-8">
          {children}
        </main>

        <footer className="mx-auto w-full max-w-[1440px] px-4 pb-24 pt-2 text-center text-xs text-ink-muted sm:px-6 md:pb-6 lg:px-8">
          Developed by <span className="font-medium text-ink-secondary">Rishvan A P</span>
        </footer>
      </div>

      <MobileNav
        activeView={activeView}
        onSelectView={onSelectView}
        onOpenQuickAdd={onOpenQuickAdd}
        onOpenSettings={onOpenSettings}
      />
    </div>
  );
}
