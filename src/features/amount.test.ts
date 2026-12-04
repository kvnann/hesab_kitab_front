import { describe, expect, it } from 'vitest';
import type { Contact, Transaction, Wagon } from '../api/types';
import { transactionSignedAmount } from './amount';

const etibar = { id: 'c1', name: 'Etibar' } as Contact;

const wagon = {
  id: 'w1',
  name: '676',
  boughtFromContactId: 'c1',
  soldToContactId: null,
} as Wagon;

function tx(overrides: Partial<Transaction>): Transaction {
  return {
    id: 't',
    type: 'expense',
    amount: 0,
    date: '2026-09-20',
    contact: etibar,
    wagon: null,
    description: null,
    affectsBalance: true,
    balanceAppliedAmount: null,
    affectsCash: false,
    cashAppliedAmount: null,
    source: 'manual',
    wagonSide: null,
    createdAt: '',
    updatedAt: '',
    ...overrides,
  } as Transaction;
}

describe('transactionSignedAmount', () => {
  const loan = tx({ type: 'expense', amount: 55678, balanceAppliedAmount: 55678 });
  const purchase = tx({
    type: 'income',
    amount: 15129,
    source: 'wagon',
    wagonSide: 'buy',
    affectsBalance: false,
    wagon,
    description: 'Mal alışı - 676',
  });

  it("sums to the contact's balance in ledger mode", () => {
    expect(transactionSignedAmount(loan, 'ledger')).toBe(55678);
    expect(transactionSignedAmount(purchase, 'ledger')).toBe(-15129);
    expect(
      transactionSignedAmount(loan, 'ledger') +
        transactionSignedAmount(purchase, 'ledger'),
    ).toBe(40549);
  });

  it('still reports cash direction in cash mode', () => {
    expect(transactionSignedAmount(loan, 'cash')).toBe(-55678);
    expect(transactionSignedAmount(tx({ type: 'income', amount: 2000 }))).toBe(2000);
  });

  it('signs a sale towards the buyer owing us more', () => {
    const sale = tx({
      type: 'expense',
      amount: 40000,
      source: 'wagon',
      wagonSide: 'sell',
      affectsBalance: false,
      wagon: { ...wagon, boughtFromContactId: null, soldToContactId: 'c1' } as Wagon,
    });
    expect(transactionSignedAmount(sale, 'ledger')).toBe(40000);
  });

  it('shows zero for a row that moved no balance', () => {
    const other = tx({ type: 'income', amount: 500, affectsBalance: false });
    expect(transactionSignedAmount(other, 'ledger')).toBe(0);
  });

  it('adds customs to whoever carries it, buyer or seller', () => {
    const customsOnSeller = tx({
      type: 'expense',
      amount: 500,
      source: 'wagon',
      wagonSide: 'customs',
      affectsBalance: false,
      wagon,
      description: 'Gömrük xərci - 676',
    });
    expect(transactionSignedAmount(customsOnSeller, 'ledger')).toBe(500);

    const customsOnBuyer = tx({
      type: 'expense',
      amount: 500,
      source: 'wagon',
      wagonSide: 'customs',
      affectsBalance: false,
      wagon: { ...wagon, boughtFromContactId: null, soldToContactId: 'c1' } as Wagon,
      description: 'Gömrük xərci - 676',
    });
    expect(transactionSignedAmount(customsOnBuyer, 'ledger')).toBe(500);
  });

  it('shows customs paid from Kassa as money going out', () => {
    const customs = tx({
      type: 'expense',
      amount: 300,
      source: 'wagon',
      wagonSide: 'customs',
      affectsBalance: false,
      affectsCash: true,
      cashAppliedAmount: -300,
      wagon,
      description: 'Gömrük xərci - 676',
    });
    expect(transactionSignedAmount(customs, 'cash')).toBe(-300);
  });

  it('uses the stored cash effect for every row that moved Kassa', () => {
    const sale = tx({
      type: 'expense',
      amount: 1000,
      source: 'wagon',
      wagonSide: 'sell',
      affectsCash: true,
      cashAppliedAmount: 1000,
      wagon,
    });
    expect(transactionSignedAmount(sale, 'cash')).toBe(1000);
    const cashOnly = tx({ type: 'income', amount: 50, affectsCash: true, cashAppliedAmount: 50 });
    expect(transactionSignedAmount(cashOnly, 'cash')).toBe(50);
  });

  it('reads an old purchase row, written before wagonSide existed, as negative', () => {
    const legacyPurchase = tx({
      type: 'other',
      amount: 28753.8,
      source: 'wagon',
      wagonSide: 'buy',
      affectsBalance: false,
      wagon,
      description: 'Mal alışı - 963 37 399',
    });
    expect(transactionSignedAmount(legacyPurchase, 'ledger')).toBe(-28753.8);
  });
});
