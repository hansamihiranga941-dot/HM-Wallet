export type TransactionType = 'expense' | 'income' | 'transfer';

export type ExpenseCategory =
  | 'travel'
  | 'food'
  | 'classes'
  | 'shopping'
  | 'entertainment'
  | 'health'
  | 'bills'
  | 'other_expense';

export type IncomeCategory =
  | 'salary'
  | 'allowance'
  | 'freelance'
  | 'gift'
  | 'other_income';

export type CategoryId = ExpenseCategory | IncomeCategory | 'transfer';

export interface CategoryMeta {
  id: CategoryId;
  nameSi: string;
  nameEn: string;
  type: TransactionType;
  icon: string;
  color: string;
  bgDark: string;
}

export type PaymentMethod = 'cash' | 'card' | 'online';

export type AccountType = 'cash' | 'bank' | 'wallet';

export interface Account {
  id: string;
  userId: string;
  name: string;
  type: AccountType;
  balance: number;
  color: string;
  icon: string;
  isDefault?: boolean;
}

export interface Transaction {
  id: string;
  userId: string;
  type: TransactionType;
  amount: number;
  category: CategoryId;
  description: string;
  date: string; // YYYY-MM-DD in Asia/Colombo
  time?: string;
  paymentMethod: PaymentMethod;
  accountId: string;
  toAccountId?: string; // used when type === 'transfer'
  receiptUrl?: string; // optional receipt image base64 data url
  receiptDriveUrl?: string; // private Drive file link for the user's own spreadsheet exports
  isRecurring?: boolean;
  createdAt: number;
}

export interface SavingsGoal {
  id: string;
  userId: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string; // YYYY-MM-DD
  color: string;
  createdAt: number;
}

export interface CategoryBudget {
  categoryId: CategoryId;
  limitAmount: number;
}

export interface RecurringRule {
  id: string;
  userId: string;
  type: TransactionType;
  amount: number;
  category: CategoryId;
  description: string;
  paymentMethod: PaymentMethod;
  accountId: string;
  frequency: 'daily' | 'weekly' | 'monthly';
  /** Keeps a monthly payment on its chosen calendar day (clamped to month end when needed). */
  dayOfMonth?: number;
  nextDueDate: string;
  active: boolean;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  phoneNumber?: string;
  birthDate?: string; // DD/MM/YYYY
  age?: number;
  photoDataUrl?: string;
  registeredAt: string; // ISO string
  monthlyBudgetLimit?: number;
  monthlyIncomeLimit?: number;
  categoryBudgets?: Record<string, number>;
  currency?: string;
  language?: 'si' | 'en';
  theme?: 'dark' | 'light';
  timeZone?: string;
  googleSheetId?: string;
  googleSheetUrl?: string;
  authProvider?: 'password' | 'demo' | string;
  passwordHash?: string;
  salt?: string;
  reminderEnabled?: boolean;
  reminderTime?: string;
  appLockEnabled?: boolean;
  appBiometricsEnabled?: boolean;
}

export interface RegisteredUserRecord {
  id: string;
  name: string;
  email: string;
  registeredDate: string;
  lastActive: string;
  transactionCount: number;
  status: 'ක්‍රියාකාරී' | 'නව සාමාජික';
}

export interface CategoryBreakdown {
  category: CategoryId;
  nameSi: string;
  nameEn: string;
  icon: string;
  color: string;
  amount: number;
  percentage: number;
  count: number;
}

export interface MonthlySummary {
  totalIncome: number;
  totalExpense: number;
  balance: number;
  savingsRate: number; // can be negative if expenses exceed income
  isDeficit: boolean;
  transactionCount: number;
  selectedMonth?: string; // 'YYYY-MM' or 'all'
}

export interface BudgetProgress {
  percentage: number;
  remaining: number;
  isExceeded: boolean;
  status: 'safe' | 'warning' | 'danger';
}

export interface StoredBackupData {
  version: number;
  exportedAt: string;
  user: UserAccount;
  transactions: Transaction[];
  accounts: Account[];
  savingsGoals: SavingsGoal[];
  recurringRules: RecurringRule[];
}
