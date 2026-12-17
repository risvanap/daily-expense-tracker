import { CATEGORIES, CATEGORY_MAP, PAYMENT_MODES } from './constants';
import {
  addDays,
  formatShortAxisDate,
  getDaysInMonth,
  parseLocalDate,
  toLocalDateKey,
} from './formatters';

/**
 * Computes all KPI Bento metrics (Expenses, Income, Net Balance, Safe-to-Spend)
 * for the current calendar month, today, and overall ledger.
 */
export function computeDashboardKpis(transactions, budgets, referenceDate = new Date()) {
  const todayKey = toLocalDateKey(referenceDate);
  const year = referenceDate.getFullYear();
  const monthIdx = referenceDate.getMonth();
  const currentDay = referenceDate.getDate();

  const currentMonthPrefix = todayKey.slice(0, 7);
  const prevMonthDate = new Date(year, monthIdx - 1, 1);
  const prevMonthPrefix = toLocalDateKey(prevMonthDate).slice(0, 7);

  let todaySpend = 0;
  let todayCount = 0;
  let todayIncome = 0;
  let monthSpend = 0;
  let monthCount = 0;
  let monthIncome = 0;
  let monthIncomeCount = 0;
  let prevMonthSpend = 0;
  let prevMonthSameDaySpend = 0;
  let prevMonthIncome = 0;
  let allTimeIncome = 0;
  let allTimeSpend = 0;

  const currentCatTotals = {};
  const prevCatTotals = {};

  for (const tx of transactions) {
    const amt = Number(tx.amount) || 0;
    const isIncome = tx.type === 'income';
    const cat = tx.category || (isIncome ? 'other_income' : 'other');

    if (isIncome) {
      allTimeIncome += amt;
      if (tx.date === todayKey) todayIncome += amt;
      if (tx.date?.startsWith(currentMonthPrefix)) {
        monthIncome += amt;
        monthIncomeCount += 1;
      } else if (tx.date?.startsWith(prevMonthPrefix)) {
        prevMonthIncome += amt;
      }
      continue;
    }

    // Expense branch
    allTimeSpend += amt;

    if (tx.date === todayKey) {
      todaySpend += amt;
      todayCount += 1;
    }

    if (tx.date?.startsWith(currentMonthPrefix)) {
      monthSpend += amt;
      monthCount += 1;
      currentCatTotals[cat] = (currentCatTotals[cat] || 0) + amt;
    } else if (tx.date?.startsWith(prevMonthPrefix)) {
      prevMonthSpend += amt;
      prevCatTotals[cat] = (prevCatTotals[cat] || 0) + amt;
      const dayOfPrev = Number(tx.date.slice(8, 10));
      if (dayOfPrev <= currentDay) {
        prevMonthSameDaySpend += amt;
      }
    }
  }

  // Month-over-month pacing delta
  const baselinePrev = prevMonthSameDaySpend > 0 ? prevMonthSameDaySpend : prevMonthSpend;
  const monthDeltaPct =
    baselinePrev > 0 ? ((monthSpend - baselinePrev) / baselinePrev) * 100 : null;

  // Daily Safe-to-Spend Allowance (expense budget)
  const monthlyLimit = Number(budgets?.monthlyTotal || 0);
  const daysInMonth = getDaysInMonth(year, monthIdx);
  const daysRemaining = Math.max(1, daysInMonth - currentDay + 1);
  const remainingBudget = monthlyLimit - monthSpend;
  const dailySafeToSpend = monthlyLimit > 0 ? Math.max(0, remainingBudget / daysRemaining) : 0;
  const isOverBudget = monthlyLimit > 0 && monthSpend > monthlyLimit;

  // Net Cashflow (Income - Expense)
  const netMonthBalance = monthIncome - monthSpend;
  const allTimeBalance = allTimeIncome - allTimeSpend;

  // Top Spending Category this month (expenses only)
  let topCategory = null;
  const sortedCats = Object.entries(currentCatTotals).sort((a, b) => b[1] - a[1]);
  if (sortedCats.length > 0) {
    const [topId, topAmt] = sortedCats[0];
    const meta = CATEGORY_MAP[topId] || CATEGORY_MAP.other;
    const prevAmt = prevCatTotals[topId] || 0;
    const changePct = prevAmt > 0 ? ((topAmt - prevAmt) / prevAmt) * 100 : null;
    topCategory = {
      id: topId,
      label: meta.label,
      color: meta.color,
      tint: meta.tint,
      amount: topAmt,
      sharePct: monthSpend > 0 ? (topAmt / monthSpend) * 100 : 0,
      prevAmount: prevAmt,
      changePct,
    };
  }

  return {
    todaySpend,
    todayCount,
    todayIncome,
    monthSpend,
    monthCount,
    monthIncome,
    monthIncomeCount,
    prevMonthSpend,
    prevMonthIncome,
    monthDeltaPct,
    netMonthBalance,
    allTimeIncome,
    allTimeSpend,
    allTimeBalance,
    monthlyLimit,
    remainingBudget,
    daysRemaining,
    dailySafeToSpend,
    isOverBudget,
    topCategory,
  };
}

/**
 * Generates a continuous zero-filled daily spend + income series for 7 or 30 days.
 */
export function buildSpendingTrendSeries(transactions, daysCount = 7, referenceDate = new Date()) {
  const todayKey = toLocalDateKey(referenceDate);
  const buckets = new Map();

  for (let i = daysCount - 1; i >= 0; i -= 1) {
    const dateKey = addDays(todayKey, -i);
    buckets.set(dateKey, {
      date: dateKey,
      label: formatShortAxisDate(dateKey),
      amount: 0,
      income: 0,
      count: 0,
      incomeCount: 0,
    });
  }

  for (const tx of transactions) {
    const entry = buckets.get(tx.date);
    if (!entry) continue;
    const amt = Number(tx.amount) || 0;
    if (tx.type === 'income') {
      entry.income += amt;
      entry.incomeCount += 1;
    } else {
      entry.amount += amt;
      entry.count += 1;
    }
  }

  return Array.from(buckets.values());
}

/**
 * Computes expense category distribution for the current month.
 */
export function buildCategoryBreakdown(transactions, referenceDate = new Date()) {
  const monthPrefix = toLocalDateKey(referenceDate).slice(0, 7);
  const totals = new Map();

  for (const tx of transactions) {
    if (tx.type === 'income') continue;
    if (!tx.date?.startsWith(monthPrefix)) continue;
    const cat = tx.category || 'other';
    const curr = totals.get(cat) || { amount: 0, count: 0 };
    curr.amount += Number(tx.amount) || 0;
    curr.count += 1;
    totals.set(cat, curr);
  }

  const totalSpend = Array.from(totals.values()).reduce((sum, item) => sum + item.amount, 0);

  return CATEGORIES.map((cat) => {
    const data = totals.get(cat.id) || { amount: 0, count: 0 };
    return {
      id: cat.id,
      label: cat.label,
      color: cat.color,
      tint: cat.tint,
      amount: data.amount,
      count: data.count,
      percentage: totalSpend > 0 ? (data.amount / totalSpend) * 100 : 0,
    };
  })
    .filter((item) => item.amount > 0)
    .sort((a, b) => b.amount - a.amount);
}

/**
 * Computes monthly expense budget progress with 80% warning and 100% exceeded states.
 */
export function buildBudgetStatuses(transactions, budgets, referenceDate = new Date()) {
  const monthPrefix = toLocalDateKey(referenceDate).slice(0, 7);
  const spentByCategory = {};
  let totalSpent = 0;

  for (const tx of transactions) {
    if (tx.type === 'income') continue;
    if (!tx.date?.startsWith(monthPrefix)) continue;
    const amt = Number(tx.amount) || 0;
    const cat = tx.category || 'other';
    spentByCategory[cat] = (spentByCategory[cat] || 0) + amt;
    totalSpent += amt;
  }

  const getStatus = (spent, limit) => {
    if (!limit || limit <= 0) return 'unset';
    const pct = (spent / limit) * 100;
    if (pct >= 100) return 'exceeded';
    if (pct >= 80) return 'warning';
    return 'safe';
  };

  const monthlyLimit = Number(budgets?.monthlyTotal || 0);
  const overall = {
    spent: totalSpent,
    limit: monthlyLimit,
    pct: monthlyLimit > 0 ? (totalSpent / monthlyLimit) * 100 : 0,
    status: getStatus(totalSpent, monthlyLimit),
  };

  const categoryRows = CATEGORIES.map((cat) => {
    const spent = spentByCategory[cat.id] || 0;
    const limit = Number(budgets?.categories?.[cat.id] || 0);
    const pct = limit > 0 ? (spent / limit) * 100 : 0;
    return {
      id: cat.id,
      label: cat.label,
      color: cat.color,
      tint: cat.tint,
      icon: cat.icon,
      spent,
      limit,
      pct,
      status: getStatus(spent, limit),
    };
  });

  return { overall, categoryRows };
}

/**
 * Builds a 6-month Income vs Expense comparison series for the grouped BarChart.
 */
export function buildMonthlyCashflowSeries(
  transactions,
  monthsCount = 6,
  referenceDate = new Date()
) {
  const buckets = new Map();
  const baseYear = referenceDate.getFullYear();
  const baseMonth = referenceDate.getMonth();

  for (let i = monthsCount - 1; i >= 0; i -= 1) {
    const d = new Date(baseYear, baseMonth - i, 1);
    const monthKey = toLocalDateKey(d).slice(0, 7);
    const label = d.toLocaleDateString('en-IN', { month: 'short' });
    buckets.set(monthKey, {
      monthKey,
      label,
      income: 0,
      expense: 0,
      net: 0,
      savingsRate: 0,
    });
  }

  for (const tx of transactions) {
    if (!tx.date) continue;
    const monthKey = tx.date.slice(0, 7);
    const bucket = buckets.get(monthKey);
    if (!bucket) continue;
    const amt = Number(tx.amount) || 0;
    if (tx.type === 'income') bucket.income += amt;
    else bucket.expense += amt;
  }

  return Array.from(buckets.values()).map((b) => {
    const net = b.income - b.expense;
    const savingsRate = b.income > 0 ? Math.round((net / b.income) * 100) : 0;
    return { ...b, net, savingsRate };
  });
}

const MODE_COLORS = {
  upi: '#10B981',
  card: '#6366F1',
  cash: '#F59E0B',
};

/**
 * Computes current month expense distribution across Payment Modes (UPI, Card, Cash).
 */
export function buildPaymentModeBreakdown(transactions, referenceDate = new Date()) {
  const monthPrefix = toLocalDateKey(referenceDate).slice(0, 7);
  const totals = new Map(PAYMENT_MODES.map((m) => [m.id, { amount: 0, count: 0 }]));

  for (const tx of transactions) {
    if (tx.type === 'income') continue;
    if (!tx.date?.startsWith(monthPrefix)) continue;
    const modeId = totals.has(tx.paymentMode) ? tx.paymentMode : 'upi';
    const curr = totals.get(modeId);
    curr.amount += Number(tx.amount) || 0;
    curr.count += 1;
  }

  const total = Array.from(totals.values()).reduce((sum, v) => sum + v.amount, 0);

  const modes = PAYMENT_MODES.map((m) => {
    const entry = totals.get(m.id);
    return {
      id: m.id,
      label: m.label,
      icon: m.icon,
      color: MODE_COLORS[m.id] || '#94A3B8',
      amount: entry.amount,
      count: entry.count,
      percentage: total > 0 ? (entry.amount / total) * 100 : 0,
    };
  }).sort((a, b) => b.amount - a.amount);

  return { total, modes };
}

/**
 * Computes day-of-week (Mon-Sun) expense totals across the last 30 days.
 */
export function buildWeekdaySpendSeries(transactions, referenceDate = new Date()) {
  const todayKey = toLocalDateKey(referenceDate);
  const cutoffKey = addDays(todayKey, -29);
  const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const totals = Array(7).fill(0);
  const counts = Array(7).fill(0);

  for (const tx of transactions) {
    if (tx.type === 'income') continue;
    if (!tx.date || tx.date < cutoffKey || tx.date > todayKey) continue;
    const d = parseLocalDate(tx.date);
    // JS getDay(): 0 = Sun -> map to Mon=0..Sun=6
    const idx = (d.getDay() + 6) % 7;
    totals[idx] += Number(tx.amount) || 0;
    counts[idx] += 1;
  }

  const maxAmount = Math.max(...totals);

  return labels.map((label, idx) => ({
    day: label,
    amount: totals[idx],
    count: counts[idx],
    isPeak: maxAmount > 0 && totals[idx] === maxAmount,
  }));
}
