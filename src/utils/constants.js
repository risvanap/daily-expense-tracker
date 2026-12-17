import {
  Utensils,
  Car,
  Receipt,
  ShoppingBag,
  HeartPulse,
  Repeat,
  Layers,
  Smartphone,
  CreditCard,
  Banknote,
  Briefcase,
  Laptop,
  Store,
  RotateCcw,
  Gift,
  PlusCircle,
} from 'lucide-react';

export const CATEGORIES = [
  {
    id: 'food',
    label: 'Food',
    color: '#F97316',
    tint: 'rgba(249, 115, 22, 0.14)',
    icon: Utensils,
  },
  {
    id: 'travel',
    label: 'Travel',
    color: '#38BDF8',
    tint: 'rgba(56, 189, 248, 0.14)',
    icon: Car,
  },
  {
    id: 'bills',
    label: 'Bills',
    color: '#A855F7',
    tint: 'rgba(168, 85, 247, 0.14)',
    icon: Receipt,
  },
  {
    id: 'shopping',
    label: 'Shopping',
    color: '#EC4899',
    tint: 'rgba(236, 72, 153, 0.14)',
    icon: ShoppingBag,
  },
  {
    id: 'health',
    label: 'Health',
    color: '#10B981',
    tint: 'rgba(16, 185, 129, 0.14)',
    icon: HeartPulse,
  },
  {
    id: 'subscriptions',
    label: 'Subscriptions',
    color: '#6366F1',
    tint: 'rgba(99, 102, 241, 0.14)',
    icon: Repeat,
  },
  {
    id: 'other',
    label: 'Other',
    color: '#94A3B8',
    tint: 'rgba(148, 163, 184, 0.14)',
    icon: Layers,
  },
];

export const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

export const INCOME_CATEGORIES = [
  {
    id: 'salary',
    label: 'Salary',
    color: '#10B981',
    tint: 'rgba(16, 185, 129, 0.14)',
    icon: Briefcase,
  },
  {
    id: 'freelance',
    label: 'Freelance',
    color: '#6366F1',
    tint: 'rgba(99, 102, 241, 0.14)',
    icon: Laptop,
  },
  {
    id: 'business',
    label: 'Business',
    color: '#38BDF8',
    tint: 'rgba(56, 189, 248, 0.14)',
    icon: Store,
  },
  {
    id: 'refund',
    label: 'Refund',
    color: '#A855F7',
    tint: 'rgba(168, 85, 247, 0.14)',
    icon: RotateCcw,
  },
  {
    id: 'gift',
    label: 'Gift / Received',
    color: '#F59E0B',
    tint: 'rgba(245, 158, 11, 0.14)',
    icon: Gift,
  },
  {
    id: 'other_income',
    label: 'Other Income',
    color: '#94A3B8',
    tint: 'rgba(148, 163, 184, 0.14)',
    icon: PlusCircle,
  },
];

export const INCOME_CATEGORY_MAP = Object.fromEntries(
  INCOME_CATEGORIES.map((c) => [c.id, c])
);

export const ALL_CATEGORIES = [...CATEGORIES, ...INCOME_CATEGORIES];

export const ALL_CATEGORY_MAP = Object.fromEntries(
  ALL_CATEGORIES.map((c) => [c.id, c])
);

export const PAYMENT_MODES = [
  { id: 'upi', label: 'UPI', icon: Smartphone },
  { id: 'card', label: 'Card', icon: CreditCard },
  { id: 'cash', label: 'Cash', icon: Banknote },
];

export const PAYMENT_MODE_MAP = Object.fromEntries(PAYMENT_MODES.map((m) => [m.id, m]));

export const CURRENCIES = {
  INR: { code: 'INR', symbol: '₹', locale: 'en-IN', label: 'Indian Rupee (₹)', decimals: 2 },
  USD: { code: 'USD', symbol: '$', locale: 'en-US', label: 'US Dollar ($)', decimals: 2 },
  EUR: { code: 'EUR', symbol: '€', locale: 'de-DE', label: 'Euro (€)', decimals: 2 },
  GBP: { code: 'GBP', symbol: '£', locale: 'en-GB', label: 'British Pound (£)', decimals: 2 },
  JPY: { code: 'JPY', symbol: '¥', locale: 'ja-JP', label: 'Japanese Yen (¥)', decimals: 0 },
};

export const DEFAULT_BUDGETS = {
  monthlyTotal: 45000,
  categories: {
    food: 10000,
    travel: 6000,
    bills: 12000,
    shopping: 7000,
    health: 4000,
    subscriptions: 3000,
    other: 3000,
  },
  updatedAt: new Date().toISOString(),
};

export const DEFAULT_SETTINGS = {
  theme: 'dark',
  currency: 'INR',
  sampleDataLoaded: false,
  sidebarCollapsed: false,
  chartRange: '7d',
  upiId: '',
};

export const NAV_ITEMS = [
  { id: 'overview', label: 'Overview' },
  { id: 'ledger', label: 'Transactions' },
  { id: 'dues', label: 'Dues & Reminders' },
  { id: 'reports', label: 'Reports' },
  { id: 'budgets', label: 'Budgets' },
];
