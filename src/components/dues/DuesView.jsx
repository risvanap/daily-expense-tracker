import React, { useMemo, useState } from 'react';
import {
  HandCoins,
  Plus,
  Send,
  CheckCircle2,
  RotateCcw,
  Trash2,
  Phone,
  Search,
  Users,
  Clock,
  X,
} from 'lucide-react';
import { Card, CardHeader } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { EmptyState } from '../ui/EmptyState';
import { SendReminderModal } from '../modals/SendReminderModal';
import { formatCurrency, formatDisplayDate, toLocalDateKey } from '../../utils/formatters';

export function DuesView({
  receivables,
  currency,
  upiId,
  onAddReceivable,
  onToggleSettled,
  onMarkReminded,
  onDeleteReceivable,
  onToggleSampleData,
}) {
  const [filterTab, setFilterTab] = useState('pending');
  const [search, setSearch] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [activeReminderDue, setActiveReminderDue] = useState(null);

  // Quick-add form state
  const [personName, setPersonName] = useState('');
  const [phone, setPhone] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState('');

  const stats = useMemo(() => {
    let pendingAmount = 0;
    let pendingCount = 0;
    let settledAmount = 0;
    let settledCount = 0;

    for (const item of receivables) {
      const amt = Number(item.amount) || 0;
      if (item.status === 'settled') {
        settledAmount += amt;
        settledCount += 1;
      } else {
        pendingAmount += amt;
        pendingCount += 1;
      }
    }

    return { pendingAmount, pendingCount, settledAmount, settledCount };
  }, [receivables]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return receivables.filter((item) => {
      if (filterTab === 'pending' && item.status === 'settled') return false;
      if (filterTab === 'settled' && item.status !== 'settled') return false;
      if (q) {
        const matchName = item.personName.toLowerCase().includes(q);
        const matchPhone = (item.phone || '').toLowerCase().includes(q);
        const matchNote = (item.note || '').toLowerCase().includes(q);
        if (!matchName && !matchPhone && !matchNote) return false;
      }
      return true;
    });
  }, [receivables, filterTab, search]);

  function handleCreateDue(e) {
    e.preventDefault();
    const parsedAmount = parseFloat(amount);
    if (!personName.trim()) {
      setFormError('Enter the person’s name');
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setFormError('Enter a valid amount greater than 0');
      return;
    }

    onAddReceivable({
      personName: personName.trim(),
      phone: phone.trim(),
      amount: parsedAmount,
      dueDate,
      note: note.trim(),
    });

    setPersonName('');
    setPhone('');
    setAmount('');
    setDueDate('');
    setNote('');
    setFormError('');
    setShowAddForm(false);
    setFilterTab('pending');
  }

  return (
    <div className="space-y-5">
      {/* KPI Bento Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-secondary">To Receive (Pending)</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent-primary-tint text-accent-primary">
              <HandCoins className="h-3.5 w-3.5" />
            </span>
          </div>
          <div className="mt-3 text-[26px] font-bold tracking-[-0.025em] text-accent-primary tabular-nums">
            {formatCurrency(stats.pendingAmount, currency)}
          </div>
          <p className="mt-1 text-xs text-ink-secondary tabular-nums">
            Across {stats.pendingCount} {stats.pendingCount === 1 ? 'person' : 'people'}
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-secondary">People Pending</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent-secondary-tint text-accent-secondary">
              <Users className="h-3.5 w-3.5" />
            </span>
          </div>
          <div className="mt-3 text-[26px] font-bold tracking-[-0.025em] text-ink-primary tabular-nums">
            {stats.pendingCount}
          </div>
          <p className="mt-1 text-xs text-ink-secondary">
            Ready for 1-tap WhatsApp or SMS reminder
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-secondary">Settled</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-surface-subtle text-ink-secondary">
              <CheckCircle2 className="h-3.5 w-3.5" />
            </span>
          </div>
          <div className="mt-3 text-[26px] font-bold tracking-[-0.025em] text-ink-primary tabular-nums">
            {formatCurrency(stats.settledAmount, currency)}
          </div>
          <p className="mt-1 text-xs text-ink-secondary tabular-nums">
            {stats.settledCount} {stats.settledCount === 1 ? 'entry' : 'entries'} collected
          </p>
        </Card>
      </section>

      {/* Main Dues Card */}
      <Card>
        <CardHeader
          title="People Who Owe You"
          subtitle="Track split bills or lent money and send reminders in English or Malayalam"
          action={
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-control bg-accent-primary px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-accent-primary-hover"
            >
              {showAddForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
              <span>{showAddForm ? 'Close' : 'Add Person'}</span>
            </button>
          }
          className="mb-4"
        />

        {/* Inline Add Form */}
        {showAddForm && (
          <form
            onSubmit={handleCreateDue}
            className="mb-5 rounded-xl border border-accent-primary/30 bg-surface-subtle/60 p-4 space-y-3"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-ink-secondary">
                  Person Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Rahul Menon"
                  value={personName}
                  onChange={(e) => {
                    setPersonName(e.target.value);
                    if (formError) setFormError('');
                  }}
                  autoFocus
                  className="w-full rounded-control border border-border-subtle bg-surface px-3 py-2 text-xs text-ink-primary focus:border-accent-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-ink-secondary">
                  Phone / WhatsApp
                </label>
                <input
                  type="tel"
                  placeholder="10-digit mobile or +91..."
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-control border border-border-subtle bg-surface px-3 py-2 text-xs text-ink-primary tabular-nums focus:border-accent-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-ink-secondary">
                  Amount *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    if (formError) setFormError('');
                  }}
                  className="w-full rounded-control border border-border-subtle bg-surface px-3 py-2 text-xs font-semibold text-ink-primary tabular-nums focus:border-accent-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-ink-secondary">
                  Due Date (optional)
                </label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full rounded-control border border-border-subtle bg-surface px-3 py-2 text-xs text-ink-primary tabular-nums focus:border-accent-primary focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <input
                type="text"
                maxLength={120}
                placeholder="Reason / note (e.g. Dinner split, movie tickets)..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="flex-1 rounded-control border border-border-subtle bg-surface px-3 py-2 text-xs text-ink-primary focus:border-accent-primary focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-control bg-accent-primary px-4 py-2 text-xs font-semibold text-white hover:bg-accent-primary-hover"
              >
                Save Due
              </button>
            </div>
            {formError && <p className="text-xs font-medium text-status-danger">{formError}</p>}
          </form>
        )}

        {/* Filter Bar */}
        {receivables.length > 0 && (
          <div className="mb-4 flex flex-col gap-3 border-b border-border-subtle pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="inline-flex w-fit rounded-control border border-border-subtle bg-surface-subtle p-0.5">
              {[
                { id: 'pending', label: `Pending (${stats.pendingCount})` },
                { id: 'settled', label: `Settled (${stats.settledCount})` },
                { id: 'all', label: `All (${receivables.length})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterTab(tab.id)}
                  className={`rounded-[8px] px-3 py-1.5 text-xs font-medium transition-colors ${
                    filterTab === tab.id
                      ? 'bg-surface text-ink-primary shadow-sm'
                      : 'text-ink-secondary hover:text-ink-primary'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
              <input
                type="text"
                placeholder="Search person or note..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-control border border-border-subtle bg-surface-subtle pl-8 pr-3 py-1.5 text-xs text-ink-primary placeholder:text-ink-muted focus:border-accent-primary focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* List or Empty State */}
        {receivables.length === 0 ? (
          <EmptyState
            icon={HandCoins}
            title="No pending dues recorded"
            description="Add anyone who owes you money for split bills or loans, and send polite payment reminders via WhatsApp, SMS, or copy-paste."
            primaryActionLabel="Add Person"
            onPrimaryAction={() => setShowAddForm(true)}
            secondaryActionLabel="Load Sample Data"
            onSecondaryAction={onToggleSampleData}
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title={filterTab === 'pending' ? 'All dues settled!' : 'No matching records'}
            description={
              filterTab === 'pending'
                ? 'Nobody currently owes you money in pending status.'
                : 'Try adjusting your search or switching tabs.'
            }
            compact
          />
        ) : (
          <div className="divide-y divide-border-subtle/60">
            {filtered.map((item) => {
              const isSettled = item.status === 'settled';
              const todayKey = toLocalDateKey();
              const isOverdue = !isSettled && item.dueDate && item.dueDate < todayKey;
              const remindedDateKey = item.lastRemindedAt ? item.lastRemindedAt.slice(0, 10) : '';

              return (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border-subtle bg-surface-subtle text-sm font-bold text-ink-primary">
                      {item.personName.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-sm font-semibold ${
                            isSettled ? 'text-ink-muted line-through' : 'text-ink-primary'
                          }`}
                        >
                          {item.personName}
                        </span>
                        {isSettled && <Badge variant="success">Settled</Badge>}
                        {isOverdue && <Badge variant="danger">Overdue</Badge>}
                        {remindedDateKey && !isSettled && (
                          <Badge variant="indigo">
                            <Clock className="h-3 w-3" />
                            Reminded {formatDisplayDate(remindedDateKey)}
                          </Badge>
                        )}
                      </div>

                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-ink-secondary">
                        {item.note && <span className="truncate max-w-xs">{item.note}</span>}
                        {item.phone && (
                          <span className="inline-flex items-center gap-1 tabular-nums text-ink-muted">
                            <Phone className="h-3 w-3" />
                            {item.phone}
                          </span>
                        )}
                        {item.dueDate && (
                          <span className="tabular-nums text-ink-muted">
                            Due {formatDisplayDate(item.dueDate)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end shrink-0">
                    <span
                      className={`mr-2 text-base font-bold tabular-nums ${
                        isSettled ? 'text-ink-muted' : 'text-ink-primary'
                      }`}
                    >
                      {formatCurrency(item.amount, currency)}
                    </span>

                    {!isSettled && (
                      <button
                        type="button"
                        onClick={() => setActiveReminderDue(item)}
                        className="inline-flex items-center gap-1.5 rounded-control bg-accent-primary-tint border border-accent-primary/25 px-3 py-1.5 text-xs font-semibold text-accent-primary transition-colors hover:bg-accent-primary hover:text-white"
                      >
                        <Send className="h-3.5 w-3.5" />
                        Send Message
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onToggleSettled(item.id)}
                      title={isSettled ? 'Reopen as pending' : 'Mark as settled'}
                      className="inline-flex items-center gap-1 rounded-control border border-border-subtle bg-surface-subtle px-2.5 py-1.5 text-xs font-medium text-ink-primary transition-colors hover:border-border-strong"
                    >
                      {isSettled ? (
                        <>
                          <RotateCcw className="h-3.5 w-3.5 text-ink-secondary" />
                          <span>Reopen</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5 text-accent-primary" />
                          <span>Mark Paid</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteReceivable(item.id)}
                      aria-label={`Delete ${item.personName}`}
                      className="rounded-control p-1.5 text-ink-muted transition-colors hover:bg-status-danger-tint hover:text-status-danger"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <SendReminderModal
        due={activeReminderDue}
        currency={currency}
        upiId={upiId}
        onClose={() => setActiveReminderDue(null)}
        onMarkReminded={onMarkReminded}
      />
    </div>
  );
}
