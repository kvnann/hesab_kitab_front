import { describe, expect, it } from 'vitest';
import {
  amountTone,
  firstName,
  formatAmount,
  formatMoney,
  formatNumber,
  formatWagonNumber,
  initialOf,
  wagonNumberDigits,
} from './format';

describe('formatNumber', () => {
  it('groups thousands with spaces', () => {
    expect(formatNumber(12400)).toBe('12 400');
    expect(formatNumber(450)).toBe('450');
    expect(formatNumber(1234567)).toBe('1 234 567');
    expect(formatNumber(0)).toBe('0');
  });

  it('keeps two decimals with a comma when fractional', () => {
    expect(formatNumber(1234.5)).toBe('1 234,50');
    expect(formatNumber(-99.99)).toBe('99,99');
  });
});

describe('formatAmount', () => {
  it('matches the design strings', () => {
    expect(formatAmount(2000)).toBe('+2 000$');
    expect(formatAmount(-2000)).toBe('−2 000$');
    expect(formatAmount(0)).toBe('0$');
    expect(formatAmount(-450)).toBe('−450$');
  });

  it('can render unsigned positives', () => {
    expect(formatAmount(41000, { forceSign: false })).toBe('41 000$');
  });
});

describe('formatMoney', () => {
  it('renders unsigned money', () => {
    expect(formatMoney(41000)).toBe('41 000$');
    expect(formatMoney(40950)).toBe('40 950$');
  });
});

describe('amountTone', () => {
  it('classifies sign', () => {
    expect(amountTone(5)).toBe('income');
    expect(amountTone(-5)).toBe('expense');
    expect(amountTone(0)).toBe('neutral');
  });
});

describe('names', () => {
  it('extracts the greeting name and initials', () => {
    expect(firstName('Zülfəli Məmmədov')).toBe('Zülfəli');
    expect(initialOf('əli')).toBe('Ə');
    expect(initialOf('  Kənan')).toBe('K');
    expect(initialOf('Hacı Şahin')).toBe('HŞ');
    expect(initialOf('  rəhman   perm ')).toBe('RP');
    expect(initialOf('ilkin')).toBe('İ');
    expect(initialOf('Mərkəzi Bank Filialı')).toBe('MB');
    expect(initialOf('   ')).toBe('?');
  });
});

describe('formatWagonNumber', () => {
  it('groups digits as ddd dd ddd while typing', () => {
    expect(formatWagonNumber('9')).toBe('9');
    expect(formatWagonNumber('970')).toBe('970');
    expect(formatWagonNumber('9704')).toBe('970 4');
    expect(formatWagonNumber('97047')).toBe('970 47');
    expect(formatWagonNumber('970476')).toBe('970 47 6');
    expect(formatWagonNumber('97047690')).toBe('970 47 690');
  });

  it('leaves no trailing space, so backspace deletes a digit', () => {
    expect(formatWagonNumber('970 ')).toBe('970');
    expect(formatWagonNumber('970 47 ')).toBe('970 47');
  });

  it('accepts an already formatted or pasted value', () => {
    expect(formatWagonNumber('970 47 690')).toBe('970 47 690');
    expect(formatWagonNumber('970-47-690')).toBe('970 47 690');
  });

  it('drops anything that is not a digit and caps the length', () => {
    expect(formatWagonNumber('9a7b0')).toBe('970');
    expect(formatWagonNumber('1234567890123')).toBe('123 45 678');
    expect(formatWagonNumber('')).toBe('');
  });
});

describe('wagonNumberDigits', () => {
  it('ignores spacing when comparing numbers', () => {
    expect(wagonNumberDigits('970 47 690')).toBe('97047690');
    expect(wagonNumberDigits('676')).toBe('676');
  });
});
