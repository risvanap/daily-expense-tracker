import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Check, Calendar, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import { CATEGORIES, INCOME_CATEGORIES, CURRENCIES, PAYMENT_MODES } from '../../utils/constants';
import { toLocalDateKey } from '../../utils/formatters';
import { useMediaQuery } from '../../hooks/useMediaQuery';

export function QuickAddModal({ isOpen, onClose, onSave, currency = 'INR' }) {
  const isMobile = useMediaQuery('(max-width: 639px)');
  const amountInputRef = useRef(null);

  const [txType, setTxType] = useState('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('food');
  const [paymentMode, setPaymentMode] = useState('upi');
  const [date, setDate] = useState(() => toLocalDateKey());
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const currencyMeta = CURRENCIES[currency] || CURRENCIES.INR;
  const activeCategories = txType === 'income' ? INCOME_CATEGORIES : CATEGORIES;

  // Reset form and auto-focus amount input whenever modal opens
  useEffect(() => {
    if (!isOpen) return;
    setTxType('expense');
    setAmount('');
    setCategory('food');
    setPaymentMode('upi');
    setDate(toLocalDateKey());
    setNote('');
    setError('');

    const timer = setTimeout(() => {
      amountInputRef.current?.focus();
    }, 60);
    return () => clearTimeout(timer);
  }, [isOpen]);

  function handleTypeSwitch(nextType) {
    setTxType(nextType);
    setCategory(nextType === 'income' ? 'salary' : 'food');
    setTimeout(() => amountInputRef.current?.focus(), 20);
  }

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  function handleSubmit(e) {
    e.preventDefault();
    const parsed = parseFloat(amount);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError('Enter an amount greater than 0');
      amountInputRef.current?.focus();
      return;
    }

    onSave({
      type: txType,
      amount: parsed,
      category,
      paymentMode,
      date: date || toLocalDateKey(),
      note,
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
          aria-labelledby="quick-add-title"
        >
          {/* Scrim */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
          />

          {/* Modal / Mobile Bottom Sheet */}
          <motion.div
            initial={isMobile ? { y: '100%' } : { opacity: 0, scale: 0.96, y: 12 }}
            animate={isMobile ? { y: 0 } : { opacity: 1, scale: 1, y: 0 }}
            exit={isMobile ? { y: '100%' } : { opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: 'spring', damping: 28, stiffness: 360 }}
            className="relative z-10 w-full max-w-lg rounded-t-3xl sm:rounded-modal border border-border-subtle bg-surface-elevated p-5 sm:p-6 shadow-modal pb-safe"
          >
            {/* Mobile drag indicator */}
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-border-strong sm:hidden" />

            <div className="flex items-center justify-between">
              <div>
                <h2 id="quick-add-title" className="text-base font-semibold text-ink-primary">
                  {txType === 'income' ? 'Log Income (വരവ്)' : 'Log Expense (ചിലവ്)'}
                </h2>
                <p className="text-xs text-ink-secondary">
                  Press Enter anytime to save
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink-primary"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-5">
              {/* Expense / Income Type Switch */}
              <div className="grid grid-cols-2 gap-1.5 rounded-control border border-border-subtle bg-surface-subtle p-1">
                <button
                  type="button"
                  onClick={() => handleTypeSwitch('expense')}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
                    txType === 'expense'
                      ? 'bg-surface text-ink-primary shadow-sm border border-border-subtle'
                      : 'text-ink-secondary hover:text-ink-primary'
                  }`}
                >
                  <ArrowUpRight className="h-3.5 w-3.5 text-status-danger" />
                  Expense (ചിലവ്)
                </button>
                <button
                  type="button"
                  onClick={() => handleTypeSwitch('income')}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
                    txType === 'income'
                      ? 'bg-surface text-accent-primary shadow-sm border border-accent-primary/25'
                      : 'text-ink-secondary hover:text-ink-primary'
                  }`}
                >
                  <ArrowDownLeft className="h-3.5 w-3.5 text-accent-primary" />
                  Income (വരവ്)
                </button>
              </div>

              {/* Hero Amount Input */}
              <div className="rounded-2xl border border-border-subtle bg-surface-subtle/70 px-4 py-3.5 focus-within:border-accent-primary transition-colors">
                <label htmlFor="quick-amount" className="block text-[11px] font-medium text-ink-secondary">
                  Amount ({currencyMeta.code})
                </label>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-2xl sm:text-3xl font-semibold text-ink-muted select-none">
                    {currencyMeta.symbol}
                  </span>
                  <input
                    ref={amountInputRef}
                    id="quick-amount"
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={amount}
                    onChange={(e) => {
                      setAmount(e.target.value);
                      if (error) setError('');
                    }}
                    className="w-full bg-transparent text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-ink-primary placeholder:text-ink-muted/50 focus:outline-none tabular-nums"
                  />
                </div>
                {error && <p className="mt-1.5 text-xs font-medium text-status-danger">{error}</p>}
              </div>

              {/* Category Pills */}
              <div>
                <span className="mb-2 block text-xs font-medium text-ink-secondary">Category</span>
                <div className="flex flex-wrap gap-2">
                  {activeCategories.map((cat) => {
                    const Icon = cat.icon;
                    const active = category === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategory(cat.id)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all ${
                          active
                            ? 'border-transparent text-ink-primary ring-1'
                            : 'border-border-subtle bg-surface-subtle/60 text-ink-secondary hover:border-border-strong hover:text-ink-primary'
                        }`}
                        style={
                          active
                            ? {
                                backgroundColor: cat.tint,
                                borderColor: cat.color,
                                color: cat.color,
                                boxShadow: `0 0 0 1px ${cat.color}40`,
                              }
                            : undefined
                        }
                      >
                        <Icon className="h-3.5 w-3.5" style={active ? { color: cat.color } : undefined} />
                        {cat.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Payment Mode & Date Row */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <span className="mb-2 block text-xs font-medium text-ink-secondary">
                    Payment Mode
                  </span>
                  <div className="grid grid-cols-3 gap-1.5 rounded-control border border-border-subtle bg-surface-subtle p-1">
                    {PAYMENT_MODES.map((mode) => {
                      const ModeIcon = mode.icon;
                      const active = paymentMode === mode.id;
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => setPaymentMode(mode.id)}
                          className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium transition-colors ${
                            active
                              ? 'bg-surface text-accent-primary shadow-sm border border-border-subtle'
                              : 'text-ink-secondary hover:text-ink-primary'
                          }`}
                        >
                          <ModeIcon className="h-3.5 w-3.5" />
                          {mode.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label htmlFor="quick-date" className="mb-2 block text-xs font-medium text-ink-secondary">
                    Date
                  </label>
                  <div className="relative flex items-center rounded-control border border-border-subtle bg-surface-subtle px-3 py-2 focus-within:border-accent-primary">
                    <Calendar className="mr-2 h-3.5 w-3.5 text-ink-muted shrink-0" />
                    <input
                      id="quick-date"
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full bg-transparent text-xs font-medium text-ink-primary focus:outline-none tabular-nums"
                    />
                  </div>
                </div>
              </div>

              {/* Optional Note */}
              <div>
                <label htmlFor="quick-note" className="mb-1.5 block text-xs font-medium text-ink-secondary">
                  Note <span className="text-ink-muted">(optional)</span>
                </label>
                <input
                  id="quick-note"
                  type="text"
                  maxLength={120}
                  placeholder={
                    txType === 'income'
                      ? 'Salary, client payout, refund...'
                      : 'Coffee, metro ride, groceries...'
                  }
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full rounded-control border border-border-subtle bg-surface-subtle px-3.5 py-2.5 text-sm text-ink-primary placeholder:text-ink-muted focus:border-accent-primary focus:outline-none transition-colors"
                />
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-control border border-border-subtle px-4 py-2.5 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-subtle hover:text-ink-primary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-control bg-accent-primary px-5 py-2.5 text-xs sm:text-sm font-semibold text-white transition-all hover:bg-accent-primary-hover active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-accent-primary/40"
                >
                  <Check className="h-4 w-4" />
                  {txType === 'income' ? 'Save Income' : 'Save Expense'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
