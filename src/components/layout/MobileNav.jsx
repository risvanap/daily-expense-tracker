import React from 'react';
import { LayoutGrid, ListOrdered, PieChart, HandCoins, Plus } from 'lucide-react';

export function MobileNav({ activeView, onSelectView, onOpenQuickAdd }) {
  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border-subtle bg-surface/95 backdrop-blur-lg md:hidden pb-safe"
    >
      <div className="mx-auto grid h-16 max-w-md grid-cols-5 items-center px-2">
        <button
          type="button"
          onClick={() => onSelectView('overview')}
          className={`flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-medium transition-colors ${
            activeView === 'overview' ? 'text-accent-primary' : 'text-ink-muted'
          }`}
        >
          <LayoutGrid className="h-4 w-4" />
          <span>Overview</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectView('ledger')}
          className={`flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-medium transition-colors ${
            activeView === 'ledger' ? 'text-accent-primary' : 'text-ink-muted'
          }`}
        >
          <ListOrdered className="h-4 w-4" />
          <span>Ledger</span>
        </button>

        {/* Center Floating Action Button */}
        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={onOpenQuickAdd}
            aria-label="Quick add expense"
            className="-mt-6 flex h-[52px] w-[52px] items-center justify-center rounded-full bg-accent-primary text-white shadow-lg ring-4 ring-canvas transition-transform active:scale-95"
          >
            <Plus className="h-6 w-6" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onSelectView('dues')}
          className={`flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-medium transition-colors ${
            activeView === 'dues' ? 'text-accent-primary' : 'text-ink-muted'
          }`}
        >
          <HandCoins className="h-4 w-4" />
          <span>Dues</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectView('budgets')}
          className={`flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-medium transition-colors ${
            activeView === 'budgets' ? 'text-accent-primary' : 'text-ink-muted'
          }`}
        >
          <PieChart className="h-4 w-4" />
          <span>Budgets</span>
        </button>
      </div>
    </nav>
  );
}
