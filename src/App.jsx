import React, { useMemo, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { AlertTriangle, Cloud, X } from 'lucide-react';
import { ExpenseProvider, useExpenses } from './context/ExpenseContext';
import { AppShell } from './components/layout/AppShell';
import { KpiBentoGrid } from './components/dashboard/KpiBentoGrid';
import { SpendingTrendChart } from './components/dashboard/SpendingTrendChart';
import { CategoryBreakdown } from './components/dashboard/CategoryBreakdown';
import { BudgetProgressCard } from './components/dashboard/BudgetProgressCard';
import { MonthlyCashflowChart } from './components/dashboard/MonthlyCashflowChart';
import { WeekdaySpendChart } from './components/dashboard/WeekdaySpendChart';
import { PaymentModeCard } from './components/dashboard/PaymentModeCard';
import { TransactionLedger } from './components/ledger/TransactionLedger';
import { DuesView } from './components/dues/DuesView';
import { ReportsView } from './components/reports/ReportsView';
import { QuickAddModal } from './components/modals/QuickAddModal';
import { BudgetEditorModal } from './components/modals/BudgetEditorModal';
import { SettingsModal } from './components/modals/SettingsModal';
import { SyncPinModal } from './components/modals/SyncPinModal';
import { UndoToast } from './components/ui/UndoToast';
import { computeDashboardKpis } from './utils/analytics';
import { useKeyboardShortcut } from './hooks/useKeyboardShortcut';

function ExpenseTrackerWorkspace() {
  const {
    transactions,
    receivables,
    budgets,
    settings,
    storageReady,
    storageError,
    syncPin,
    syncStatus,
    syncError,
    lastSyncedAt,
    syncBannerDismissed,
    connectSyncPin,
    forceSyncNow,
    disconnectSyncPin,
    dismissSyncBanner,
    toast,
    triggerUndo,
    dismissToast,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    addReceivable,
    toggleReceivableSettled,
    markReceivableReminded,
    deleteReceivable,
    updateBudgets,
    updateSettings,
    toggleTheme,
    toggleSidebar,
    toggleSampleData,
    importBackupData,
    clearAllData,
  } = useExpenses();

  const [activeView, setActiveView] = useState('overview');
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [syncModalOpen, setSyncModalOpen] = useState(false);

  const anyModalOpen = quickAddOpen || budgetModalOpen || settingsModalOpen || syncModalOpen;

  // Global 'N' shortcut to open 3-second Quick-Add
  useKeyboardShortcut(
    'n',
    () => {
      setQuickAddOpen(true);
    },
    { enabled: !anyModalOpen }
  );

  const kpis = useMemo(
    () => computeDashboardKpis(transactions, budgets),
    [transactions, budgets]
  );

  return (
    <>
      <AppShell
        activeView={activeView}
        onSelectView={setActiveView}
        sidebarCollapsed={settings.sidebarCollapsed}
        onToggleSidebar={toggleSidebar}
        theme={settings.theme}
        onToggleTheme={toggleTheme}
        currency={settings.currency}
        sampleDataLoaded={settings.sampleDataLoaded}
        onToggleSampleData={toggleSampleData}
        onOpenQuickAdd={() => setQuickAddOpen(true)}
        onOpenSettings={() => setSettingsModalOpen(true)}
        onOpenSyncModal={() => setSyncModalOpen(true)}
        syncStatus={syncStatus}
      >
        {!syncPin && !syncBannerDismissed && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-accent-primary/30 bg-accent-primary-tint/50 px-4 py-3 text-xs text-ink-primary">
            <div className="flex items-start gap-2.5 min-w-0">
              <Cloud className="mt-0.5 h-4 w-4 shrink-0 text-accent-primary" />
              <div>
                <p className="font-semibold">
                  Cloud Save Ready — Set your Sync PIN / Code
                </p>
                <p className="mt-0.5 text-ink-secondary">
                  എല്ലാ ദിവസവും മറ്റു device-കളിലും ഡാറ്റ നഷ്ടപ്പെടാതെ Neon Cloud-ൽ സേവ് ചെയ്യാൻ ഒരു Sync PIN സെറ്റ് ചെയ്യുക.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setSyncModalOpen(true)}
                className="rounded-control bg-accent-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-accent-primary-hover"
              >
                Set Sync PIN
              </button>
              <button
                type="button"
                onClick={dismissSyncBanner}
                aria-label="Dismiss sync prompt"
                className="rounded-lg p-1 text-ink-muted hover:text-ink-primary"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {(!storageReady || storageError) && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 rounded-xl border border-status-warning/40 bg-status-warning/10 px-4 py-3 text-xs text-ink-primary"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-status-warning" />
            <div>
              <p className="font-semibold">Browser storage is restricted</p>
              <p className="mt-0.5 text-ink-secondary">
                {storageError === 'quota_exceeded'
                  ? 'Local storage quota is full. Export a JSON backup in Settings and clear older entries.'
                  : 'This browser or Private/Incognito session blocks localStorage, so changes may not persist after reload. Use a normal browser window or download a JSON backup in Settings.'}
              </p>
            </div>
          </div>
        )}
        {activeView === 'overview' && (
          <div className="space-y-5">
            <KpiBentoGrid
              kpis={kpis}
              currency={settings.currency}
              onEditBudgets={() => setBudgetModalOpen(true)}
              onUpdateMonthlyLimit={(monthlyTotal) =>
                updateBudgets({ ...budgets, monthlyTotal })
              }
            />

            {/* Row 2: Daily Trend + Category Donut */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <SpendingTrendChart
                  transactions={transactions}
                  currency={settings.currency}
                  range={settings.chartRange}
                  onRangeChange={(chartRange) => updateSettings({ chartRange })}
                />
              </div>
              <div className="lg:col-span-5">
                <CategoryBreakdown
                  transactions={transactions}
                  currency={settings.currency}
                  onOpenQuickAdd={() => setQuickAddOpen(true)}
                />
              </div>
            </div>

            {/* Row 3: 6-Month Cashflow Bar + Payment Mode Split */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <MonthlyCashflowChart
                  transactions={transactions}
                  currency={settings.currency}
                />
              </div>
              <div className="lg:col-span-5">
                <PaymentModeCard
                  transactions={transactions}
                  currency={settings.currency}
                />
              </div>
            </div>

            {/* Row 4: Weekly Spending Rhythm + Monthly Budgets */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <WeekdaySpendChart
                  transactions={transactions}
                  currency={settings.currency}
                />
              </div>
              <div className="lg:col-span-7">
                <BudgetProgressCard
                  transactions={transactions}
                  budgets={budgets}
                  currency={settings.currency}
                  onEditBudgets={() => setBudgetModalOpen(true)}
                />
              </div>
            </div>

            {/* Row 5: Recent Activity */}
            <TransactionLedger
              transactions={transactions}
              currency={settings.currency}
              onUpdate={updateTransaction}
              onDelete={deleteTransaction}
              onOpenQuickAdd={() => setQuickAddOpen(true)}
              onToggleSampleData={toggleSampleData}
              compact
              onViewAll={() => setActiveView('ledger')}
            />
          </div>
        )}

        {activeView === 'ledger' && (
          <TransactionLedger
            transactions={transactions}
            currency={settings.currency}
            onUpdate={updateTransaction}
            onDelete={deleteTransaction}
            onOpenQuickAdd={() => setQuickAddOpen(true)}
            onToggleSampleData={toggleSampleData}
          />
        )}

        {activeView === 'dues' && (
          <DuesView
            receivables={receivables}
            currency={settings.currency}
            upiId={settings.upiId}
            onAddReceivable={addReceivable}
            onToggleSettled={toggleReceivableSettled}
            onMarkReminded={markReceivableReminded}
            onDeleteReceivable={deleteReceivable}
            onToggleSampleData={toggleSampleData}
          />
        )}

        {activeView === 'reports' && (
          <ReportsView
            transactions={transactions}
            receivables={receivables}
            currency={settings.currency}
            onOpenQuickAdd={() => setQuickAddOpen(true)}
            onToggleSampleData={toggleSampleData}
          />
        )}

        {activeView === 'budgets' && (
          <div className="space-y-5">
            <KpiBentoGrid
              kpis={kpis}
              currency={settings.currency}
              onEditBudgets={() => setBudgetModalOpen(true)}
              onUpdateMonthlyLimit={(monthlyTotal) =>
                updateBudgets({ ...budgets, monthlyTotal })
              }
            />
            <BudgetProgressCard
              transactions={transactions}
              budgets={budgets}
              currency={settings.currency}
              onEditBudgets={() => setBudgetModalOpen(true)}
              expanded
            />
          </div>
        )}
      </AppShell>

      <QuickAddModal
        isOpen={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        onSave={addTransaction}
        currency={settings.currency}
      />

      <BudgetEditorModal
        isOpen={budgetModalOpen}
        onClose={() => setBudgetModalOpen(false)}
        budgets={budgets}
        onSave={updateBudgets}
        currency={settings.currency}
      />

      <SettingsModal
        isOpen={settingsModalOpen}
        onClose={() => setSettingsModalOpen(false)}
        settings={settings}
        onUpdateSettings={updateSettings}
        onToggleTheme={toggleTheme}
        onToggleSampleData={toggleSampleData}
        onImportBackup={importBackupData}
        onClearAllData={clearAllData}
        syncPin={syncPin}
        syncStatus={syncStatus}
        onOpenSyncModal={() => setSyncModalOpen(true)}
        transactions={transactions}
      />

      <SyncPinModal
        isOpen={syncModalOpen}
        onClose={() => setSyncModalOpen(false)}
        syncPin={syncPin}
        syncStatus={syncStatus}
        syncError={syncError}
        lastSyncedAt={lastSyncedAt}
        onConnectPin={connectSyncPin}
        onForceSync={forceSyncNow}
        onDisconnectPin={disconnectSyncPin}
      />

      <UndoToast toast={toast} onUndo={triggerUndo} onDismiss={dismissToast} />
    </>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ExpenseProvider>
        <ExpenseTrackerWorkspace />
      </ExpenseProvider>
    </MotionConfig>
  );
}
