import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, MessageCircle, Smartphone, Copy, Check, Sparkles } from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';

function buildReminderText({ templateId, due, currency, upiId }) {
  const formattedAmt = formatCurrency(due.amount, currency);
  const name = due.personName || 'Friend';
  const reason = due.note ? due.note : 'shared expenses';
  const cleanUpi = (upiId || '').trim();

  if (templateId === 'ml') {
    const upiLine = cleanUpi ? `\nUPI ID: ${cleanUpi}` : '';
    return `ഹായ് ${name}, ${reason} വകയിൽ തരാനുള്ള ${formattedAmt} അയക്കാൻ ഓർമ്മിപ്പിക്കുന്നു.${upiLine}\nനന്ദി!`;
  }

  if (templateId === 'casual') {
    const upiLine = cleanUpi ? ` (UPI: ${cleanUpi})` : '';
    return `Hey ${name}! Quick reminder about the ${formattedAmt} for ${reason}${upiLine}. Let me know once you send it!`;
  }

  // Polite English default
  const upiLine = cleanUpi ? `\nUPI ID: ${cleanUpi}` : '';
  return `Hi ${name}, a gentle reminder regarding ${formattedAmt} for ${reason}. Please transfer whenever convenient.${upiLine}\nThanks!`;
}

function normalizePhoneForWhatsApp(rawPhone) {
  const digits = String(rawPhone || '').replace(/[^\d]/g, '');
  if (!digits) return '';
  // Default 10-digit Indian numbers to +91
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function SendReminderModal({
  due,
  currency,
  upiId,
  onClose,
  onMarkReminded,
}) {
  const [templateId, setTemplateId] = useState('polite');
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!due) return;
    setMessage(buildReminderText({ templateId, due, currency, upiId }));
    setCopied(false);
  }, [due, templateId, currency, upiId]);

  useEffect(() => {
    if (!due) return;
    function onKey(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [due, onClose]);

  const templates = [
    { id: 'polite', label: 'English (Polite)' },
    { id: 'casual', label: 'English (Friendly)' },
    { id: 'ml', label: 'മലയാളം' },
  ];

  function handleWhatsApp() {
    if (!due) return;
    const waNumber = normalizePhoneForWhatsApp(due.phone);
    const encoded = encodeURIComponent(message);
    const url = waNumber
      ? `https://wa.me/${waNumber}?text=${encoded}`
      : `https://wa.me/?text=${encoded}`;
    onMarkReminded(due.id);
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  function handleSms() {
    if (!due) return;
    const cleanPhone = String(due.phone || '').replace(/[^\d+]/g, '');
    const encoded = encodeURIComponent(message);
    const url = cleanPhone ? `sms:${cleanPhone}?body=${encoded}` : `sms:?body=${encoded}`;
    onMarkReminded(due.id);
    window.location.href = url;
  }

  async function handleCopy() {
    if (!due) return;
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      onMarkReminded(due.id);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for restricted clipboard contexts
      setCopied(false);
    }
  }

  return (
    <AnimatePresence>
      {due && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reminder-modal-title"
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
            className="relative z-10 w-full max-w-lg rounded-t-3xl sm:rounded-modal border border-border-subtle bg-surface-elevated p-5 sm:p-6 shadow-modal pb-safe"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="reminder-modal-title" className="text-base font-semibold text-ink-primary">
                  Send Payment Reminder
                </h2>
                <p className="mt-0.5 text-xs text-ink-secondary tabular-nums">
                  To <span className="font-semibold text-ink-primary">{due.personName}</span> ·{' '}
                  <span className="font-semibold text-accent-primary">
                    {formatCurrency(due.amount, currency)}
                  </span>
                  {due.phone ? ` · ${due.phone}` : ' · No phone saved'}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close reminder composer"
                className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-subtle hover:text-ink-primary"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              {/* Template Switcher */}
              <div>
                <span className="mb-2 flex items-center gap-1.5 text-xs font-medium text-ink-secondary">
                  <Sparkles className="h-3.5 w-3.5 text-accent-secondary" />
                  Message Template
                </span>
                <div className="flex flex-wrap gap-2">
                  {templates.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setTemplateId(tpl.id)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                        templateId === tpl.id
                          ? 'border-accent-secondary bg-accent-secondary-tint text-accent-secondary'
                          : 'border-border-subtle bg-surface-subtle text-ink-secondary hover:text-ink-primary'
                      }`}
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Editable Message Box */}
              <div>
                <label
                  htmlFor="reminder-message-box"
                  className="mb-1.5 block text-xs font-medium text-ink-secondary"
                >
                  Preview &amp; Edit Message
                </label>
                <textarea
                  id="reminder-message-box"
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full rounded-xl border border-border-subtle bg-surface-subtle p-3 text-sm leading-relaxed text-ink-primary focus:border-accent-primary focus:outline-none"
                />
                {!upiId && (
                  <p className="mt-1.5 text-[11px] text-ink-muted">
                    Tip: Add your UPI ID in Settings to automatically include it in reminders.
                  </p>
                )}
              </div>

              {/* Send Action Buttons */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 pt-1">
                <button
                  type="button"
                  onClick={handleWhatsApp}
                  className="inline-flex items-center justify-center gap-2 rounded-control bg-accent-primary px-3.5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-accent-primary-hover"
                >
                  <MessageCircle className="h-4 w-4" />
                  WhatsApp
                </button>

                <button
                  type="button"
                  onClick={handleSms}
                  className="inline-flex items-center justify-center gap-2 rounded-control border border-border-subtle bg-surface-subtle px-3.5 py-2.5 text-xs font-semibold text-ink-primary transition-colors hover:border-border-strong"
                >
                  <Smartphone className="h-4 w-4 text-accent-secondary" />
                  SMS
                </button>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center justify-center gap-2 rounded-control border border-border-subtle bg-surface-subtle px-3.5 py-2.5 text-xs font-semibold text-ink-primary transition-colors hover:border-border-strong"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4 text-accent-primary" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 text-ink-secondary" />
                      Copy Text
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
