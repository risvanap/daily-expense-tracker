import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Sun, Moon, Database, Trash2, Download, Upload, Globe, AtSign, HardDrive, Cloud } from 'lucide-react';
import { CURRENCIES } from '../../utils/constants';
import { exportTransactionsToCsv } from '../../utils/csvExport';
import { storageService } from '../../services/storageService';
import { useMediaQuery } from '../../hooks/useMediaQuery';

export function SettingsModal({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  onToggleTheme,
  onToggleSampleData,
  onImportBackup,
  onClearAllData,
  syncPin,
  syncStatus,
  onOpenSyncModal,
  transactions,
}) {
  const isMobile = useMediaQuery('(max-width: 639px)');
  const [confirmClear, setConfirmClear] = useState(false);
  const [backupMessage, setBackupMessage] = useState('');
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) {
      setConfirmClear(false);
      setBackupMessage('');
      return;
    }
    function onKey(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  function handleDownloadBackup() {
    const backup = storageService.exportBackup();
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ledgr-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupMessage('Backup downloaded');
  }

  async function handleRestoreBackup(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const result = onImportBackup?.(parsed);
      if (result?.ok === false) {
        setBackupMessage('Imported into session, but browser storage is blocked.');
      } else {
        setBackupMessage(
          `Restored ${result?.transactions?.length ?? 0} transactions & ${result?.receivables?.length ?? 0} dues`
        );
      }
    } catch {
      setBackupMessage('Invalid backup JSON file');
    }
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
          />

          <motion.div
            initial={isMobile ? { y: '100%' } : { opacity: 0, scale: 0.96, y: 12 }}
            animate={isMobile ? { y: 0 } : { opacity: 1, scale: 1, y: 0 }}
            exit={isMobile ? { y: '100%' } : { opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: 'spring', damping: 28, stiffness: 360 }}
            className="relative z-10 w-full max-w-md rounded-t-3xl sm:rounded-modal border border-border-subtle bg-surface-elevated p-5 sm:p-6 shadow-modal pb-safe max-h-[88vh] overflow-y-auto"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-border-strong sm:hidden" />
            <div className="flex items-center justify-between">
              <div>
                <h2 id="settings-modal-title" className="text-base font-semibold text-ink-primary">
                  Settings & Preferences
                </h2>
                <p className="text-xs text-ink-secondary">
                  Stored locally via storageService
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close settings"
                className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-subtle hover:text-ink-primary"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              {/* Cloud Sync Card */}
              <div className="flex items-center justify-between rounded-xl border border-accent-primary/25 bg-accent-primary-tint/40 px-3.5 py-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Cloud className="h-4 w-4 shrink-0 text-accent-primary" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-ink-primary">
                      Cloud Sync (Neon Postgres)
                    </p>
                    <p className="text-[11px] text-ink-secondary truncate">
                      {syncPin
                        ? syncStatus === 'error'
                          ? 'Linked — retry sync needed'
                          : 'Active — synced across devices'
                        : 'Not linked — set Sync PIN to save across devices'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenSyncModal?.();
                  }}
                  className="shrink-0 rounded-control bg-accent-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-accent-primary-hover"
                >
                  {syncPin ? 'Manage PIN' : 'Set Sync PIN'}
                </button>
              </div>

              {/* Currency Switcher */}
              <div className="rounded-xl border border-border-subtle bg-surface-subtle/50 p-3.5">
                <label
                  htmlFor="currency-select"
                  className="flex items-center gap-2 text-xs font-medium text-ink-secondary"
                >
                  <Globe className="h-3.5 w-3.5 text-accent-primary" />
                  Display Currency & Locale
                </label>
                <select
                  id="currency-select"
                  value={settings.currency}
                  onChange={(e) => onUpdateSettings({ currency: e.target.value })}
                  className="mt-2 w-full rounded-control border border-border-subtle bg-surface px-3 py-2 text-sm font-medium text-ink-primary focus:border-accent-primary focus:outline-none"
                >
                  {Object.values(CURRENCIES).map((curr) => (
                    <option key={curr.code} value={curr.code}>
                      {curr.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* UPI ID for Payment Reminders */}
              <div className="rounded-xl border border-border-subtle bg-surface-subtle/50 p-3.5">
                <label
                  htmlFor="upi-id-input"
                  className="flex items-center gap-2 text-xs font-medium text-ink-secondary"
                >
                  <AtSign className="h-3.5 w-3.5 text-accent-secondary" />
                  Your UPI ID (for reminder messages)
                </label>
                <input
                  id="upi-id-input"
                  type="text"
                  placeholder="e.g. yourname@okaxis"
                  value={settings.upiId || ''}
                  onChange={(e) => onUpdateSettings({ upiId: e.target.value })}
                  className="mt-2 w-full rounded-control border border-border-subtle bg-surface px-3 py-2 text-sm text-ink-primary placeholder:text-ink-muted focus:border-accent-primary focus:outline-none"
                />
              </div>

              {/* Theme Toggle */}
              <div className="flex items-center justify-between rounded-xl border border-border-subtle bg-surface-subtle/50 px-3.5 py-3">
                <div className="flex items-center gap-2.5">
                  {settings.theme === 'dark' ? (
                    <Moon className="h-4 w-4 text-accent-secondary" />
                  ) : (
                    <Sun className="h-4 w-4 text-status-warning" />
                  )}
                  <div>
                    <p className="text-xs font-semibold text-ink-primary">Appearance</p>
                    <p className="text-[11px] text-ink-secondary">
                      {settings.theme === 'dark' ? 'Obsidian Dark Mode' : 'Crisp Light Mode'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="rounded-control border border-border-subtle bg-surface px-3 py-1.5 text-xs font-medium text-ink-primary hover:border-border-strong"
                >
                  Switch to {settings.theme === 'dark' ? 'Light' : 'Dark'}
                </button>
              </div>

              {/* Sample Data Toggle */}
              <div className="flex items-center justify-between rounded-xl border border-border-subtle bg-surface-subtle/50 px-3.5 py-3">
                <div className="flex items-center gap-2.5">
                  <Database className="h-4 w-4 text-accent-secondary" />
                  <div>
                    <p className="text-xs font-semibold text-ink-primary">Sample Dataset</p>
                    <p className="text-[11px] text-ink-secondary">
                      45-day realistic INR transactions
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onToggleSampleData}
                  className={`rounded-control px-3 py-1.5 text-xs font-semibold transition-colors ${
                    settings.sampleDataLoaded
                      ? 'bg-accent-secondary-tint text-accent-secondary border border-accent-secondary/30'
                      : 'border border-border-subtle bg-surface text-ink-primary hover:border-border-strong'
                  }`}
                >
                  {settings.sampleDataLoaded ? 'Clear Sample' : 'Load Sample'}
                </button>
              </div>

              {/* Backup & Transfer JSON */}
              <div className="rounded-xl border border-border-subtle bg-surface-subtle/50 p-3.5 space-y-2.5">
                <div className="flex items-center gap-2">
                  <HardDrive className="h-4 w-4 text-accent-primary" />
                  <div>
                    <p className="text-xs font-semibold text-ink-primary">Backup &amp; Device Transfer</p>
                    <p className="text-[11px] text-ink-secondary">
                      Data saves in this browser&apos;s storage. Export/import JSON to move across devices.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadBackup}
                    className="inline-flex items-center gap-1.5 rounded-control border border-border-subtle bg-surface px-3 py-1.5 text-xs font-medium text-ink-primary hover:border-border-strong"
                  >
                    <Download className="h-3.5 w-3.5 text-accent-primary" />
                    Backup (.json)
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-control border border-border-subtle bg-surface px-3 py-1.5 text-xs font-medium text-ink-primary hover:border-border-strong"
                  >
                    <Upload className="h-3.5 w-3.5 text-accent-secondary" />
                    Restore (.json)
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={handleRestoreBackup}
                    className="hidden"
                  />
                </div>
                {backupMessage && (
                  <p className="text-[11px] font-medium text-accent-primary">{backupMessage}</p>
                )}
              </div>

              {/* Data Export & Reset */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border-subtle">
                <button
                  type="button"
                  disabled={transactions.length === 0}
                  onClick={() =>
                    exportTransactionsToCsv(transactions, settings.currency, 'ledgr-full-export')
                  }
                  className="inline-flex items-center gap-1.5 rounded-control border border-border-subtle bg-surface-subtle px-3 py-2 text-xs font-medium text-ink-primary hover:border-border-strong disabled:opacity-40"
                >
                  <Download className="h-3.5 w-3.5 text-accent-primary" />
                  Export All CSV ({transactions.length})
                </button>

                {!confirmClear ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="inline-flex items-center gap-1.5 rounded-control px-3 py-2 text-xs font-medium text-status-danger hover:bg-status-danger-tint"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Reset All Data
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onClearAllData();
                        setConfirmClear(false);
                        onClose();
                      }}
                      className="rounded-control bg-status-danger px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Confirm Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="rounded-control border border-border-subtle px-2.5 py-1.5 text-xs text-ink-secondary"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>

              <p className="pt-1 text-center text-[11px] text-ink-muted">
                Developed by <span className="font-medium text-ink-secondary">Rishvan A P</span>
              </p>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
