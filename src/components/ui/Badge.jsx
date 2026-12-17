import React from 'react';

const VARIANT_STYLES = {
  neutral: 'bg-surface-subtle text-ink-secondary border-border-subtle',
  success: 'bg-accent-primary-tint text-accent-primary border-accent-primary/20',
  indigo: 'bg-accent-secondary-tint text-accent-secondary border-accent-secondary/20',
  warning: 'bg-status-warning-tint text-status-warning border-status-warning/25',
  danger: 'bg-status-danger-tint text-status-danger border-status-danger/25',
};

export function Badge({ children, variant = 'neutral', className = '' }) {
  const style = VARIANT_STYLES[variant] || VARIANT_STYLES.neutral;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tabular-nums leading-tight ${style} ${className}`}
    >
      {children}
    </span>
  );
}
