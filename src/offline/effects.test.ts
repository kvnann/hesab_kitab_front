import { describe, expect, it } from 'vitest';
import type { Wagon } from '../api/types';
import {
  applyWagonDrafts,
  draftCashDelta,
  pendingCash,
  pendingForContact,
  wagonDraftProfit,
  type DraftPayload,
} from './effects';

const income = (amount: number, extra: object = {}): DraftPayload => ({
  kind: 'transaction',
  body: { type: 'income', amount, date: '2026-12-04', affectsBalance: true, ...extra },
});

const wagon = (id: string, overrides: Partial<Wagon> = {}): Wagon =>
  ({
    id,
    name: id,
    status: 'open',
    location: 'russia',
    locationDates: { russia: '2026-12-01' },
    ...overrides,
  }) as Wagon;

describe('offline draft effects', () => {
  it('moves cash only for cash transactions', () => {
    expect(draftCashDelta(income(100, { affectsCash: true }))).toBe(100);
    expect(draftCashDelta(income(100, { affectsCash: false }))).toBe(0);
    expect(
      draftCashDelta({
        kind: 'transaction',
        body: { type: 'expense', amount: 40.5, date: '2026-12-04', affectsCash: true },
      }),
    ).toBe(-40.5);
  });

  it('sums pending cash without float drift', () => {
    expect(
      pendingCash([income(0.1, { affectsCash: true }), income(0.2, { affectsCash: true })]),
    ).toBe(0.3);
  });

  it('mirrors the backend contact sign: received lowers what they owe us', () => {
    const drafts: DraftPayload[] = [
      income(100, { contactName: 'Əli' }),
      {
        kind: 'transaction',
        body: { type: 'expense', amount: 30, date: '2026-12-04', contactName: 'əli ' },
      },
    ];
    expect(pendingForContact(drafts, 'ƏLİ')).toBe(-70);
  });

  it('bills wagon contacts and takes customs from cash by default', () => {
    const draft: DraftPayload = {
      kind: 'wagon',
      body: {
        name: '123 45 678',
        buyVolume: 10,
        buyPrice: 50,
        boughtFrom: 'Seller',
        sellVolume: 10,
        sellPrice: 70,
        soldTo: 'Buyer',
        customsExpense: 25,
      },
    };
    expect(pendingForContact([draft], 'Seller')).toBe(-500);
    expect(pendingForContact([draft], 'Buyer')).toBe(700);
    expect(pendingCash([draft])).toBe(-25);
    expect(wagonDraftProfit(draft.kind === 'wagon' ? draft.body : { name: '' })).toBe(175);
  });

  it('moves archived wagons between lists and overlays location', () => {
    const open = [wagon('a'), wagon('b')];
    const drafts: DraftPayload[] = [
      { kind: 'wagonStatus', wagon: wagon('a'), status: 'closed' },
      { kind: 'wagonLocation', wagon: wagon('b'), location: 'iran' },
    ];
    const active = applyWagonDrafts(open, 'open', drafts, '2026-12-04');
    expect(active.map((item) => item.id)).toEqual(['b']);
    expect(active[0]?.location).toBe('iran');
    expect(active[0]?.locationDates.iran).toBe('2026-12-04');

    const archive = applyWagonDrafts([], 'closed', drafts, '2026-12-04');
    expect(archive.map((item) => [item.id, item.status])).toEqual([['a', 'closed']]);
  });
});
