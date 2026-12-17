import React, { useState } from 'react';
import { Pencil, Trash2, Check, X } from 'lucide-react';
import {
  ALL_CATEGORY_MAP,
  CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_MODES,
  PAYMENT_MODE_MAP,
} from '../../utils/constants';
import { formatCurrency, formatDisplayDate } from '../../utils/formatters';

export function TransactionRow({ transaction, currency, onUpdate, onDelete }) {
  const isIncome = transaction.type === 'income';

  const [isEditing, setIsEditing] = useState(false);
  const [draftType, setDraftType] = useState(isIncome ? 'income' : 'expense');
  const [draftAmount, setDraftAmount] = useState(String(transaction.amount));
  const [draftCategory, setDraftCategory] = useState(transaction.category);
  const [draftMode, setDraftMode] = useState(transaction.paymentMode);
  const [draftDate, setDraftDate] = useState(transaction.date);
  const [draftNote, setDraftNote] = useState(transaction.note || '');

  const category =
    ALL_CATEGORY_MAP[transaction.category] ||
    (isIncome ? ALL_CATEGORY_MAP.other_income : ALL_CATEGORY_MAP.other);
  const CategoryIcon = category.icon;
  const mode = PAYMENT_MODE_MAP[transaction.paymentMode] || PAYMENT_MODE_MAP.upi;
  const ModeIcon = mode.icon;

  const editCategories = draftType === 'income' ? INCOME_CATEGORIES : CATEGORIES;

  function startEdit() {
    setDraftType(transaction.type === 'income' ? 'income' : 'expense');
    setDraftAmount(String(transaction.amount));
    setDraftCategory(transaction.category);
    setDraftMode(transaction.paymentMode);
    setDraftDate(transaction.date);
    setDraftNote(transaction.note || '');
    setIsEditing(true);
  }

  function handleDraftTypeChange(nextType) {
    setDraftType(nextType);
    const validIds = (nextType === 'income' ? INCOME_CATEGORIES : CATEGORIES).map((c) => c.id);
    if (!validIds.includes(draftCategory)) {
      setDraftCategory(nextType === 'income' ? 'salary' : 'food');
    }
  }

  function handleSave(e) {
    e.preventDefault();
    const parsed = parseFloat(draftAmount);
    if (!Number.isFinite(parsed) || parsed <= 0) return;

    onUpdate(transaction.id, {
      type: draftType,
      amount: parsed,
      category: draftCategory,
      paymentMode: draftMode,
      date: draftDate,
      note: draftNote,
    });
    setIsEditing(false);
  }

  if (isEditing) {
    return (
      <form
        onSubmit={handleSave}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            setIsEditing(false);
          }
        }}
        className="rounded-xl border border-accent-primary/40 bg-surface-subtle/80 p-3 space-y-2.5"
      >
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-12 sm:items-center">
          <div className="col-span-1 sm:col-span-2">
            <label className="sr-only">Type</label>
            <select
              value={draftType}
              onChange={(e) => handleDraftTypeChange(e.target.value)}
              className="w-full rounded-lg border border-border-subtle bg-surface px-2 py-1.5 text-xs font-medium text-ink-primary focus:border-accent-primary focus:outline-none"
            >
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
          </div>

          <div className="col-span-1 sm:col-span-2">
            <label className="sr-only">Amount</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={draftAmount}
              onChange={(e) => setDraftAmount(e.target.value)}
              autoFocus
              className="w-full rounded-lg border border-border-subtle bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink-primary tabular-nums focus:border-accent-primary focus:outline-none"
            />
          </div>

          <div className="col-span-1 sm:col-span-2">
            <label className="sr-only">Category</label>
            <select
              value={draftCategory}
              onChange={(e) => setDraftCategory(e.target.value)}
              className="w-full rounded-lg border border-border-subtle bg-surface px-2 py-1.5 text-xs text-ink-primary focus:border-accent-primary focus:outline-none"
            >
              {editCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="col-span-1 sm:col-span-2">
            <label className="sr-only">Payment Mode</label>
            <select
              value={draftMode}
              onChange={(e) => setDraftMode(e.target.value)}
              className="w-full rounded-lg border border-border-subtle bg-surface px-2 py-1.5 text-xs text-ink-primary focus:border-accent-primary focus:outline-none"
            >
              {PAYMENT_MODES.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div className="col-span-1 sm:col-span-2">
            <label className="sr-only">Date</label>
            <input
              type="date"
              value={draftDate}
              onChange={(e) => setDraftDate(e.target.value)}
              className="w-full rounded-lg border border-border-subtle bg-surface px-2 py-1.5 text-xs text-ink-primary tabular-nums focus:border-accent-primary focus:outline-none"
            />
          </div>

          <div className="col-span-1 sm:col-span-1">
            <label className="sr-only">Note</label>
            <input
              type="text"
              maxLength={120}
              placeholder="Note"
              value={draftNote}
              onChange={(e) => setDraftNote(e.target.value)}
              className="w-full rounded-lg border border-border-subtle bg-surface px-2.5 py-1.5 text-xs text-ink-primary focus:border-accent-primary focus:outline-none"
            />
          </div>

          <div className="col-span-2 sm:col-span-1 flex items-center justify-end gap-1">
            <button
              type="submit"
              aria-label="Save changes"
              className="rounded-lg bg-accent-primary p-1.5 text-white hover:bg-accent-primary-hover"
            >
              <Check className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              aria-label="Cancel edit"
              className="rounded-lg border border-border-subtle bg-surface p-1.5 text-ink-secondary hover:text-ink-primary"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </form>
    );
  }

  return (
    <div className="group flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-surface-subtle/70">
      {/* Left: Category icon + Note & metadata */}
      <div className="flex min-w-0 items-center gap-3">
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border-subtle"
          style={{ backgroundColor: category.tint, color: category.color }}
        >
          <CategoryIcon className="h-4 w-4" />
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="truncate text-sm font-medium text-ink-primary">
              {transaction.note || category.label}
            </span>
            {isIncome && (
              <span className="inline-flex shrink-0 items-center rounded-full bg-accent-primary-tint px-2 py-0.5 text-[10px] font-semibold text-accent-primary">
                Income
              </span>
            )}
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-secondary">
            <span>{category.label}</span>
            <span className="text-ink-muted">•</span>
            <span className="inline-flex items-center gap-1">
              <ModeIcon className="h-3 w-3 text-ink-muted" />
              {mode.label}
            </span>
            <span className="text-ink-muted">•</span>
            <span className="tabular-nums text-ink-muted">
              {formatDisplayDate(transaction.date)}
            </span>
          </div>
        </div>
      </div>

      {/* Right: Amount + hover/mobile actions */}
      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <span
          className={`text-sm font-semibold tabular-nums ${
            isIncome ? 'text-accent-primary' : 'text-ink-primary'
          }`}
        >
          {isIncome ? '+' : '-'}
          {formatCurrency(transaction.amount, currency)}
        </span>

        <div className="flex items-center gap-1 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:focus-within:opacity-100">
          <button
            type="button"
            onClick={startEdit}
            aria-label="Edit transaction"
            className="rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-surface hover:text-ink-primary"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(transaction.id)}
            aria-label="Delete transaction"
            className="rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-status-danger-tint hover:text-status-danger"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
