import { addDays, toLocalDateKey } from '../utils/formatters';

const SAMPLE_TEMPLATES = [
  // Today
  { offset: 0, amount: 340, category: 'food', paymentMode: 'upi', note: 'Cold brew & avocado toast at Blue Tokai' },
  { offset: 0, amount: 185, category: 'travel', paymentMode: 'upi', note: 'Metro & auto commute' },
  // Yesterday
  { offset: -1, amount: 1290, category: 'food', paymentMode: 'card', note: 'Dinner with team at Burma Burma' },
  { offset: -1, amount: 649, category: 'subscriptions', paymentMode: 'card', note: 'Netflix 4K monthly plan' },
  { offset: -1, amount: 420, category: 'health', paymentMode: 'upi', note: 'Pharmacy vitamins & electrolyte pack' },
  // Recent 7 days
  { offset: -2, amount: 2450, category: 'shopping', paymentMode: 'card', note: 'Uniqlo linen shirt & socks' },
  { offset: -2, amount: 260, category: 'food', paymentMode: 'cash', note: 'Fresh fruits & coconut water' },
  { offset: -3, amount: 3480, category: 'bills', paymentMode: 'upi', note: 'BESCOM electricity bill' },
  { offset: -3, amount: 520, category: 'travel', paymentMode: 'upi', note: 'Uber ride to airport express' },
  { offset: -4, amount: 780, category: 'food', paymentMode: 'upi', note: 'Swiggy Instamart weekly groceries' },
  { offset: -4, amount: 1199, category: 'subscriptions', paymentMode: 'card', note: 'Claude Pro / cloud workspace add-on' },
  { offset: -5, amount: 1650, category: 'health', paymentMode: 'card', note: 'Cult.fit monthly gym renewal' },
  { offset: -5, amount: 310, category: 'other', paymentMode: 'cash', note: 'Courier & stationery supplies' },
  { offset: -6, amount: 940, category: 'food', paymentMode: 'upi', note: 'Weekend South Indian brunch' },
  { offset: -6, amount: 1450, category: 'travel', paymentMode: 'card', note: 'HPCL petrol refill' },
  // Earlier this month / 30d window
  { offset: -8, amount: 4200, category: 'bills', paymentMode: 'upi', note: 'ACT Fibernet & postpaid mobile bundle' },
  { offset: -9, amount: 1890, category: 'shopping', paymentMode: 'card', note: 'Mechanical keyboard desk mat & cable' },
  { offset: -10, amount: 615, category: 'food', paymentMode: 'upi', note: 'Zomato biryani & lassi' },
  { offset: -12, amount: 2100, category: 'travel', paymentMode: 'card', note: 'Intercity Vande Bharat ticket' },
  { offset: -14, amount: 850, category: 'health', paymentMode: 'upi', note: 'Dental checkup & scaling' },
  { offset: -16, amount: 3200, category: 'shopping', paymentMode: 'card', note: 'Running shoes (sale)' },
  { offset: -18, amount: 1120, category: 'food', paymentMode: 'upi', note: 'Specialty coffee beans 500g' },
  { offset: -20, amount: 499, category: 'subscriptions', paymentMode: 'upi', note: 'Spotify & YouTube Premium' },
  { offset: -22, amount: 2750, category: 'bills', paymentMode: 'upi', note: 'LPG cylinder & maintenance' },
  { offset: -25, amount: 740, category: 'other', paymentMode: 'cash', note: 'Gift wrapping & birthday card' },
  // Previous month comparison (~32-45 days ago)
  { offset: -31, amount: 1180, category: 'food', paymentMode: 'upi', note: 'Grocery restock' },
  { offset: -33, amount: 3600, category: 'bills', paymentMode: 'upi', note: 'Electricity & broadband' },
  { offset: -35, amount: 1950, category: 'travel', paymentMode: 'card', note: 'Cab & fuel' },
  { offset: -37, amount: 2800, category: 'shopping', paymentMode: 'card', note: 'Home organizers & lamps' },
  { offset: -39, amount: 890, category: 'food', paymentMode: 'upi', note: 'Friday dinner out' },
  { offset: -41, amount: 1200, category: 'health', paymentMode: 'upi', note: 'Eye checkup' },
  { offset: -43, amount: 649, category: 'subscriptions', paymentMode: 'card', note: 'Streaming bundle' },
  // Income (വരവ്) entries (last 45 days)
  { offset: -1, type: 'income', amount: 840, category: 'refund', paymentMode: 'upi', note: 'Flight cancellation cashback' },
  { offset: -5, type: 'income', amount: 12500, category: 'freelance', paymentMode: 'upi', note: 'UI design sprint milestone' },
  { offset: -15, type: 'income', amount: 65000, category: 'salary', paymentMode: 'card', note: 'Monthly salary credit' },
  { offset: -44, type: 'income', amount: 65000, category: 'salary', paymentMode: 'card', note: 'Previous month salary credit' },
  // 6-month historical summaries (for Monthly Cashflow comparison bar chart)
  { offset: -62, type: 'income', amount: 65000, category: 'salary', paymentMode: 'card', note: 'Monthly salary credit' },
  { offset: -65, amount: 18400, category: 'bills', paymentMode: 'upi', note: 'Rent, electricity & utilities' },
  { offset: -70, amount: 11200, category: 'food', paymentMode: 'upi', note: 'Monthly groceries & dining' },
  { offset: -75, amount: 6800, category: 'shopping', paymentMode: 'card', note: 'Festive apparel & gifts' },
  { offset: -93, type: 'income', amount: 62000, category: 'salary', paymentMode: 'card', note: 'Monthly salary credit' },
  { offset: -95, type: 'income', amount: 9000, category: 'freelance', paymentMode: 'upi', note: 'Landing page design' },
  { offset: -98, amount: 17500, category: 'bills', paymentMode: 'upi', note: 'Monthly utilities & rent' },
  { offset: -102, amount: 14600, category: 'travel', paymentMode: 'card', note: 'Weekend trip & flights' },
  { offset: -108, amount: 7400, category: 'food', paymentMode: 'upi', note: 'Dining & groceries' },
  { offset: -124, type: 'income', amount: 62000, category: 'salary', paymentMode: 'card', note: 'Monthly salary credit' },
  { offset: -128, amount: 16900, category: 'bills', paymentMode: 'upi', note: 'Utilities & broadband' },
  { offset: -132, amount: 9800, category: 'food', paymentMode: 'upi', note: 'Groceries & coffee' },
  { offset: -136, amount: 4500, category: 'health', paymentMode: 'card', note: 'Annual health checkup' },
  { offset: -154, type: 'income', amount: 60000, category: 'salary', paymentMode: 'card', note: 'Monthly salary credit' },
  { offset: -158, amount: 17200, category: 'bills', paymentMode: 'upi', note: 'Monthly rent & bills' },
  { offset: -162, amount: 12100, category: 'shopping', paymentMode: 'card', note: 'Home electronics' },
  { offset: -166, amount: 8900, category: 'food', paymentMode: 'upi', note: 'Food & dining' },
];

export function createSampleTransactions(referenceDate = new Date()) {
  const todayKey = toLocalDateKey(referenceDate);
  return SAMPLE_TEMPLATES.map((tpl, index) => {
    const dateKey = addDays(todayKey, tpl.offset);
    const ts = `${dateKey}T${String(9 + (index % 11)).padStart(2, '0')}:${String(
      (index * 17) % 60
    ).padStart(2, '0')}:00.000Z`;
    return {
      id: `sample_${index + 1}`,
      type: tpl.type === 'income' ? 'income' : 'expense',
      amount: tpl.amount,
      category: tpl.category,
      paymentMode: tpl.paymentMode,
      date: dateKey,
      note: tpl.note,
      createdAt: ts,
      updatedAt: ts,
    };
  });
}

export const SAMPLE_BUDGETS = {
  monthlyTotal: 42000,
  categories: {
    food: 6000,
    travel: 5000,
    bills: 11000,
    shopping: 7000,
    health: 3500,
    subscriptions: 2500,
    other: 2000,
  },
  updatedAt: new Date().toISOString(),
};

export function createSampleReceivables(referenceDate = new Date()) {
  const todayKey = toLocalDateKey(referenceDate);
  const nowIso = new Date().toISOString();
  return [
    {
      id: 'sample_due_1',
      personName: 'Rahul Menon',
      phone: '9847012345',
      amount: 1450,
      note: 'Dinner split at Paragon & cab fare',
      dueDate: addDays(todayKey, 2),
      status: 'pending',
      lastRemindedAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'sample_due_2',
      personName: 'Ananya Nair',
      phone: '9895054321',
      amount: 2800,
      note: 'Concert tickets booked together',
      dueDate: todayKey,
      status: 'pending',
      lastRemindedAt: addDays(todayKey, -2) + 'T11:30:00.000Z',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'sample_due_3',
      personName: 'Karthik Varma',
      phone: '9745098765',
      amount: 650,
      note: 'Turf football ground booking share',
      dueDate: addDays(todayKey, -3),
      status: 'settled',
      lastRemindedAt: addDays(todayKey, -4) + 'T16:00:00.000Z',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];
}
