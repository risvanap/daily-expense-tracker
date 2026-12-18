import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Check } from 'lucide-react';
import { CATEGORIES, CURRENCIES } from '../../utils/constants';

export function BudgetEditorModal({ isOpen, onClose, budgets, onSave, currency = 'INR' }) {
  const [monthlyTotal, setMonthlyTotal] = useState(String(budgets.monthlyTotal || 0));
  const [catLimits, setCatLimits] = useState(budgets.categories || {});

  const currencyMeta = CURRENCIES[currency] || CURRENCIES.INR;

  useEffect(() => {
    if (!isOpen) return;
    setMonthlyTotal(String(budgets.monthlyTotal ?? 0));
    setCatLimits({ ...(budgets.categories || {}) });
  }, [isOpen, budgets]);

  useEffect(() => {
    if (!isOpen) return;
    function onKey(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  function handleSubmit(e) {
    e.preventDefault();
    const cleanCategories = {};
    for (const cat of CATEGORIES) {
      const val = parseFloat(catLimits[cat.id]);
      cleanCategories[cat.id] = Number.isFinite(val) && val >= 0 ? val : 0;
    }
    const cleanTotal = parseFloat(monthlyTotal);
    onSave({
      monthlyTotal: Number.isFinite(cleanTotal) && cleanTotal >= 0 ? cleanTotal : 0,
      categories: cleanCategories,
    });
    onClose();
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="budget-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18 }}
            className="relative z-10 w-full max-w-lg rounded-t-3xl sm:rounded-modal border border-border-subtle bg-surface-elevated p-5 sm:p-6 shadow-modal max-h-[88vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 id="budget-modal-title" className="text-base font-semibold text-ink-primary">
                  Monthly Budget Limits
                </h2>
                <p className="text-xs text-ink-secondary">
                  Controls Safe-to-Spend pacing and 80%/100% alerts
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close budget editor"
                className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-subtle hover:text-ink-primary"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-5">
              {/* Overall Monthly Budget */}
              <div className="rounded-xl border border-border-subtle bg-surface-subtle/60 p-3.5">
                <label
                  htmlFor="monthly-total-cap"
                  className="block text-xs font-medium text-ink-secondary"
                >
                  Overall Monthly Budget ({currencyMeta.code})
                </label>
                <div className="mt-1.5 flex items-center gap-2">
                  <span className="text-lg font-semibold text-ink-muted">{currencyMeta.symbol}</span>
                  <input
                    id="monthly-total-cap"
                    type="number"
                    min="0"
                    step="any"
                    value={monthlyTotal}
                    onChange={(e) => setMonthlyTotal(e.target.value)}
                    className="w-full bg-transparent text-xl font-bold text-ink-primary tabular-nums focus:outline-none"
                  />
                </div>
              </div>

              {/* Per-category limits */}
              <div className="space-y-2.5">
                <span className="block text-xs font-medium text-ink-secondary">
                  Category Caps
                </span>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {CATEGORIES.map((cat) => {
                    const Icon = cat.icon;
                    return (
                      <div
                        key={cat.id}
                        className="flex items-center justify-between gap-2 rounded-control border border-border-subtle bg-surface-subtle/50 px-3 py-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg"
                            style={{ backgroundColor: cat.tint, color: cat.color }}
                          >
                            <Icon className="h-3.5 w-3.5" />
                          </span>
                          <span className="text-xs font-medium text-ink-primary truncate">
                            {cat.label}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <span className="text-xs text-ink-muted">{currencyMeta.symbol}</span>
                          <input
                            type="number"
                            min="0"
                            step="any"
                            aria-label={`${cat.label} monthly limit`}
                            value={catLimits[cat.id] ?? 0}
                            onChange={(e) =>
                              setCatLimits((prev) => ({ ...prev, [cat.id]: e.target.value }))
                            }
                            className="w-20 rounded-md border border-border-subtle bg-surface px-2 py-1 text-right text-xs font-semibold text-ink-primary tabular-nums focus:border-accent-primary focus:outline-none"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-control border border-border-subtle px-4 py-2 text-xs font-medium text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-control bg-accent-primary px-4 py-2 text-xs font-semibold text-white hover:bg-accent-primary-hover"
                >
                  <Check className="h-4 w-4" />
                  Save Budgets
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
