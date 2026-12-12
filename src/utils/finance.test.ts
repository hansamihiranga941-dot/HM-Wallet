import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatRupees,
  calculateSummary,
  calculateCategoryBreakdown,
  filterTransactions,
  calculateBudgetProgress,
  calculateMonthlyComparison,
  getSriLankaDate,
} from './finance.ts';
import type { Transaction } from '../types/finance.ts';
import { hashPassword, sanitizeCsvCell, validateBackupJson } from './security.ts';
import { exportTransactionsForDateToCsv, exportTransactionsToCsv } from './storage.ts';

const mockTransactions: Transaction[] = [
  {
    id: 'tx-1',
    userId: 'user-1',
    type: 'income',
    amount: 75000,
    category: 'salary',
    description: 'මාසික වැටුප',
    date: '2026-11-01',
    paymentMethod: 'online',
    accountId: 'acc-bank',
    createdAt: 1730419200000,
  },
  {
    id: 'tx-2',
    userId: 'user-1',
    type: 'expense',
    amount: 1200,
    category: 'travel',
    description: 'කොළඹ බස් ගාස්තු',
    date: '2026-11-02',
    paymentMethod: 'cash',
    accountId: 'acc-cash',
    createdAt: 1730505600000,
  },
  {
    id: 'tx-3',
    userId: 'user-1',
    type: 'expense',
    amount: 3500,
    category: 'classes',
    description: 'ඉංග්‍රීසි පංති ගාස්තු',
    date: '2026-11-03',
    paymentMethod: 'cash',
    accountId: 'acc-cash',
    createdAt: 1730592000000,
  },
  {
    id: 'tx-4',
    userId: 'user-1',
    type: 'expense',
    amount: 850,
    category: 'food',
    description: 'දහවල් කෑම',
    date: '2026-11-04',
    paymentMethod: 'cash',
    accountId: 'acc-cash',
    createdAt: 1730678400000,
  },
  {
    id: 'tx-5',
    userId: 'user-1',
    type: 'expense',
    amount: 1500,
    category: 'travel',
    description: 'PickMe ත්‍රීරෝද රථ ගාස්තු',
    date: '2026-11-05',
    paymentMethod: 'online',
    accountId: 'acc-wallet',
    createdAt: 1730764800000,
  },
  {
    id: 'tx-6',
    userId: 'user-1',
    type: 'transfer',
    amount: 5000,
    category: 'transfer',
    description: 'ATM මුදල් ලබාගැනීම',
    date: '2026-11-06',
    paymentMethod: 'cash',
    accountId: 'acc-bank',
    toAccountId: 'acc-cash',
    createdAt: 1730851200000,
  },
];

test('formatRupees formats currency correctly in Sri Lankan Rupees', () => {
  assert.equal(formatRupees(1500), 'රු. 1,500.00');
  assert.equal(formatRupees(0), 'රු. 0.00');
  assert.equal(formatRupees(75000.5, true), 'රු. 75,000.50');
  assert.equal(formatRupees(-250), '-රු. 250.00');
});

test('calculateSummary computes total income, expense, balance, and savings rate correctly without inflating transfers', () => {
  const summary = calculateSummary(mockTransactions);
  assert.equal(summary.totalIncome, 75000);
  // Total expenses: 1200 + 3500 + 850 + 1500 = 7050 (transfer tx-6 of 5000 is excluded!)
  assert.equal(summary.totalExpense, 7050);
  assert.equal(summary.balance, 67950);
  assert.equal(summary.transactionCount, 6);
  // Savings rate: ((75000 - 7050) / 75000) * 100 = 90.6% -> 91%
  assert.equal(summary.savingsRate, 91);
  assert.equal(summary.isDeficit, false);
});

test('calculateSummary reports true deficit when expenses exceed income (Fixing PDF Issue #8)', () => {
  const overspentTransactions: Transaction[] = [
    {
      id: 'tx-o1',
      userId: 'user-1',
      type: 'income',
      amount: 20000,
      category: 'salary',
      description: 'Part-time',
      date: '2026-11-01',
      paymentMethod: 'online',
      accountId: 'acc-bank',
      createdAt: 1730419200000,
    },
    {
      id: 'tx-o2',
      userId: 'user-1',
      type: 'expense',
      amount: 30000,
      category: 'bills',
      description: 'Rent',
      date: '2026-11-02',
      paymentMethod: 'cash',
      accountId: 'acc-cash',
      createdAt: 1730505600000,
    },
  ];

  const summary = calculateSummary(overspentTransactions);
  assert.equal(summary.balance, -10000);
  assert.equal(summary.isDeficit, true);
  // Savings rate is negative (-50%), NOT clamped to 0!
  assert.equal(summary.savingsRate, -50);
});

test('calculateCategoryBreakdown groups and sorts expense categories descending', () => {
  const breakdown = calculateCategoryBreakdown(mockTransactions, 'expense');
  assert.equal(breakdown.length, 3);
  assert.equal(breakdown[0].category, 'classes');
  assert.equal(breakdown[0].amount, 3500);
  assert.equal(breakdown[1].category, 'travel');
  assert.equal(breakdown[1].amount, 2700);
  assert.equal(breakdown[1].count, 2);
  assert.equal(breakdown[2].category, 'food');
  assert.equal(breakdown[2].amount, 850);
});

test('filterTransactions filters by type and search query correctly', () => {
  const expensesOnly = filterTransactions(mockTransactions, { type: 'expense' });
  assert.equal(expensesOnly.length, 4);

  const transfersOnly = filterTransactions(mockTransactions, { type: 'transfer' });
  assert.equal(transfersOnly.length, 1);
  assert.equal(transfersOnly[0].id, 'tx-6');

  const searchPickme = filterTransactions(mockTransactions, { search: 'PickMe' });
  assert.equal(searchPickme.length, 1);
  assert.equal(searchPickme[0].id, 'tx-5');
});

test('calculateBudgetProgress calculates limit percentage, remaining amount, and alert status', () => {
  const safeBudget = calculateBudgetProgress(5000, 20000);
  assert.equal(safeBudget.percentage, 25);
  assert.equal(safeBudget.remaining, 15000);
  assert.equal(safeBudget.status, 'safe');
  assert.equal(safeBudget.isExceeded, false);

  const warningBudget = calculateBudgetProgress(16000, 20000);
  assert.equal(warningBudget.percentage, 80);
  assert.equal(warningBudget.status, 'warning');

  const exceededBudget = calculateBudgetProgress(25000, 20000);
  assert.equal(exceededBudget.status, 'danger');
  assert.equal(exceededBudget.isExceeded, true);
  assert.equal(exceededBudget.remaining, -5000);
});

test('sanitizeCsvCell prevents spreadsheet formula injection', () => {
  assert.equal(sanitizeCsvCell('=1+1'), `"'=1+1"`);
  assert.equal(sanitizeCsvCell('+cmd|'), `\"'+cmd|\"`);
  assert.equal(sanitizeCsvCell('@SUM(A1:A10)'), `"'@SUM(A1:A10)"`);
  assert.equal(sanitizeCsvCell('Normal text'), `"Normal text"`);
});

test('daily CSV export includes only transactions for the selected date', () => {
  const csv = exportTransactionsForDateToCsv(mockTransactions, 'Test User', '2026-11-01');
  assert.match(csv, /Date,Type,Category,Description,Amount,Payment Method,Account ID/);
  assert.match(csv, /2026-11-01/);
  assert.doesNotMatch(csv, /2026-11-02/);
});

test('transaction CSV keeps private Drive receipt links and marks locally attached receipts', () => {
  const csv = exportTransactionsToCsv([
    { ...mockTransactions[0], receiptUrl: 'data:image/jpeg;base64,abc', receiptDriveUrl: 'https://drive.google.com/file/d/private-id/view' },
    { ...mockTransactions[1], receiptUrl: 'data:image/jpeg;base64,xyz' },
  ], 'Test User');
  assert.match(csv, /https:\/\/drive\.google\.com\/file\/d\/private-id\/view/);
  assert.match(csv, /Attached; included in full PDF and JSON backup/);
});

test('hashPassword produces consistent hashed string for a given salt', async () => {
  const hash1 = await hashPassword('mySecretPass123', 'salt-abc');
  const hash2 = await hashPassword('mySecretPass123', 'salt-abc');
  const hashDifferent = await hashPassword('otherPass', 'salt-abc');

  assert.equal(hash1, hash2);
  assert.notEqual(hash1, hashDifferent);
  assert.ok(hash1.length >= 16);
});

test('validateBackupJson validates structured backup file', () => {
  const validBackup = {
    version: 2,
    transactions: mockTransactions,
  };
  assert.equal(validateBackupJson(validBackup).valid, true);

  const invalidBackup = { version: 2 };
  assert.equal(validateBackupJson(invalidBackup).valid, false);
});
