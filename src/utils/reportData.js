import {
  ALL_CATEGORY_MAP,
  CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_MODES,
  PAYMENT_MODE_MAP,
} from './constants';
import { addDays, getDaysInMonth, toLocalDateKey } from './formatters';

/**
 * Resolves startDate, endDate, and human-readable label for Weekly, Monthly, or Yearly reports.
 * offset = 0 is the current period, -1 is previous, etc.
 */
export function resolveReportPeriod(periodType = 'monthly', offset = 0, referenceDate = new Date()) {
  const ref = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());

  if (periodType === 'weekly') {
    // Monday-based calendar week
    const dayOfWeek = (ref.getDay() + 6) % 7; // Mon=0 .. Sun=6
    const monday = new Date(ref);
    monday.setDate(ref.getDate() - dayOfWeek + offset * 7);
    const startKey = toLocalDateKey(monday);
    const endKey = addDays(startKey, 6);

    const endD = new Date(monday);
    endD.setDate(monday.getDate() + 6);

    const startStr = monday.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    const endStr = endD.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

    return {
      periodType: 'weekly',
      periodLabel: `${startStr} – ${endStr}`,
      startDate: startKey,
      endDate: endKey,
      filenameSlug: `weekly-report-${startKey}`,
    };
  }

  if (periodType === 'yearly') {
    const year = ref.getFullYear() + offset;
    return {
      periodType: 'yearly',
      periodLabel: `${year} Annual Report`,
      startDate: `${year}-01-01`,
      endDate: `${year}-12-31`,
      filenameSlug: `yearly-report-${year}`,
    };
  }

  // Monthly default
  const monthStart = new Date(ref.getFullYear(), ref.getMonth() + offset, 1);
  const year = monthStart.getFullYear();
  const monthIdx = monthStart.getMonth();
  const lastDay = getDaysInMonth(year, monthIdx);
  const monthKey = toLocalDateKey(monthStart).slice(0, 7);

  return {
    periodType: 'monthly',
    periodLabel: monthStart.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }),
    startDate: `${monthKey}-01`,
    endDate: `${monthKey}-${String(lastDay).padStart(2, '0')}`,
    filenameSlug: `monthly-report-${monthKey}`,
  };
}

/**
 * Aggregates transactions & pending dues for the resolved reporting window.
 */
export function buildReportData(
  transactions,
  receivables = [],
  periodType = 'monthly',
  offset = 0,
  referenceDate = new Date()
) {
  const period = resolveReportPeriod(periodType, offset, referenceDate);

  const periodTxns = transactions
    .filter((tx) => tx.date && tx.date >= period.startDate && tx.date <= period.endDate)
    .sort((a, b) => b.date.localeCompare(a.date));

  let totalIncome = 0;
  let totalExpense = 0;
  let incomeCount = 0;
  let expenseCount = 0;

  const expenseCatMap = new Map();
  const incomeCatMap = new Map();
  const modeMap = new Map(PAYMENT_MODES.map((m) => [m.id, { amount: 0, count: 0 }]));

  for (const tx of periodTxns) {
    const amt = Number(tx.amount) || 0;
    const isIncome = tx.type === 'income';
    const catId = tx.category || (isIncome ? 'other_income' : 'other');

    if (isIncome) {
      totalIncome += amt;
      incomeCount += 1;
      const prev = incomeCatMap.get(catId) || { amount: 0, count: 0 };
      prev.amount += amt;
      prev.count += 1;
      incomeCatMap.set(catId, prev);
    } else {
      totalExpense += amt;
      expenseCount += 1;
      const prev = expenseCatMap.get(catId) || { amount: 0, count: 0 };
      prev.amount += amt;
      prev.count += 1;
      expenseCatMap.set(catId, prev);

      const modeId = modeMap.has(tx.paymentMode) ? tx.paymentMode : 'upi';
      const modeEntry = modeMap.get(modeId);
      modeEntry.amount += amt;
      modeEntry.count += 1;
    }
  }

  const netBalance = totalIncome - totalExpense;
  const savingsRate = totalIncome > 0 ? Math.round((netBalance / totalIncome) * 100) : 0;

  const categorySummary = CATEGORIES.map((cat) => {
    const entry = expenseCatMap.get(cat.id) || { amount: 0, count: 0 };
    return {
      id: cat.id,
      label: cat.label,
      color: cat.color,
      amount: entry.amount,
      count: entry.count,
      percentage: totalExpense > 0 ? (entry.amount / totalExpense) * 100 : 0,
    };
  })
    .filter((item) => item.amount > 0)
    .sort((a, b) => b.amount - a.amount);

  const incomeCategorySummary = INCOME_CATEGORIES.map((cat) => {
    const entry = incomeCatMap.get(cat.id) || { amount: 0, count: 0 };
    return {
      id: cat.id,
      label: cat.label,
      color: cat.color,
      amount: entry.amount,
      count: entry.count,
      percentage: totalIncome > 0 ? (entry.amount / totalIncome) * 100 : 0,
    };
  })
    .filter((item) => item.amount > 0)
    .sort((a, b) => b.amount - a.amount);

  const paymentModeSummary = PAYMENT_MODES.map((m) => {
    const entry = modeMap.get(m.id);
    return {
      id: m.id,
      label: m.label,
      amount: entry.amount,
      count: entry.count,
      percentage: totalExpense > 0 ? (entry.amount / totalExpense) * 100 : 0,
    };
  }).sort((a, b) => b.amount - a.amount);

  const pendingReceivables = receivables.filter((r) => r.status !== 'settled');
  const pendingDuesTotal = pendingReceivables.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);

  const formattedRows = periodTxns.map((tx) => {
    const isIncome = tx.type === 'income';
    return {
      ...tx,
      typeLabel: isIncome ? 'Income' : 'Expense',
      categoryLabel: ALL_CATEGORY_MAP[tx.category]?.label || tx.category,
      modeLabel: PAYMENT_MODE_MAP[tx.paymentMode]?.label || tx.paymentMode,
    };
  });

  return {
    ...period,
    transactions: formattedRows,
    totalIncome,
    totalExpense,
    netBalance,
    savingsRate,
    incomeCount,
    expenseCount,
    categorySummary,
    incomeCategorySummary,
    paymentModeSummary,
    pendingReceivables,
    pendingDuesTotal,
  };
}
