import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { storageService, STORAGE_KEYS } from '../services/storageService';
import {
  createSampleTransactions,
  createSampleReceivables,
  SAMPLE_BUDGETS,
} from '../services/sampleData';
import { DEFAULT_BUDGETS, DEFAULT_SETTINGS } from '../utils/constants';
import { useUndoToast } from '../hooks/useUndoToast';
import { formatCurrency } from '../utils/formatters';

const ExpenseContext = createContext(null);

function sortByDateDesc(list) {
  return [...list].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return (b.createdAt || '').localeCompare(a.createdAt || '');
  });
}

export function ExpenseProvider({ children }) {
  const [storageReady, setStorageReady] = useState(() => storageService.init());
  const [storageError, setStorageError] = useState(() => storageService.getLastError());

  const [transactions, setTransactions] = useState(() => {
    storageService.init();
    return sortByDateDesc(storageService.getTransactions());
  });
  const [receivables, setReceivables] = useState(() => storageService.getReceivables());
  const [budgets, setBudgets] = useState(() => storageService.getBudgets());
  const [settings, setSettings] = useState(() => storageService.getSettings());

  const { toast, showUndo, triggerUndo, dismiss: dismissToast } = useUndoToast(5000);

  const syncStorageDiagnostics = useCallback(() => {
    const err = storageService.getLastError();
    setStorageError(err);
    if (err === 'storage_blocked') {
      setStorageReady(false);
    } else {
      setStorageReady(true);
    }
  }, []);

  // Cross-tab persistence sync via browser storage event
  useEffect(() => {
    function handleStorageChange(e) {
      if (!e.key || e.key === STORAGE_KEYS.TRANSACTIONS) {
        setTransactions(sortByDateDesc(storageService.getTransactions()));
      }
      if (!e.key || e.key === STORAGE_KEYS.RECEIVABLES) {
        setReceivables(storageService.getReceivables());
      }
      if (!e.key || e.key === STORAGE_KEYS.BUDGETS) {
        setBudgets(storageService.getBudgets());
      }
      if (!e.key || e.key === STORAGE_KEYS.SETTINGS) {
        setSettings(storageService.getSettings());
      }
    }
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'light') {
      root.classList.remove('dark');
      root.classList.add('light');
    } else {
      root.classList.remove('light');
      root.classList.add('dark');
    }
  }, [settings.theme]);

  const updateSettings = useCallback(
    (patch) => {
      const next = { ...settings, ...patch };
      storageService.saveSettings(next);
      syncStorageDiagnostics();
      setSettings(next);
    },
    [settings, syncStorageDiagnostics]
  );

  const toggleTheme = useCallback(() => {
    const nextTheme = settings.theme === 'dark' ? 'light' : 'dark';
    updateSettings({ theme: nextTheme });
  }, [settings.theme, updateSettings]);

  const toggleSidebar = useCallback(() => {
    updateSettings({ sidebarCollapsed: !settings.sidebarCollapsed });
  }, [settings.sidebarCollapsed, updateSettings]);

  const addTransaction = useCallback(
    (payload) => {
      const created = storageService.addTransaction(payload);
      syncStorageDiagnostics();
      setTransactions((prev) => sortByDateDesc([created, ...prev]));
      return created;
    },
    [syncStorageDiagnostics]
  );

  const updateTransaction = useCallback(
    (id, patch) => {
      const previousSnapshot =
        transactions.find((t) => t.id === id) ||
        storageService.getTransactions().find((t) => t.id === id) ||
        null;

      const updatedRecord = storageService.updateTransaction(id, patch);
      if (!updatedRecord) return;

      setTransactions((prev) =>
        sortByDateDesc(prev.map((item) => (item.id === id ? updatedRecord : item)))
      );

      if (previousSnapshot) {
        const snapshotCopy = { ...previousSnapshot };
        showUndo({
          message: `Updated ${formatCurrency(updatedRecord.amount, settings.currency)} expense`,
          onUndo: () => {
            setTransactions((curr) => {
              const restored = sortByDateDesc(
                curr.map((item) => (item.id === id ? snapshotCopy : item))
              );
              storageService.saveTransactions(restored);
              return restored;
            });
          },
        });
      }
    },
    [transactions, settings.currency, showUndo]
  );

  const deleteTransaction = useCallback(
    (id) => {
      const removed = storageService.deleteTransaction(id);
      if (!removed) return;

      setTransactions((prev) => prev.filter((item) => item.id !== id));

      showUndo({
        message: `Deleted ${formatCurrency(removed.amount, settings.currency)} expense`,
        onUndo: () => {
          setTransactions((curr) => {
            if (curr.some((item) => item.id === removed.id)) return curr;
            const restored = sortByDateDesc([removed, ...curr]);
            storageService.saveTransactions(restored);
            return restored;
          });
        },
      });
    },
    [settings.currency, showUndo]
  );

  const updateBudgets = useCallback(
    (nextBudgets) => {
      const saved = storageService.saveBudgets(nextBudgets);
      syncStorageDiagnostics();
      setBudgets(saved);
    },
    [syncStorageDiagnostics]
  );

  const addReceivable = useCallback(
    (payload) => {
      const created = storageService.addReceivable(payload);
      syncStorageDiagnostics();
      setReceivables((prev) => [created, ...prev]);
      return created;
    },
    [syncStorageDiagnostics]
  );

  const updateReceivable = useCallback((id, patch) => {
    const updated = storageService.updateReceivable(id, patch);
    if (!updated) return;
    setReceivables((prev) => prev.map((item) => (item.id === id ? updated : item)));
  }, []);

  const toggleReceivableSettled = useCallback(
    (id) => {
      const existing = receivables.find((r) => r.id === id);
      if (!existing) return;
      const nextStatus = existing.status === 'settled' ? 'pending' : 'settled';
      const updated = storageService.updateReceivable(id, { status: nextStatus });
      if (!updated) return;
      setReceivables((prev) => prev.map((item) => (item.id === id ? updated : item)));

      if (nextStatus === 'settled') {
        showUndo({
          message: `Marked ${existing.personName} as settled`,
          onUndo: () => {
            const reverted = storageService.updateReceivable(id, { status: 'pending' });
            if (reverted) {
              setReceivables((curr) => curr.map((item) => (item.id === id ? reverted : item)));
            }
          },
        });
      }
    },
    [receivables, showUndo]
  );

  const markReceivableReminded = useCallback((id) => {
    const updated = storageService.updateReceivable(id, {
      lastRemindedAt: new Date().toISOString(),
    });
    if (!updated) return;
    setReceivables((prev) => prev.map((item) => (item.id === id ? updated : item)));
  }, []);

  const deleteReceivable = useCallback(
    (id) => {
      const removed = storageService.deleteReceivable(id);
      if (!removed) return;
      setReceivables((prev) => prev.filter((item) => item.id !== id));
      showUndo({
        message: `Removed ${removed.personName}'s due (${formatCurrency(
          removed.amount,
          settings.currency
        )})`,
        onUndo: () => {
          setReceivables((curr) => {
            if (curr.some((item) => item.id === removed.id)) return curr;
            const restored = [removed, ...curr];
            storageService.saveReceivables(restored);
            return restored;
          });
        },
      });
    },
    [settings.currency, showUndo]
  );

  const toggleSampleData = useCallback(() => {
    const enabling = !settings.sampleDataLoaded;

    if (enabling) {
      const sampleRows = createSampleTransactions();
      const userOnly = transactions.filter((t) => !t.id.startsWith('sample_'));
      const merged = sortByDateDesc([...userOnly, ...sampleRows]);
      storageService.saveTransactions(merged);
      setTransactions(merged);

      const sampleDues = createSampleReceivables();
      const userDues = receivables.filter((r) => !r.id.startsWith('sample_due_'));
      const mergedDues = [...userDues, ...sampleDues];
      storageService.saveReceivables(mergedDues);
      setReceivables(mergedDues);

      const nextBudgets = {
        ...SAMPLE_BUDGETS,
        monthlyTotal:
          budgets.monthlyTotal !== DEFAULT_BUDGETS.monthlyTotal
            ? budgets.monthlyTotal
            : SAMPLE_BUDGETS.monthlyTotal,
      };
      storageService.saveBudgets(nextBudgets);
      setBudgets(nextBudgets);
    } else {
      const userOnly = transactions.filter((t) => !t.id.startsWith('sample_'));
      storageService.saveTransactions(userOnly);
      setTransactions(userOnly);

      const userDues = receivables.filter((r) => !r.id.startsWith('sample_due_'));
      storageService.saveReceivables(userDues);
      setReceivables(userDues);
    }

    const nextSettings = { ...settings, sampleDataLoaded: enabling };
    storageService.saveSettings(nextSettings);
    setSettings(nextSettings);
  }, [settings, transactions, receivables, budgets.monthlyTotal]);

  const importBackupData = useCallback(
    (backupPayload) => {
      const result = storageService.importBackup(backupPayload);
      syncStorageDiagnostics();
      setTransactions(sortByDateDesc(result.transactions));
      setReceivables(result.receivables);
      setBudgets(result.budgets);
      setSettings(result.settings);
      return result;
    },
    [syncStorageDiagnostics]
  );

  const clearAllData = useCallback(() => {
    storageService.clearAll();
    const ok = storageService.init();
    setStorageReady(ok);
    const freshBudgets = { ...DEFAULT_BUDGETS, categories: { ...DEFAULT_BUDGETS.categories } };
    const freshSettings = { ...DEFAULT_SETTINGS, theme: settings.theme };
    storageService.saveBudgets(freshBudgets);
    storageService.saveSettings(freshSettings);
    syncStorageDiagnostics();
    setTransactions([]);
    setReceivables([]);
    setBudgets(freshBudgets);
    setSettings(freshSettings);
    dismissToast();
  }, [settings.theme, dismissToast, syncStorageDiagnostics]);

  const value = useMemo(
    () => ({
      transactions,
      receivables,
      budgets,
      settings,
      storageReady,
      storageError,
      toast,
      triggerUndo,
      dismissToast,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      addReceivable,
      updateReceivable,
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
    }),
    [
      transactions,
      receivables,
      budgets,
      settings,
      storageReady,
      storageError,
      toast,
      triggerUndo,
      dismissToast,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      addReceivable,
      updateReceivable,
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
    ]
  );

  return <ExpenseContext.Provider value={value}>{children}</ExpenseContext.Provider>;
}

export function useExpenses() {
  const ctx = useContext(ExpenseContext);
  if (!ctx) {
    throw new Error('useExpenses must be used inside ExpenseProvider');
  }
  return ctx;
}
