import type {
  CategoryBreakdown,
  CategoryId,
  MonthlySummary,
  Transaction,
  TransactionType,
  BudgetProgress,
} from '../types/finance.ts';
import { CATEGORIES } from './categories.ts';
import { getCurrency } from './currency.ts';

const TIMEZONE_KEY = 'app_timezone';

export const SUPPORTED_TIMEZONES = [
  { value: 'Asia/Colombo', labelSi: 'ශ්‍රී ලංකාව (Asia/Colombo · UTC+05:30)', labelEn: 'Sri Lanka (Asia/Colombo · UTC+05:30)' },
  { value: 'Asia/Dubai', labelSi: 'ඩුබායි / මැදපෙරදිග (Asia/Dubai · UTC+04:00)', labelEn: 'Dubai (Asia/Dubai · UTC+04:00)' },
  { value: 'Asia/Singapore', labelSi: 'සිංගප්පූරුව (Asia/Singapore · UTC+08:00)', labelEn: 'Singapore (Asia/Singapore · UTC+08:00)' },
  { value: 'Asia/Tokyo', labelSi: 'ටෝකියෝ (Asia/Tokyo · UTC+09:00)', labelEn: 'Tokyo (Asia/Tokyo · UTC+09:00)' },
  { value: 'Europe/London', labelSi: 'ලන්ඩන් (Europe/London · UTC+00/01)', labelEn: 'London (Europe/London · UTC+00/01)' },
  { value: 'Europe/Paris', labelSi: 'පැරිස් (Europe/Paris · UTC+01/02)', labelEn: 'Paris (Europe/Paris · UTC+01/02)' },
  { value: 'America/New_York', labelSi: 'නිව්යෝක් (America/New_York · UTC-05/04)', labelEn: 'New York (America/New_York · UTC-05/04)' },
  { value: 'America/Los_Angeles', labelSi: 'ලොස් ඇන්ජලීස් (America/Los_Angeles · UTC-08/07)', labelEn: 'Los Angeles (America/Los_Angeles · UTC-08/07)' },
  { value: 'Australia/Sydney', labelSi: 'සිඩ්නි (Australia/Sydney · UTC+10/11)', labelEn: 'Sydney (Australia/Sydney · UTC+10/11)' },
  { value: 'UTC', labelSi: 'UTC (විශ්ව සම්මත වේලාව · UTC+00:00)', labelEn: 'UTC (Universal Coordinated Time · UTC+00:00)' },
];

export function getAppTimeZone(): string {
  try {
    const saved = localStorage.getItem(TIMEZONE_KEY);
    if (saved && saved.trim()) return saved.trim();
  } catch {}
  return 'Asia/Colombo';
}

export function setAppTimeZone(tz: string): void {
  try {
    localStorage.setItem(TIMEZONE_KEY, tz);
  } catch {}
}

/**
 * Get current date string in YYYY-MM-DD format based on active timezone.
 */
export function getSriLankaDate(date: Date = new Date(), tz?: string): string {
  const targetTz = tz || getAppTimeZone();
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: targetTz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    return formatter.format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

/**
 * Format currency into Sri Lankan Rupees (රු.)
 */
export function formatRupees(amount: number, showDecimals: boolean = true): string {
  const currency = getCurrency();
  if (currency !== 'LKR') {
    try {
      return new Intl.NumberFormat('en', {
        style: 'currency', currency,
        minimumFractionDigits: showDecimals ? 2 : 0,
        maximumFractionDigits: showDecimals ? 2 : 0,
      }).format(amount);
    } catch {}
  }
  const isNegative = amount < 0;
  const absAmount = Math.abs(amount);
  const formatted = absAmount.toLocaleString('en-US', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  });
  return `${isNegative ? '-' : ''}රු. ${formatted}`;
}

/**
 * Calculates summary for income, expenses, net balance, and savings rate.
 * - Excludes 'transfer' transactions so account movements don't distort totals.
 * - Fixes PDF Issue #8: Does NOT clamp negative savings rate to 0!
 *   Reflects true deficit when expenses exceed income.
 */
export function calculateSummary(transactions: Transaction[], selectedMonth?: string): MonthlySummary {
  let totalIncome = 0;
  let totalExpense = 0;
  let counted = 0;

  for (const t of transactions) {
    if (selectedMonth && selectedMonth !== 'all') {
      if (!t.date || !t.date.startsWith(selectedMonth)) {
        continue;
      }
    }

    if (t.type === 'income') {
      totalIncome += t.amount;
      counted++;
    } else if (t.type === 'expense') {
      totalExpense += t.amount;
      counted++;
    } else if (t.type === 'transfer') {
      // Transfers are recorded but not counted toward income/expense
      counted++;
    }
  }

  const balance = totalIncome - totalExpense;
  const isDeficit = totalExpense > totalIncome;
  let savingsRate = 0;

  if (totalIncome > 0) {
    savingsRate = Math.round(((totalIncome - totalExpense) / totalIncome) * 100);
  } else if (totalExpense > 0) {
    savingsRate = -100;
  }

  return {
    totalIncome,
    totalExpense,
    balance,
    savingsRate,
    isDeficit,
    transactionCount: counted,
    selectedMonth,
  };
}

/**
 * Computes breakdown by category with sums, percentages, and counts.
 */
export function calculateCategoryBreakdown(
  transactions: Transaction[],
  type: TransactionType = 'expense',
  selectedMonth?: string
): CategoryBreakdown[] {
  const filtered = transactions.filter((t) => {
    if (t.type !== type) return false;
    if (selectedMonth && selectedMonth !== 'all' && !t.date?.startsWith(selectedMonth)) {
      return false;
    }
    return true;
  });

  const total = filtered.reduce((acc, t) => acc + t.amount, 0);
  const map = new Map<CategoryId, { amount: number; count: number }>();

  for (const t of filtered) {
    const current = map.get(t.category) || { amount: 0, count: 0 };
    current.amount += t.amount;
    current.count += 1;
    map.set(t.category, current);
  }

  const result: CategoryBreakdown[] = [];

  for (const [catId, stats] of map.entries()) {
    const meta = CATEGORIES[catId];
    if (!meta) continue;

    const percentage = total > 0 ? Math.round((stats.amount / total) * 100) : 0;
    result.push({
      category: catId,
      nameSi: meta.nameSi,
      nameEn: meta.nameEn,
      icon: meta.icon,
      color: meta.color,
      amount: stats.amount,
      percentage,
      count: stats.count,
    });
  }

  // Sort descending by amount
  return result.sort((a, b) => b.amount - a.amount);
}

/**
 * Filter transactions by search query, category, date range, account, and type.
 */
export function filterTransactions(
  transactions: Transaction[],
  options: {
    type?: 'all' | 'expense' | 'income' | 'transfer';
    category?: CategoryId | 'all';
    search?: string;
    dateFilter?: 'all' | 'today' | 'week' | 'month' | 'last_month' | 'this_year' | string;
    accountId?: string | 'all';
    nowDate?: Date;
  }
): Transaction[] {
  const now = options.nowDate || new Date();
  const todayStr = getSriLankaDate(now);
  const currentMonthStr = todayStr.slice(0, 7); // YYYY-MM
  const currentYearStr = todayStr.slice(0, 4);  // YYYY

  // Start of week (Monday or Sunday - using Sunday as 0)
  const d = new Date(now);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Monday start
  const monday = new Date(d.setDate(diff));
  const mondayStr = getSriLankaDate(monday);

  // Previous month string
  const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonthStr = getSriLankaDate(lastMonthDate).slice(0, 7);

  return transactions.filter((t) => {
    // Type filter
    if (options.type && options.type !== 'all' && t.type !== options.type) {
      return false;
    }

    // Category filter
    if (options.category && options.category !== 'all' && t.category !== options.category) {
      return false;
    }

    // Account filter
    if (options.accountId && options.accountId !== 'all') {
      if (t.accountId !== options.accountId && t.toAccountId !== options.accountId) {
        return false;
      }
    }

    // Date range filter
    if (options.dateFilter === 'today' && t.date !== todayStr) {
      return false;
    }
    if (options.dateFilter === 'week' && t.date < mondayStr) {
      return false;
    }
    if (options.dateFilter === 'month' && !t.date?.startsWith(currentMonthStr)) {
      return false;
    }
    if (options.dateFilter === 'last_month' && !t.date?.startsWith(lastMonthStr)) {
      return false;
    }
    if (options.dateFilter === 'this_year' && !t.date?.startsWith(currentYearStr)) {
      return false;
    }
    // Specific month matching like '2026-11'
    if (
      options.dateFilter &&
      options.dateFilter !== 'all' &&
      options.dateFilter !== 'today' &&
      options.dateFilter !== 'week' &&
      options.dateFilter !== 'month' &&
      options.dateFilter !== 'last_month' &&
      options.dateFilter !== 'this_year'
    ) {
      if (!t.date?.startsWith(options.dateFilter)) {
        return false;
      }
    }

    // Search query filter
    if (options.search && options.search.trim() !== '') {
      const q = options.search.toLowerCase().trim();
      const meta = CATEGORIES[t.category];
      const matchDesc = t.description?.toLowerCase().includes(q);
      const matchAmount = t.amount.toString().includes(q);
      const matchSi = meta?.nameSi.toLowerCase().includes(q);
      const matchEn = meta?.nameEn.toLowerCase().includes(q);
      if (!matchDesc && !matchAmount && !matchSi && !matchEn) {
        return false;
      }
    }

    return true;
  });
}

/**
 * Groups transactions by date descending.
 */
export function groupTransactionsByDate(
  transactions: Transaction[]
): { date: string; displayLabel: string; items: Transaction[]; totalExpense: number; totalIncome: number }[] {
  const groups: Record<string, Transaction[]> = {};

  // Sort newest first
  const sorted = [...transactions].sort((a, b) => {
    if (b.date !== a.date) return (b.date || '').localeCompare(a.date || '');
    return b.createdAt - a.createdAt;
  });

  for (const t of sorted) {
    const d = t.date || 'unknown';
    if (!groups[d]) groups[d] = [];
    groups[d].push(t);
  }

  const todayStr = getSriLankaDate(new Date());
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = getSriLankaDate(yesterday);

  return Object.keys(groups).map((date) => {
    let displayLabel = date;
    if (date === todayStr) {
      displayLabel = 'අද (Today)';
    } else if (date === yesterdayStr) {
      displayLabel = 'ඊයේ (Yesterday)';
    }

    const items = groups[date];
    const totalExpense = items.filter((i) => i.type === 'expense').reduce((sum, i) => sum + i.amount, 0);
    const totalIncome = items.filter((i) => i.type === 'income').reduce((sum, i) => sum + i.amount, 0);

    return {
      date,
      displayLabel,
      items,
      totalExpense,
      totalIncome,
    };
  });
}

/**
 * Budget progress calculation
 * Supports exceeding 100% without clipping so over-budget warnings display accurately.
 */
export function calculateBudgetProgress(
  totalExpense: number,
  budgetLimit: number
): BudgetProgress {
  if (budgetLimit <= 0) {
    return {
      percentage: 0,
      remaining: 0,
      isExceeded: false,
      status: 'safe',
    };
  }

  const percentage = Math.round((totalExpense / budgetLimit) * 100);
  const remaining = budgetLimit - totalExpense;
  const isExceeded = remaining < 0;

  let status: 'safe' | 'warning' | 'danger' = 'safe';
  if (percentage >= 100 || isExceeded) {
    status = 'danger';
  } else if (percentage >= 75) {
    status = 'warning';
  }

  return {
    percentage,
    remaining,
    isExceeded,
    status,
  };
}

export interface MonthlyComparisonItem {
  monthKey: string; // '2026-11'
  labelSi: string;  // 'නොවැ'
  labelEn: string;  // 'Nov'
  income: number;
  expense: number;
  balance: number;
}

const SINHALA_MONTHS = [
  'ජන', 'පෙබ', 'මාර්තු', 'අප්‍රේල්', 'මැයි', 'ජූනි',
  'ජූලි', 'අගෝ', 'සැප්', 'ඔක්', 'නොවැ', 'දෙසැ'
];

const ENGLISH_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];

/**
 * Computes monthly comparison series for Income vs Expenses.
 */
export function calculateMonthlyComparison(
  transactions: Transaction[],
  monthsToShow: number = 6
): MonthlyComparisonItem[] {
  const map = new Map<string, { income: number; expense: number }>();

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth(); // 0-11

  // Pre-populate last N months in chronological order
  for (let i = monthsToShow - 1; i >= 0; i--) {
    const d = new Date(currentYear, currentMonth - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    map.set(key, { income: 0, expense: 0 });
  }

  // Aggregate transactions (excluding transfers)
  for (const t of transactions) {
    if (!t.date) continue;
    const key = t.date.slice(0, 7); // YYYY-MM
    const existing = map.get(key) || { income: 0, expense: 0 };
    if (t.type === 'income') {
      existing.income += t.amount;
    } else if (t.type === 'expense') {
      existing.expense += t.amount;
    }
    map.set(key, existing);
  }

  const sortedKeys = Array.from(map.keys()).sort();
  const keysToDisplay = sortedKeys.slice(-monthsToShow);

  return keysToDisplay.map((key) => {
    const [, mStr] = key.split('-');
    const mIdx = parseInt(mStr, 10) - 1;
    const data = map.get(key) || { income: 0, expense: 0 };
    const labelSi = SINHALA_MONTHS[mIdx] || mStr;
    const labelEn = ENGLISH_MONTHS[mIdx] || mStr;

    return {
      monthKey: key,
      labelSi,
      labelEn,
      income: data.income,
      expense: data.expense,
      balance: data.income - data.expense,
    };
  });
}

/**
 * Get distinct months present in transactions list.
 */
export function getAvailableMonths(transactions: Transaction[]): { key: string; labelSi: string; labelEn: string }[] {
  const set = new Set<string>();
  const currentMonth = getSriLankaDate().slice(0, 7);
  set.add(currentMonth);

  for (const t of transactions) {
    if (t.date && t.date.length >= 7) {
      set.add(t.date.slice(0, 7));
    }
  }

  return Array.from(set)
    .sort()
    .reverse()
    .map((key) => {
      const [year, mStr] = key.split('-');
      const mIdx = parseInt(mStr, 10) - 1;
      return {
        key,
        labelSi: `${year} ${SINHALA_MONTHS[mIdx] || mStr}`,
        labelEn: `${ENGLISH_MONTHS[mIdx] || mStr} ${year}`,
      };
    });
}
