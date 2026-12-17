import React from 'react';

export function Card({ children, className = '', padding = 'p-5', as: Component = 'div', ...rest }) {
  return (
    <Component
      className={`rounded-card border border-border-subtle bg-surface shadow-card transition-colors duration-200 hover:border-border-strong/70 ${padding} ${className}`}
      {...rest}
    >
      {children}
    </Component>
  );
}

export function CardHeader({ title, subtitle, action, className = '' }) {
  return (
    <div className={`flex items-start justify-between gap-3 ${className}`}>
      <div className="min-w-0">
        <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-ink-primary truncate">
          {title}
        </h3>
        {subtitle && (
          <p className="mt-0.5 text-xs text-ink-secondary truncate">{subtitle}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
