import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  X,
  Cloud,
  KeyRound,
  RefreshCw,
  CheckCircle2,
  Eye,
  EyeOff,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { useMediaQuery } from '../../hooks/useMediaQuery';

export function SyncPinModal({
  isOpen,
  onClose,
  syncPin,
  syncStatus,
  syncError,
  lastSyncedAt,
  onConnectPin,
  onForceSync,
  onDisconnectPin,
}) {
  const isMobile = useMediaQuery('(max-width: 639px)');
  const [draftPin, setDraftPin] = useState(syncPin || '');
  const [showPin, setShowPin] = useState(false);
  const [mergeLocal, setMergeLocal] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [localMsg, setLocalMsg] = useState('');
  const [localErr, setLocalErr] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setDraftPin(syncPin || '');
    setMergeLocal(true);
    setLocalMsg('');
    setLocalErr('');
    function onKey(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, syncPin, onClose]);

  async function handleSubmit(e) {
    e.preventDefault();
    const clean = draftPin.trim();
    if (clean.length < 4 || clean.length > 64) {
      setLocalErr('Enter a Sync PIN / Code between 4 and 64 characters.');
      return;
    }

    setSubmitting(true);
    setLocalErr('');
    setLocalMsg('');
    try {
      const res = await onConnectPin(clean, { mergeLocal });
      const txLen = res?.data?.transactions?.length ?? 0;
      const dueLen = res?.data?.receivables?.length ?? 0;
      if (res?.status === 'created') {
        setLocalMsg(`New workspace created (${txLen} txns, ${dueLen} dues).`);
      } else if (res?.status === 'merged') {
        setLocalMsg(`Merged & saved (${txLen} txns, ${dueLen} dues)!`);
      } else {
        setLocalMsg(`Loaded ${txLen} txns & ${dueLen} dues from cloud!`);
      }
      setTimeout(() => {
        onClose();
      }, 900);
    } catch (err) {
      setLocalErr(err?.message || 'Could not connect to cloud sync.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSyncNow() {
    setSubmitting(true);
    setLocalErr('');
    setLocalMsg('');
    try {
      await onForceSync();
      setLocalMsg('Everything is up to date!');
    } catch (err) {
      setLocalErr(err?.message || 'Sync failed.');
    } finally {
      setSubmitting(false);
    }
  }

  const formattedLastSync = lastSyncedAt
    ? new Date(lastSyncedAt).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sync-pin-modal-title"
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
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-primary-tint text-accent-primary border border-accent-primary/25">
                  <Cloud className="h-4 w-4" />
                </span>
                <div>
                  <h2 id="sync-pin-modal-title" className="text-base font-semibold text-ink-primary">
                    Cloud Sync (Sync PIN / Code)
                  </h2>
                  <p className="text-xs text-ink-secondary">
                    Neon Postgres cloud persistence across devices
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close sync modal"
                className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-subtle hover:text-ink-primary"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {syncPin && (
              <div className="mt-4 rounded-xl border border-accent-primary/25 bg-accent-primary-tint/50 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-accent-primary shrink-0" />
                    <div>
                      <p className="text-xs font-semibold text-ink-primary">
                        {syncStatus === 'syncing'
                          ? 'Syncing with Neon...'
                          : syncStatus === 'error'
                          ? 'Sync retry needed'
                          : 'Cloud Sync Active'}
                      </p>
                      {formattedLastSync && (
                        <p className="text-[11px] text-ink-secondary tabular-nums">
                          Last synced: {formattedLastSync}
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleSyncNow}
                    className="inline-flex items-center gap-1.5 rounded-control border border-border-subtle bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-primary hover:border-border-strong disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${submitting ? 'animate-spin' : ''}`} />
                    Sync Now
                  </button>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="sync-pin-input"
                  className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-ink-secondary"
                >
                  <KeyRound className="h-3.5 w-3.5 text-accent-secondary" />
                  {syncPin ? 'Active Sync PIN / Code (or switch code)' : 'Create or Enter Sync PIN / Code'}
                </label>
                <div className="relative flex items-center">
                  <input
                    id="sync-pin-input"
                    type={showPin ? 'text' : 'password'}
                    autoComplete="off"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    placeholder="e.g. risvan-2026 or 482910"
                    value={draftPin}
                    onChange={(e) => {
                      setDraftPin(e.target.value);
                      if (localErr) setLocalErr('');
                    }}
                    className="w-full rounded-control border border-border-subtle bg-surface-subtle pl-3.5 pr-10 py-2.5 text-sm font-medium text-ink-primary placeholder:text-ink-muted focus:border-accent-primary focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPin((s) => !s)}
                    aria-label={showPin ? 'Hide Sync PIN' : 'Show Sync PIN'}
                    className="absolute right-2.5 rounded p-1 text-ink-muted hover:text-ink-primary"
                  >
                    {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <p className="mt-1.5 flex items-start gap-1.5 text-[11px] text-ink-secondary">
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-primary" />
                  <span>
                    Use the same personal code on your phone and laptop. Avoid simple codes like{' '}
                    <code className="text-ink-primary">1234</code> so nobody else accesses your workspace.
                  </span>
                </p>
              </div>

              <label className="flex items-start gap-2.5 rounded-xl border border-border-subtle bg-surface-subtle/50 p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={mergeLocal}
                  onChange={(e) => setMergeLocal(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-border-strong accent-accent-primary"
                />
                <span className="text-xs text-ink-secondary leading-relaxed">
                  Merge any entries saved in this browser with the cloud workspace (keeps both without duplicates).
                </span>
              </label>

              {(localErr || syncError) && (
                <p className="rounded-lg border border-status-danger/30 bg-status-danger-tint px-3 py-2 text-xs font-medium text-status-danger">
                  {localErr || syncError}
                </p>
              )}

              {localMsg && (
                <p className="rounded-lg border border-accent-primary/30 bg-accent-primary-tint px-3 py-2 text-xs font-medium text-accent-primary">
                  {localMsg}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                {syncPin ? (
                  <button
                    type="button"
                    onClick={() => {
                      onDisconnectPin();
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-control px-3 py-2 text-xs font-medium text-status-danger hover:bg-status-danger-tint"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Unlink Device
                  </button>
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-control border border-border-subtle px-4 py-2 text-xs font-medium text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 rounded-control bg-accent-primary px-4 py-2 text-xs font-semibold text-white hover:bg-accent-primary-hover disabled:opacity-50"
                  >
                    <Cloud className="h-3.5 w-3.5" />
                    {submitting ? 'Connecting...' : syncPin ? 'Update & Sync' : 'Connect & Sync'}
                  </button>
                </div>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
