import {
  Account,
  RegisteredUserRecord,
  RecurringRule,
  SavingsGoal,
  StoredBackupData,
  Transaction,
  UserAccount,
} from '../types/finance.ts';
import { generateId, generateSalt, hashPassword, sanitizeCsvCell, validateBackupJson } from './security.ts';
import { getSriLankaDate } from './finance.ts';

const CURRENT_USER_KEY = 'my_finance_active_user';
const USERS_LIST_KEY = 'my_finance_users_db';
const SHEET_RECORDS_KEY = 'my_finance_registered_sheet';
const accountSetupKey = (userId: string) => `my_finance_account_setup_done_${userId}`;

// Default initial accounts for any user
export function getDefaultAccounts(userId: string): Account[] {
  return [
    {
      id: `acc-cash-${userId}`,
      userId,
      name: 'මුදල් පසුම්බිය (Cash)',
      type: 'cash',
      balance: 15400,
      color: '#10b981',
      icon: 'Banknote',
      isDefault: true,
    },
    {
      id: `acc-bank-${userId}`,
      userId,
      name: 'බැංකු ගිණුම (Bank)',
      type: 'bank',
      balance: 55000,
      color: '#3b82f6',
      icon: 'Building2',
      isDefault: false,
    },
    {
      id: `acc-wallet-${userId}`,
      userId,
      name: 'e-Wallet (FriMi / eZ Cash)',
      type: 'wallet',
      balance: 3100,
      color: '#8b5cf6',
      icon: 'Smartphone',
      isDefault: false,
    },
  ];
}

export function getEmptyDefaultAccounts(userId: string): Account[] {
  return getDefaultAccounts(userId).map((account) => ({ ...account, balance: 0 }));
}

// Default savings goals
export function getDefaultGoals(userId: string): SavingsGoal[] {
  return [
    {
      id: `goal-1-${userId}`,
      userId,
      title: 'හදිසි අරමුදල (Emergency Fund)',
      targetAmount: 150000,
      currentAmount: 65000,
      targetDate: '2026-12-31',
      color: '#10b981',
      createdAt: Date.now() - 30 * 86400000,
    },
    {
      id: `goal-2-${userId}`,
      userId,
      title: 'නව පරිගණකය (Laptop)',
      targetAmount: 220000,
      currentAmount: 95000,
      targetDate: '2027-04-30',
      color: '#6366f1',
      createdAt: Date.now() - 15 * 86400000,
    },
  ];
}

// Default recurring transactions
export function getDefaultRecurringRules(userId: string): RecurringRule[] {
  return [
    {
      id: `rec-1-${userId}`,
      userId,
      type: 'income',
      amount: 85000,
      category: 'salary',
      description: 'මාසික රැකියා වැටුප',
      paymentMethod: 'online',
      accountId: `acc-bank-${userId}`,
      frequency: 'monthly',
      nextDueDate: '2026-12-01',
      active: true,
    },
    {
      id: `rec-2-${userId}`,
      userId,
      type: 'expense',
      amount: 3500,
      category: 'bills',
      description: 'අන්තර්ජාල හා දුරකථන බිල්පත (SLT / Dialog)',
      paymentMethod: 'online',
      accountId: `acc-bank-${userId}`,
      frequency: 'monthly',
      nextDueDate: '2026-12-05',
      active: true,
    },
  ];
}

// Initial demo transactions for Kasun / Hansa
export function getInitialDemoTransactions(userId: string): Transaction[] {
  const accounts = getDefaultAccounts(userId);
  const cashAcc = accounts[0].id;
  const bankAcc = accounts[1].id;
  const walletAcc = accounts[2].id;

  const today = new Date();
  const formatD = (offsetDays: number) => {
    const d = new Date(today);
    d.setDate(today.getDate() - offsetDays);
    return getSriLankaDate(d);
  };

  return [
    {
      id: generateId('tx'),
      userId,
      type: 'income',
      amount: 85000,
      category: 'salary',
      description: 'මාසික රැකියා වැටුප',
      date: formatD(6),
      paymentMethod: 'online',
      accountId: bankAcc,
      createdAt: Date.now() - 6 * 86400000,
    },
    {
      id: generateId('tx'),
      userId,
      type: 'expense',
      amount: 4500,
      category: 'classes',
      description: 'උසස් පෙළ සංයුක්ත ගණිතය පංති ගාස්තු',
      date: formatD(5),
      paymentMethod: 'cash',
      accountId: cashAcc,
      createdAt: Date.now() - 5 * 86400000,
    },
    {
      id: generateId('tx'),
      userId,
      type: 'expense',
      amount: 1200,
      category: 'travel',
      description: 'දුම්රිය වාර ප්‍රවේශපත්‍රය සහ බස් ගාස්තු',
      date: formatD(4),
      paymentMethod: 'cash',
      accountId: cashAcc,
      createdAt: Date.now() - 4 * 86400000,
    },
    {
      id: generateId('tx'),
      userId,
      type: 'expense',
      amount: 850,
      category: 'food',
      description: 'දහවල් බත් පාර්සලය සහ තේ',
      date: formatD(3),
      paymentMethod: 'cash',
      accountId: cashAcc,
      createdAt: Date.now() - 3 * 86400000,
    },
    {
      id: generateId('tx'),
      userId,
      type: 'expense',
      amount: 3200,
      category: 'classes',
      description: 'විද්‍යා පංති ගාස්තු සහ නිබන්ධන',
      date: formatD(2),
      paymentMethod: 'online',
      accountId: bankAcc,
      createdAt: Date.now() - 2 * 86400000,
    },
    {
      id: generateId('tx'),
      userId,
      type: 'expense',
      amount: 650,
      category: 'travel',
      description: 'PickMe ත්‍රිරෝද රථ ගාස්තු',
      date: formatD(1),
      paymentMethod: 'online',
      accountId: walletAcc,
      createdAt: Date.now() - 1 * 86400000,
    },
    {
      id: generateId('tx'),
      userId,
      type: 'expense',
      amount: 1100,
      category: 'food',
      description: 'රාත්‍රී ආහාර සහ කෙටි කෑම',
      date: formatD(0),
      paymentMethod: 'cash',
      accountId: cashAcc,
      createdAt: Date.now(),
    },
    // October demo records
    {
      id: generateId('tx'),
      userId,
      type: 'income',
      amount: 80000,
      category: 'salary',
      description: 'ඔක්තෝබර් මාසික වැටුප',
      date: '2026-10-01',
      paymentMethod: 'online',
      accountId: bankAcc,
      createdAt: Date.now() - 38 * 86400000,
    },
    {
      id: generateId('tx'),
      userId,
      type: 'expense',
      amount: 18500,
      category: 'classes',
      description: 'ඔක්තෝබර් පංති ගාස්තු හා පොත්පත්',
      date: '2026-10-10',
      paymentMethod: 'cash',
      accountId: cashAcc,
      createdAt: Date.now() - 29 * 86400000,
    },
    {
      id: generateId('tx'),
      userId,
      type: 'expense',
      amount: 14200,
      category: 'food',
      description: 'ඔක්තෝබර් කෑම හා සිල්ලර බඩු',
      date: '2026-10-18',
      paymentMethod: 'card',
      accountId: bankAcc,
      createdAt: Date.now() - 21 * 86400000,
    },
    {
      id: generateId('tx'),
      userId,
      type: 'expense',
      amount: 8900,
      category: 'travel',
      description: 'ඔක්තෝබර් ප්‍රවාහන හා ඉන්ධන',
      date: '2026-10-25',
      paymentMethod: 'cash',
      accountId: cashAcc,
      createdAt: Date.now() - 14 * 86400000,
    },
  ];
}

// Stored users with salts & hashed passwords
const DEFAULT_USERS_BOOTSTRAP = [
  {
    user: {
      id: 'usr-kasun',
      name: 'කසුන් පෙරේරා',
      email: 'kasun@example.com',
      registeredAt: '2026-11-01T08:30:00.000Z',
      monthlyBudgetLimit: 45000,
      authProvider: 'demo' as const,
      categoryBudgets: {
        food: 15000,
        travel: 10000,
        classes: 12000,
        bills: 8000,
      },
    },
    salt: 'salt-kasun-1234',
    // Pre-hashed for "password123"
    passwordHash: 'kasun-demo-hashed-pw',
  },
  {
    user: {
      id: 'usr-hansa',
      name: 'හංස මිහිරංග',
      email: 'hansamihiranga940@gmail.com',
      registeredAt: '2026-11-05T14:15:00.000Z',
      monthlyBudgetLimit: 50000,
      authProvider: 'demo' as const,
      categoryBudgets: {
        food: 20000,
        travel: 12000,
        classes: 10000,
        bills: 8000,
      },
    },
    salt: 'salt-hansa-5678',
    passwordHash: 'hansa-demo-hashed-pw',
  },
];

export function getStoredUsers(): { user: UserAccount; passwordHash?: string; salt?: string }[] {
  try {
    const raw = localStorage.getItem(USERS_LIST_KEY);
    if (!raw) {
      localStorage.setItem(USERS_LIST_KEY, JSON.stringify(DEFAULT_USERS_BOOTSTRAP));
      return DEFAULT_USERS_BOOTSTRAP;
    }
    const stored = JSON.parse(raw) as Array<{ user: UserAccount & { plainPassword?: string; passwordHash?: string; salt?: string }; passwordHash?: string; salt?: string }>;
    const sanitized = stored.map((entry) => {
      const { plainPassword: _plainPassword, passwordHash: legacyHash, salt: legacySalt, ...safeUser } = entry.user;
      return { user: safeUser as UserAccount, passwordHash: entry.passwordHash || legacyHash || '', salt: entry.salt || legacySalt || '' };
    });
    if (JSON.stringify(sanitized) !== raw) localStorage.setItem(USERS_LIST_KEY, JSON.stringify(sanitized));
    return sanitized;
  } catch {
    return DEFAULT_USERS_BOOTSTRAP;
  }
}

export function saveStoredUsers(users: { user: UserAccount; passwordHash?: string; salt?: string }[]) {
  try {
    localStorage.setItem(USERS_LIST_KEY, JSON.stringify(users));
  } catch (err) {
    console.error('Failed to save users', err);
  }
}

/** Move a legacy local-only account's records under its Firebase UID after first successful sign-in. */
export function migrateLocalUserId(oldUserId: string, newUserId: string): void {
  if (!oldUserId || !newUserId || oldUserId === newUserId) return;
  const prefixes = [
    'my_finance_accounts_',
    'my_finance_transactions_',
    'my_finance_goals_',
    'my_finance_recurring_',
    'my_finance_account_setup_done_',
  ];
  try {
    for (const prefix of prefixes) {
      const oldKey = `${prefix}${oldUserId}`;
      const value = localStorage.getItem(oldKey);
      if (value === null) continue;
      const newKey = `${prefix}${newUserId}`;
      if (prefix === 'my_finance_account_setup_done_') {
        localStorage.setItem(newKey, value);
      } else {
        const records = JSON.parse(value) as Array<{ userId?: string }>;
        localStorage.setItem(newKey, JSON.stringify(records.map((record) => ({ ...record, userId: newUserId }))));
      }
      localStorage.removeItem(oldKey);
    }
  } catch (error) {
    console.warn('Could not migrate every local record to Firebase account ID.', error);
  }
}

export function getActiveUser(): UserAccount | null {
  try {
    const raw = localStorage.getItem(CURRENT_USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UserAccount & { plainPassword?: string; passwordHash?: string; salt?: string };
    const { plainPassword: _plainPassword, passwordHash: _passwordHash, salt: _salt, ...safeUser } = parsed;
    if (Object.keys(parsed).some((key) => ['plainPassword', 'passwordHash', 'salt'].includes(key))) {
      localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(safeUser));
    }
    return safeUser as UserAccount;
  } catch {
    return null;
  }
}

export function setActiveUser(user: UserAccount | null) {
  try {
    if (user) {
      const { plainPassword: _plainPassword, passwordHash: _passwordHash, salt: _salt, ...safeUser } = user as UserAccount & { plainPassword?: string; passwordHash?: string; salt?: string };
      localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(safeUser));
      updateUserInSheet(safeUser.email, safeUser.name);
    } else {
      localStorage.removeItem(CURRENT_USER_KEY);
    }
  } catch (err) {
    console.error('Failed to set active user', err);
  }
}

// Registered users sheet
export function getRegisteredUsersSheet(): RegisteredUserRecord[] {
  try {
    const raw = localStorage.getItem(SHEET_RECORDS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}

  const initialRecords: RegisteredUserRecord[] = DEFAULT_USERS_BOOTSTRAP.map((item, idx) => ({
    id: item.user.id,
    name: item.user.name,
    email: item.user.email,
    registeredDate: new Date(item.user.registeredAt).toLocaleDateString('si-LK', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }),
    lastActive: idx === 1 ? 'මීට සුළු මොහොතකට පෙර' : 'ඊයේ',
    transactionCount: idx === 0 ? 7 : 4,
    status: 'ක්‍රියාකාරී',
  }));

  try {
    localStorage.setItem(SHEET_RECORDS_KEY, JSON.stringify(initialRecords));
  } catch {}
  return initialRecords;
}

export function addOrUpdateSheetRecord(user: UserAccount, count: number = 0) {
  const records = getRegisteredUsersSheet();
  const existingIdx = records.findIndex((r) => r.email.toLowerCase() === user.email.toLowerCase());
  const nowDisplay = new Date().toLocaleDateString('si-LK', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  if (existingIdx >= 0) {
    records[existingIdx] = {
      ...records[existingIdx],
      name: user.name,
      lastActive: 'දැන් (Online)',
      transactionCount: count > 0 ? count : records[existingIdx].transactionCount,
    };
  } else {
    records.unshift({
      id: user.id,
      name: user.name,
      email: user.email,
      registeredDate: nowDisplay,
      lastActive: 'දැන් (Online)',
      transactionCount: count,
      status: 'නව සාමාජික',
    });
  }

  try {
    localStorage.setItem(SHEET_RECORDS_KEY, JSON.stringify(records));
  } catch {}
}

export function updateUserInSheet(email: string, name?: string) {
  const records = getRegisteredUsersSheet();
  const idx = records.findIndex((r) => r.email.toLowerCase() === email.toLowerCase());
  if (idx >= 0) {
    records[idx].lastActive = 'දැන් (Online)';
    if (name) records[idx].name = name;
    try {
      localStorage.setItem(SHEET_RECORDS_KEY, JSON.stringify(records));
    } catch {}
  }
}

// Accounts per user
export function getUserAccounts(userId: string): Account[] {
  const key = `my_finance_accounts_${userId}`;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function hasCompletedAccountSetup(userId: string): boolean {
  try {
    return localStorage.getItem(accountSetupKey(userId)) === 'true'
      || localStorage.getItem(`my_finance_accounts_${userId}`) !== null;
  } catch {
    return false;
  }
}

export function completeAccountSetup(userId: string): void {
  try {
    localStorage.setItem(accountSetupKey(userId), 'true');
  } catch (err) {
    console.error('Failed to save account setup status', err);
  }
}

export function saveUserAccounts(userId: string, accounts: Account[]) {
  const key = `my_finance_accounts_${userId}`;
  try {
    localStorage.setItem(key, JSON.stringify(accounts));
  } catch (err) {
    console.error('Failed to save accounts', err);
  }
}

// Transactions per user
export function getUserTransactions(userId: string): Transaction[] {
  const key = `my_finance_transactions_${userId}`;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      // Only Kasun & Hansa get demo transactions out of the box
      if (userId === 'usr-kasun' || userId === 'usr-hansa') {
        const initial = getInitialDemoTransactions(userId);
        localStorage.setItem(key, JSON.stringify(initial));
        return initial;
      }
      return [];
    }
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function saveUserTransactions(userId: string, txs: Transaction[]) {
  const key = `my_finance_transactions_${userId}`;
  try {
    localStorage.setItem(key, JSON.stringify(txs));
    const active = getActiveUser();
    if (active && active.id === userId) {
      addOrUpdateSheetRecord(active, txs.length);
    }
  } catch (err) {
    console.error('Failed to save transactions', err);
  }
}

// Goals per user
export function getUserGoals(userId: string): SavingsGoal[] {
  const key = `my_finance_goals_${userId}`;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      const def = userId === 'usr-kasun' || userId === 'usr-hansa' ? getDefaultGoals(userId) : [];
      localStorage.setItem(key, JSON.stringify(def));
      return def;
    }
    return JSON.parse(raw);
  } catch {
    return userId === 'usr-kasun' || userId === 'usr-hansa' ? getDefaultGoals(userId) : [];
  }
}

export function saveUserGoals(userId: string, goals: SavingsGoal[]) {
  const key = `my_finance_goals_${userId}`;
  try {
    localStorage.setItem(key, JSON.stringify(goals));
  } catch (err) {
    console.error('Failed to save goals', err);
  }
}

// Recurring Rules per user
export function getUserRecurringRules(userId: string): RecurringRule[] {
  const key = `my_finance_recurring_${userId}`;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      const def = userId === 'usr-kasun' || userId === 'usr-hansa' ? getDefaultRecurringRules(userId) : [];
      localStorage.setItem(key, JSON.stringify(def));
      return def;
    }
    return JSON.parse(raw);
  } catch {
    return userId === 'usr-kasun' || userId === 'usr-hansa' ? getDefaultRecurringRules(userId) : [];
  }
}

export function saveUserRecurringRules(userId: string, rules: RecurringRule[]) {
  const key = `my_finance_recurring_${userId}`;
  try {
    localStorage.setItem(key, JSON.stringify(rules));
  } catch (err) {
    console.error('Failed to save recurring rules', err);
  }
}

// Update budget limit
export function updateUserBudgetLimit(userId: string, limit: number, categoryBudgets?: Record<string, number>) {
  const users = getStoredUsers();
  const userIdx = users.findIndex((u) => u.user.id === userId);
  if (userIdx >= 0) {
    users[userIdx].user.monthlyBudgetLimit = limit;
    if (categoryBudgets) {
      users[userIdx].user.categoryBudgets = categoryBudgets;
    }
    saveStoredUsers(users);
  }

  const active = getActiveUser();
  if (active && active.id === userId) {
    active.monthlyBudgetLimit = limit;
    if (categoryBudgets) {
      active.categoryBudgets = categoryBudgets;
    }
    setActiveUser(active);
  }
}

// CSV export for transactions with Formula Injection Prevention and UTF-8 BOM
export function exportTransactionsToCsv(transactions: Transaction[], userName: string): string {
  const headers = [
    'Date',
    'Type',
    'Category',
    'Description',
    'Amount',
    'Payment Method',
    'Account ID',
  ];

  const rows = transactions.map((t) => [
    sanitizeCsvCell(t.date),
    sanitizeCsvCell(
      t.type === 'income' ? 'Income' : t.type === 'expense' ? 'Expense' : 'Transfer'
    ),
    sanitizeCsvCell(t.category),
    sanitizeCsvCell(t.description || ''),
    t.amount,
    sanitizeCsvCell(t.paymentMethod),
    sanitizeCsvCell(t.accountId),
  ]);

  // UTF-8 Byte Order Mark (\uFEFF) ensures Excel opens Sinhala Unicode without mojibake
  return '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
}

export function exportTransactionsForDateToCsv(transactions: Transaction[], userName: string, date: string): string {
  return exportTransactionsToCsv(transactions.filter((transaction) => transaction.date === date), userName);
}

// CSV export for registered users sheet
export function exportUsersSheetToCsv(records: RegisteredUserRecord[]): string {
  const headers = [
    'අංකය (No)',
    'නම (Name)',
    'විද්‍යුත් තැපෑල (Email)',
    'ලියාපදිංචි දිනය (Registered Date)',
    'අවසන් සක්‍රීය (Last Active)',
    'වාර්තා ගණන (Transactions)',
    'තත්ත්වය (Status)',
  ];
  const rows = records.map((r, i) => [
    i + 1,
    sanitizeCsvCell(r.name),
    sanitizeCsvCell(r.email),
    sanitizeCsvCell(r.registeredDate),
    sanitizeCsvCell(r.lastActive),
    r.transactionCount,
    sanitizeCsvCell(r.status),
  ]);

  return '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
}

// Full JSON Backup Export
export function exportFullBackupJson(userId: string): string {
  const active = getActiveUser();
  const user = active && active.id === userId ? active : { id: userId, name: 'User', email: '', registeredAt: new Date().toISOString() };
  const txs = getUserTransactions(userId);
  const accounts = getUserAccounts(userId);
  const goals = getUserGoals(userId);
  const recurring = getUserRecurringRules(userId);

  const backup: StoredBackupData = {
    version: 2,
    exportedAt: new Date().toISOString(),
    user,
    transactions: txs,
    accounts,
    savingsGoals: goals,
    recurringRules: recurring,
  };

  return JSON.stringify(backup, null, 2);
}

// Full JSON Backup Restore
export function importFullBackupJson(userId: string, jsonString: string): { success: boolean; message: string } {
  try {
    const parsed = JSON.parse(jsonString);
    const validation = validateBackupJson(parsed);
    if (!validation.valid || !validation.data) {
      return { success: false, message: validation.error || 'Invalid backup file.' };
    }

    const { transactions, accounts, savingsGoals, recurringRules, user } = validation.data;
    saveUserTransactions(userId, transactions);
    if (accounts && Array.isArray(accounts)) saveUserAccounts(userId, accounts);
    if (savingsGoals && Array.isArray(savingsGoals)) saveUserGoals(userId, savingsGoals);
    if (recurringRules && Array.isArray(recurringRules)) saveUserRecurringRules(userId, recurringRules);

    if (user?.monthlyBudgetLimit) {
      updateUserBudgetLimit(userId, user.monthlyBudgetLimit, user.categoryBudgets);
    }

    return { success: true, message: 'Backup restored successfully.' };
  } catch (err: any) {
    return { success: false, message: 'Could not read the backup file: ' + (err.message || '') };
  }
}
