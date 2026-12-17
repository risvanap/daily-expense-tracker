import { CURRENCIES } from './constants';

/**
 * Formats a numeric amount according to the selected currency & locale.
 * Defaults to INR ('en-IN') so values display as ₹12,450.00.
 */
export function formatCurrency(amount, currencyCode = 'INR', options = {}) {
  const cfg = CURRENCIES[currencyCode] || CURRENCIES.INR;
  const numeric = Number.isFinite(Number(amount)) ? Number(amount) : 0;
  const { compact = false, showDecimals = true } = options;

  if (compact) {
    return new Intl.NumberFormat(cfg.locale, {
      style: 'currency',
      currency: cfg.code,
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(numeric);
  }

  const decimals = showDecimals ? cfg.decimals : 0;
  return new Intl.NumberFormat(cfg.locale, {
    style: 'currency',
    currency: cfg.code,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(numeric);
}

/**
 * Returns local calendar date string YYYY-MM-DD (avoids UTC shift issues).
 */
export function toLocalDateKey(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Parses a YYYY-MM-DD string safely into a local Date at midnight.
 */
export function parseLocalDate(dateStr) {
  if (!dateStr) return new Date();
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

/**
 * Returns an offset YYYY-MM-DD key relative to a base Date or YYYY-MM-DD string.
 */
export function addDays(baseDate, deltaDays) {
  const d = typeof baseDate === 'string' ? parseLocalDate(baseDate) : new Date(baseDate);
  d.setDate(d.getDate() + deltaDays);
  return toLocalDateKey(d);
}

/**
 * Formats YYYY-MM-DD into a crisp human-readable label (Today, Yesterday, or 14 Dec).
 */
export function formatDisplayDate(dateStr, todayKey = toLocalDateKey()) {
  if (!dateStr) return '';
  if (dateStr === todayKey) return 'Today';
  if (dateStr === addDays(todayKey, -1)) return 'Yesterday';

  const d = parseLocalDate(dateStr);
  const sameYear = d.getFullYear() === parseLocalDate(todayKey).getFullYear();
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
}

/**
 * Formats a short axis date label (e.g. "12 Dec").
 */
export function formatShortAxisDate(dateStr) {
  const d = parseLocalDate(dateStr);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

/**
 * Returns total days in a given year and 0-indexed month.
 */
export function getDaysInMonth(year, monthIndex) {
  return new Date(year, monthIndex + 1, 0).getDate();
}
