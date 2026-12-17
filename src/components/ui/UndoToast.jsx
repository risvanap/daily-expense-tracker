import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { RotateCcw, X } from 'lucide-react';

export function UndoToast({ toast, onUndo, onDismiss }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex justify-center px-4 md:bottom-6">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="pointer-events-auto relative overflow-hidden rounded-control border border-border-strong bg-surface-elevated px-4 py-3 shadow-modal"
            role="status"
            aria-live="polite"
          >
            <div className="flex items-center gap-3.5">
              <span className="text-xs sm:text-sm font-medium text-ink-primary">
                {toast.message}
              </span>
              <button
                type="button"
                onClick={onUndo}
                className="inline-flex items-center gap-1.5 rounded-lg bg-accent-primary-tint px-2.5 py-1 text-xs font-semibold text-accent-primary transition-colors hover:bg-accent-primary hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Undo
              </button>
              <button
                type="button"
                onClick={onDismiss}
                aria-label="Dismiss notification"
                className="rounded-md p-1 text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink-primary"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            {/* Timed countdown bar */}
            <motion.div
              initial={{ scaleX: 1 }}
              animate={{ scaleX: 0 }}
              transition={{ duration: (toast.durationMs || 5000) / 1000, ease: 'linear' }}
              style={{ transformOrigin: 'left' }}
              className="absolute inset-x-0 bottom-0 h-0.5 bg-accent-primary"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
