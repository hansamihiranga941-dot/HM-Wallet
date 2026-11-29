import type { Transaction } from '../types/finance.ts';

/** Keep local-only records when the authoritative server snapshot first arrives. */
export function mergeLocalTransactionsWithServer(
  localTransactions: Transaction[],
  serverTransactions: Transaction[]
): Transaction[] {
  const serverIds = new Set(serverTransactions.map((transaction) => transaction.id));
  const localOnly = localTransactions.filter((transaction) => !serverIds.has(transaction.id));
  return [...localOnly, ...serverTransactions];
}
