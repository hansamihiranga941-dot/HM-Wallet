import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeLocalTransactionsWithServer } from './syncMerge.ts';
import type { Transaction } from '../types/finance.ts';

const tx = (id: string): Transaction => ({
  id,
  userId: 'user-a',
  type: 'expense',
  amount: 100,
  category: 'food',
  description: id,
  date: '2026-11-29',
  paymentMethod: 'cash',
  accountId: 'cash-a',
  createdAt: 1,
});

test('first server sync keeps locally saved transactions absent from cloud', () => {
  const merged = mergeLocalTransactionsWithServer([tx('local'), tx('same')], [tx('same'), tx('remote')]);
  assert.deepEqual(merged.map((item) => item.id), ['local', 'same', 'remote']);
});

test('an empty server snapshot keeps local records until they can sync', () => {
  assert.deepEqual(mergeLocalTransactionsWithServer([tx('offline-a'), tx('offline-b')], []).map((item) => item.id), ['offline-a', 'offline-b']);
});
