import { describe, expect, it } from 'vitest';
import { buyTotal, parseAmount, parsePositiveAmount, sellTotal } from './number';

describe('parseAmount', () => {
  it('accepts either decimal separator', () => {
    expect(parseAmount('200.5', 2)).toBe(200.5);
    expect(parseAmount('200,5', 2)).toBe(200.5);
    expect(parseAmount('0,07', 2)).toBe(0.07);
  });

  it('ignores spaces used for thousands', () => {
    expect(parseAmount('1 200,5', 2)).toBe(1200.5);
    expect(parseAmount('12 400', 2)).toBe(12400);
  });

  it('resolves both separators by taking the last one as decimal', () => {
    expect(parseAmount('1.234,5', 2)).toBe(1234.5);
    expect(parseAmount('1,234.5', 2)).toBe(1234.5);
  });

  it('rounds to what the column can hold instead of failing', () => {
    expect(parseAmount('200.555', 2)).toBe(200.56);
    expect(parseAmount('205.5555', 3)).toBe(205.556);
  });

  it('returns null for anything that is not a number', () => {
    expect(parseAmount('', 2)).toBeNull();
    expect(parseAmount('   ', 2)).toBeNull();
    expect(parseAmount('abc', 2)).toBeNull();
    expect(parseAmount('1,2,3', 2)).toBeNull();
  });
});

describe('parsePositiveAmount', () => {
  it('treats zero and negatives as not entered', () => {
    expect(parsePositiveAmount('0', 2)).toBeNull();
    expect(parsePositiveAmount('0,00', 2)).toBeNull();
    expect(parsePositiveAmount('-5', 2)).toBeNull();
    expect(parsePositiveAmount('5', 2)).toBe(5);
  });
});

describe('wagon totals', () => {
  it('floors the buy total after multiplying exactly', () => {
    expect(buyTotal(205.5, 3, 199.99, 2)).toBe(41097);
    expect(buyTotal(1.5, 3, 3, 2)).toBe(4);
    expect(buyTotal(0.9, 3, 0.9, 2)).toBe(0);
    expect(buyTotal(12.345, 3, 67.89, 2)).toBe(838);
  });

  it('rounds the sell total half-up after multiplying exactly', () => {
    expect(sellTotal(205.5, 3, 199.99, 2)).toBe(41098);
    expect(sellTotal(200.25, 3, 210.5, 2)).toBe(42153);
    expect(sellTotal(1.5, 3, 3, 2)).toBe(5);
    expect(sellTotal(0.9, 3, 0.9, 2)).toBe(1);
    expect(sellTotal(12.345, 3, 67.89, 2)).toBe(838);
    expect(sellTotal(205, 3, 200, 2)).toBe(41000);
  });
});
