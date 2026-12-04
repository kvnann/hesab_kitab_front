import type { Transaction } from '../api/types';

export type AmountMode = 'cash' | 'ledger';

export function transactionSignedAmount(
  transaction: Transaction,
  mode: AmountMode = 'cash',
): number {
  if (mode === 'cash' && transaction.cashAppliedAmount !== null) {
    return transaction.cashAppliedAmount;
  }

  if (transaction.source === 'wagon') {
    if (transaction.wagonSide === 'buy') return -transaction.amount;
    if (transaction.wagonSide === 'sell' || transaction.wagonSide === 'customs') {
      return transaction.amount;
    }
    return transaction.type === 'income' ? -transaction.amount : transaction.amount;
  }

  if (mode === 'ledger') {
    return transaction.balanceAppliedAmount ?? 0;
  }

  return transaction.type === 'expense' ? -transaction.amount : transaction.amount;
}
