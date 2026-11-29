import type { CategoryId, CategoryMeta, TransactionType } from '../types/finance.ts';

export const CATEGORIES: Record<CategoryId, CategoryMeta> = {
  // Expenses
  travel: {
    id: 'travel',
    nameSi: 'ගමන් වියදම්',
    nameEn: 'Travel & Transport',
    type: 'expense',
    icon: 'Car',
    color: '#38bdf8', // sky-400
    bgDark: 'rgba(56, 189, 248, 0.15)',
  },
  food: {
    id: 'food',
    nameSi: 'කෑම වියදම්',
    nameEn: 'Food & Dining',
    type: 'expense',
    icon: 'Utensils',
    color: '#fb923c', // orange-400
    bgDark: 'rgba(251, 146, 60, 0.15)',
  },
  classes: {
    id: 'classes',
    nameSi: 'පංති ගාස්තු',
    nameEn: 'Tuition & Classes',
    type: 'expense',
    icon: 'GraduationCap',
    color: '#a855f7', // purple-500
    bgDark: 'rgba(168, 85, 247, 0.15)',
  },
  shopping: {
    id: 'shopping',
    nameSi: 'සාප්පු සවාරි',
    nameEn: 'Shopping',
    type: 'expense',
    icon: 'ShoppingBag',
    color: '#ec4899', // pink-500
    bgDark: 'rgba(236, 72, 153, 0.15)',
  },
  entertainment: {
    id: 'entertainment',
    nameSi: 'විනෝදාස්වාදය',
    nameEn: 'Entertainment',
    type: 'expense',
    icon: 'Gamepad2',
    color: '#818cf8', // indigo-400
    bgDark: 'rgba(129, 140, 248, 0.15)',
  },
  health: {
    id: 'health',
    nameSi: 'සෞඛ්‍ය හා ඖෂධ',
    nameEn: 'Health & Medical',
    type: 'expense',
    icon: 'HeartPulse',
    color: '#f43f5e', // rose-500
    bgDark: 'rgba(244, 63, 94, 0.15)',
  },
  bills: {
    id: 'bills',
    nameSi: 'බිල්පත් හා උපයෝගීතා',
    nameEn: 'Bills & Utilities',
    type: 'expense',
    icon: 'Zap',
    color: '#eab308', // yellow-500
    bgDark: 'rgba(234, 179, 8, 0.15)',
  },
  other_expense: {
    id: 'other_expense',
    nameSi: 'වෙනත් වියදම්',
    nameEn: 'Other Expense',
    type: 'expense',
    icon: 'Package',
    color: '#94a3b8', // slate-400
    bgDark: 'rgba(148, 163, 184, 0.15)',
  },

  // Incomes
  salary: {
    id: 'salary',
    nameSi: 'වැටුප / රැකියාව',
    nameEn: 'Salary & Earnings',
    type: 'income',
    icon: 'Briefcase',
    color: '#10b981', // emerald-500
    bgDark: 'rgba(16, 185, 129, 0.15)',
  },
  allowance: {
    id: 'allowance',
    nameSi: 'දීමනා / ශිෂ්‍යත්ව',
    nameEn: 'Allowance / Pocket Money',
    type: 'income',
    icon: 'Coins',
    color: '#14b8a6', // teal-500
    bgDark: 'rgba(20, 184, 166, 0.15)',
  },
  freelance: {
    id: 'freelance',
    nameSi: 'අමතර ආදායම්',
    nameEn: 'Freelance & Side Gig',
    type: 'income',
    icon: 'Laptop',
    color: '#06b6d4', // cyan-500
    bgDark: 'rgba(6, 182, 212, 0.15)',
  },
  gift: {
    id: 'gift',
    nameSi: 'තෑගි මුදල්',
    nameEn: 'Gifts & Awards',
    type: 'income',
    icon: 'Gift',
    color: '#6366f1', // indigo-500
    bgDark: 'rgba(99, 102, 241, 0.15)',
  },
  other_income: {
    id: 'other_income',
    nameSi: 'වෙනත් ආදායම්',
    nameEn: 'Other Income',
    type: 'income',
    icon: 'Wallet',
    color: '#22c55e', // green-500
    bgDark: 'rgba(34, 197, 94, 0.15)',
  },

  // Transfer
  transfer: {
    id: 'transfer',
    nameSi: 'ගිණුම් හුවමාරුව',
    nameEn: 'Account Transfer',
    type: 'transfer',
    icon: 'ArrowLeftRight',
    color: '#8b5cf6', // violet-500
    bgDark: 'rgba(139, 92, 246, 0.15)',
  },
};

export const EXPENSE_CATEGORIES = Object.values(CATEGORIES).filter(
  (c) => c.type === 'expense'
);

export const INCOME_CATEGORIES = Object.values(CATEGORIES).filter(
  (c) => c.type === 'income'
);
