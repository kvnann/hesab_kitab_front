import { describe, expect, it } from 'vitest';
import {
  canSkip,
  createBody,
  dropOrphanContacts,
  fieldsFrom,
  nextStep,
  previousStep,
  stepsFor,
  updateBody,
  validateStep,
  validateWagon,
  wagonFigures,
  type WagonFields,
} from './model';

function fields(overrides: Partial<WagonFields> = {}): WagonFields {
  return { ...fieldsFrom(null, null), ...overrides };
}

const bought = { buyPrice: '200', buyVolume: '205,5' };
const sold = { sellPrice: '210', sellVolume: '200' };

describe('wagonFigures', () => {
  it('floors the buy total, rounds the sell total and subtracts customs', () => {
    const figures = wagonFigures(fields({ ...bought, ...sold, customs: '300' }));
    expect(figures.buyTotal).toBe(41100);
    expect(figures.sellTotal).toBe(42000);
    expect(figures.difference).toBe(600);
    expect(figures.hasBuySide && figures.hasSellSide).toBe(true);
  });
});

describe('steps', () => {
  it('asks one amount at a time and the contact only once a side is complete', () => {
    expect(stepsFor(fields())).toEqual(['number', 'buyPrice', 'sellPrice', 'extra', 'review']);
    expect(stepsFor(fields({ buyPrice: '200' }))).toEqual([
      'number',
      'buyPrice',
      'buyVolume',
      'sellPrice',
      'extra',
      'review',
    ]);
    expect(stepsFor(fields({ ...bought, ...sold }))).toEqual([
      'number',
      'buyPrice',
      'buyVolume',
      'seller',
      'sellPrice',
      'sellVolume',
      'buyer',
      'extra',
      'review',
    ]);
  });

  it('walks forward and back through the steps', () => {
    const f = fields(bought);
    expect(nextStep('buyPrice', f, false)).toBe('buyVolume');
    expect(nextStep('buyVolume', f, false)).toBe('seller');
    expect(nextStep('seller', f, false)).toBe('sellPrice');
    expect(nextStep('sellPrice', f, false)).toBe('extra');
    expect(previousStep('sellPrice', f)).toBe('seller');
    expect(previousStep('number', f)).toBeNull();
  });

  it('returns to the review after a correction, through the rest of that side', () => {
    const f = fields({ ...bought, ...sold });
    expect(nextStep('number', f, true)).toBe('review');
    expect(nextStep('buyPrice', f, true)).toBe('buyVolume');
    expect(nextStep('buyVolume', f, true)).toBe('seller');
    expect(nextStep('seller', f, true)).toBe('review');
    expect(nextStep('extra', f, true)).toBe('review');
  });
});

describe('validation', () => {
  it('checks each step', () => {
    expect(validateStep('number', fields())).toBe('numberRequired');
    expect(validateStep('buyPrice', fields())).toBeNull();
    expect(validateStep('buyPrice', fields({ buyPrice: 'abc' }))).toBe('amountInvalid');
    expect(validateStep('buyPrice', fields({ buyVolume: '5' }))).toBe('buyPairIncomplete');
    expect(validateStep('buyVolume', fields({ buyPrice: '200' }))).toBe('buyPairIncomplete');
    expect(validateStep('buyVolume', fields(bought))).toBeNull();
    expect(validateStep('sellPrice', fields())).toBe('sideRequired');
    expect(validateStep('sellPrice', fields(bought))).toBeNull();
    expect(validateStep('sellPrice', fields({ sellPrice: '210' }))).toBeNull();
    expect(validateStep('sellVolume', fields({ sellPrice: '210' }))).toBe('sellPairIncomplete');
    expect(validateStep('extra', fields({ customs: 'abc' }))).toBe('customsInvalid');
    expect(validateStep('extra', fields({ customs: '0' }))).toBeNull();
  });

  it('checks the whole form', () => {
    expect(validateWagon(fields({ name: '123', ...bought }))).toBeNull();
    expect(validateWagon(fields({ name: '123' }))).toBe('sideRequired');
    expect(validateWagon(fields({ name: '123', ...sold, boughtFrom: 'Etibar' }))).toBe(
      'buyIncomplete',
    );
  });
});

describe('request bodies', () => {
  it('builds a create body with trimmed names and no empty sides', () => {
    expect(
      createBody(
        fields({ name: '123 45 678', ...bought, boughtFrom: ' Etibar ', soldTo: 'Namiq' }),
        'id-1',
      ),
    ).toEqual({
      id: 'id-1',
      name: '123 45 678',
      buyVolume: 205.5,
      buyPrice: 200,
      boughtFrom: 'Etibar',
      sellVolume: undefined,
      sellPrice: undefined,
      soldTo: undefined,
      customsExpense: undefined,
      customsThroughCash: true,
      description: undefined,
    });
  });

  it('clears a removed side and bills only named contacts on update', () => {
    expect(updateBody(fields({ name: '1', ...sold, soldTo: 'Namiq', customs: '50' }))).toEqual({
      name: '1',
      buyVolume: null,
      buyPrice: null,
      boughtFrom: null,
      sellVolume: 200,
      sellPrice: 210,
      soldTo: 'Namiq',
      description: null,
      applyBuyToBalance: false,
      applySellToBalance: true,
      customsExpense: 50,
      customsThroughCash: true,
    });
  });
});

describe('skipping', () => {
  it('offers a skip only for an empty optional step', () => {
    expect(canSkip('number', fields())).toBe(false);
    expect(canSkip('buyPrice', fields())).toBe(true);
    expect(canSkip('buyPrice', fields({ buyPrice: '1' }))).toBe(false);
    expect(canSkip('buyVolume', fields({ buyPrice: '1' }))).toBe(false);
    expect(canSkip('sellPrice', fields())).toBe(false);
    expect(canSkip('sellPrice', fields(bought))).toBe(true);
    expect(canSkip('extra', fields({ description: 'x' }))).toBe(false);
  });

  it('forgets the contact of a side that was cleared', () => {
    expect(dropOrphanContacts('buyPrice', fields({ boughtFrom: 'Etibar' }))).toEqual({
      boughtFrom: '',
    });
    expect(dropOrphanContacts('buyVolume', fields({ ...bought, boughtFrom: 'Etibar' }))).toEqual(
      {},
    );
    expect(dropOrphanContacts('sellVolume', fields({ soldTo: 'Namiq' }))).toEqual({ soldTo: '' });
  });
});
