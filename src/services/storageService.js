import { DEFAULT_BUDGETS, DEFAULT_SETTINGS } from '../utils/constants';

const STORAGE_KEYS = {
  TRANSACTIONS: 'det_transactions_v1',
  RECEIVABLES: 'det_receivables_v1',
  BUDGETS: 'det_budgets_v1',
  SETTINGS: 'det_settings_v1',
  SCHEMA_VERSION: 'det_schema_version',
};

const CURRENT_SCHEMA_VERSION = '1';

function readJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch (err) {
    console.warn(`[storageService] Failed reading key "${key}":`, err);
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.error(`[storageService] Failed writing key "${key}":`, err);
    return false;
  }
}

export function generateId(prefix = 'txn') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Clean storage abstraction layer.
 * Swapping localStorage for Firebase or Supabase only requires updating this module.
 */
export const storageService = {
  init() {
    try {
      const version = window.localStorage.getItem(STORAGE_KEYS.SCHEMA_VERSION);
      if (!version) {
        window.localStorage.setItem(STORAGE_KEYS.SCHEMA_VERSION, CURRENT_SCHEMA_VERSION);
      }
    } catch {
      // Ignore storage initialization failures in restricted environments
    }
  },

  getTransactions() {
    const items = readJson(STORAGE_KEYS.TRANSACTIONS, []);
    return Array.isArray(items) ? items : [];
  },

  saveTransactions(transactions) {
    writeJson(STORAGE_KEYS.TRANSACTIONS, transactions);
    return transactions;
  },

  addTransaction(payload) {
    const now = new Date().toISOString();
    const record = {
      id: payload.id || generateId('txn'),
      type: payload.type === 'income' ? 'income' : 'expense',
      amount: Math.round(Number(payload.amount) * 100) / 100,
      category: payload.category || (payload.type === 'income' ? 'other_income' : 'other'),
      paymentMode: payload.paymentMode || 'upi',
      date: payload.date,
      note: (payload.note || '').trim(),
      createdAt: payload.createdAt || now,
      updatedAt: now,
    };
    const next = [record, ...this.getTransactions()];
    this.saveTransactions(next);
    return record;
  },

  updateTransaction(id, patch) {
    const existing = this.getTransactions();
    let updatedRecord = null;
    const next = existing.map((item) => {
      if (item.id !== id) return item;
      updatedRecord = {
        ...item,
        ...patch,
        amount:
          patch.amount !== undefined
            ? Math.round(Number(patch.amount) * 100) / 100
            : item.amount,
        note: patch.note !== undefined ? String(patch.note).trim() : item.note,
        updatedAt: new Date().toISOString(),
      };
      return updatedRecord;
    });
    this.saveTransactions(next);
    return updatedRecord;
  },

  deleteTransaction(id) {
    const existing = this.getTransactions();
    const removed = existing.find((item) => item.id === id) || null;
    const next = existing.filter((item) => item.id !== id);
    this.saveTransactions(next);
    return removed;
  },

  getBudgets() {
    const saved = readJson(STORAGE_KEYS.BUDGETS, null);
    if (!saved || typeof saved !== 'object') {
      return { ...DEFAULT_BUDGETS, categories: { ...DEFAULT_BUDGETS.categories } };
    }
    return {
      monthlyTotal: Number(saved.monthlyTotal ?? DEFAULT_BUDGETS.monthlyTotal),
      categories: {
        ...DEFAULT_BUDGETS.categories,
        ...(saved.categories || {}),
      },
      updatedAt: saved.updatedAt || DEFAULT_BUDGETS.updatedAt,
    };
  },

  saveBudgets(budgets) {
    const next = {
      ...budgets,
      updatedAt: new Date().toISOString(),
    };
    writeJson(STORAGE_KEYS.BUDGETS, next);
    return next;
  },

  getSettings() {
    const saved = readJson(STORAGE_KEYS.SETTINGS, null);
    if (!saved || typeof saved !== 'object') {
      return { ...DEFAULT_SETTINGS };
    }
    return {
      ...DEFAULT_SETTINGS,
      ...saved,
    };
  },

  saveSettings(settings) {
    writeJson(STORAGE_KEYS.SETTINGS, settings);
    return settings;
  },

  clearTransactions() {
    this.saveTransactions([]);
  },

  getReceivables() {
    const items = readJson(STORAGE_KEYS.RECEIVABLES, []);
    return Array.isArray(items) ? items : [];
  },

  saveReceivables(receivables) {
    writeJson(STORAGE_KEYS.RECEIVABLES, receivables);
    return receivables;
  },

  addReceivable(payload) {
    const now = new Date().toISOString();
    const record = {
      id: payload.id || generateId('due'),
      personName: String(payload.personName || '').trim(),
      phone: String(payload.phone || '').trim(),
      amount: Math.round(Number(payload.amount) * 100) / 100,
      note: String(payload.note || '').trim(),
      dueDate: payload.dueDate || '',
      status: payload.status || 'pending',
      lastRemindedAt: payload.lastRemindedAt || null,
      createdAt: payload.createdAt || now,
      updatedAt: now,
    };
    const next = [record, ...this.getReceivables()];
    this.saveReceivables(next);
    return record;
  },

  updateReceivable(id, patch) {
    const existing = this.getReceivables();
    let updatedRecord = null;
    const next = existing.map((item) => {
      if (item.id !== id) return item;
      updatedRecord = {
        ...item,
        ...patch,
        personName:
          patch.personName !== undefined ? String(patch.personName).trim() : item.personName,
        phone: patch.phone !== undefined ? String(patch.phone).trim() : item.phone,
        amount:
          patch.amount !== undefined
            ? Math.round(Number(patch.amount) * 100) / 100
            : item.amount,
        note: patch.note !== undefined ? String(patch.note).trim() : item.note,
        updatedAt: new Date().toISOString(),
      };
      return updatedRecord;
    });
    this.saveReceivables(next);
    return updatedRecord;
  },

  deleteReceivable(id) {
    const existing = this.getReceivables();
    const removed = existing.find((item) => item.id === id) || null;
    const next = existing.filter((item) => item.id !== id);
    this.saveReceivables(next);
    return removed;
  },

  clearAll() {
    try {
      window.localStorage.removeItem(STORAGE_KEYS.TRANSACTIONS);
      window.localStorage.removeItem(STORAGE_KEYS.RECEIVABLES);
      window.localStorage.removeItem(STORAGE_KEYS.BUDGETS);
      window.localStorage.removeItem(STORAGE_KEYS.SETTINGS);
    } catch {
      // Ignore
    }
  },
};
