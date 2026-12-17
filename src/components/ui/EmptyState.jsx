import React from 'react';
import { Plus, Database } from 'lucide-react';

export function EmptyState({
  icon: Icon,
  title,
  description,
  primaryActionLabel,
  onPrimaryAction,
  secondaryActionLabel,
  onSecondaryAction,
  compact = false,
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center ${
        compact ? 'py-8 px-4' : 'py-14 px-6'
      }`}
    >
      {Icon && (
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-border-subtle bg-surface-subtle text-ink-secondary">
          <Icon className="h-5 w-5" />
        </div>
      )}
      <h4 className="text-[15px] font-semibold text-ink-primary">{title}</h4>
      {description && (
        <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-ink-secondary">
          {description}
        </p>
      )}
      {(primaryActionLabel || secondaryActionLabel) && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {primaryActionLabel && onPrimaryAction && (
            <button
              type="button"
              onClick={onPrimaryAction}
              className="inline-flex items-center gap-1.5 rounded-control bg-accent-primary px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-primary-hover focus:outline-none focus:ring-2 focus:ring-accent-primary/40"
            >
              <Plus className="h-3.5 w-3.5" />
              {primaryActionLabel}
            </button>
          )}
          {secondaryActionLabel && onSecondaryAction && (
            <button
              type="button"
              onClick={onSecondaryAction}
              className="inline-flex items-center gap-1.5 rounded-control border border-border-subtle bg-surface-subtle px-3.5 py-2 text-xs font-medium text-ink-primary transition-colors hover:border-border-strong focus:outline-none focus:ring-2 focus:ring-accent-secondary/40"
            >
              <Database className="h-3.5 w-3.5 text-accent-secondary" />
              {secondaryActionLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
