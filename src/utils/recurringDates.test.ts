import test from 'node:test';
import assert from 'node:assert/strict';
import { nextMonthlySalaryDate, nextRecurringDate } from './recurringDates.ts';

test('monthly salary uses the selected payday if it is still upcoming this month', () => {
  assert.equal(nextMonthlySalaryDate('2026-11-22', 25), '2026-11-25');
});

test('signup on payday schedules the salary for that same day', () => {
  assert.equal(nextMonthlySalaryDate('2026-11-25', 25), '2026-11-25');
});

test('a passed payday schedules the following month', () => {
  assert.equal(nextMonthlySalaryDate('2026-11-26', 25), '2026-12-25');
});

test('paydays beyond the month length clamp to month end and recover next month', () => {
  const rule = {
    id: 'salary-test', userId: 'user-test', type: 'income' as const, amount: 75000,
    category: 'salary' as const, description: 'Monthly salary', paymentMethod: 'online' as const,
    accountId: 'acc-bank-user-test', frequency: 'monthly' as const, dayOfMonth: 31,
    nextDueDate: '2026-01-31', active: true,
  };
  const february = nextRecurringDate(rule, rule.nextDueDate);
  assert.equal(february, '2026-02-28');
  assert.equal(nextRecurringDate(rule, february), '2026-03-31');
});

test('leap year payday clamps to the leap day', () => {
  assert.equal(nextMonthlySalaryDate('2028-02-01', 31), '2028-02-29');
});
