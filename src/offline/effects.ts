import type { CreateTransactionBody, CreateWagonBody } from '../api/endpoints';
import type { Wagon, WagonLocation, WagonStatus } from '../api/types';
import { buyTotal, sellTotal } from '../utils/number';

export type DraftPayload =
  | { kind: 'transaction'; body: CreateTransactionBody }
  | { kind: 'wagon'; body: CreateWagonBody }
  | { kind: 'wagonLocation'; wagon: Wagon; location: WagonLocation }
  | { kind: 'wagonStatus'; wagon: Wagon; status: WagonStatus };

const VOLUME_DECIMALS = 3;
const MONEY_DECIMALS = 2;

function cents(value: number): number {
  return Math.round(value * 100);
}

export function contactKey(name: string): string {
  return name.trim().toLocaleLowerCase('az');
}

export function isCashOnly(body: CreateTransactionBody): boolean {
  return body.affectsBalance === false && !body.contactName && !body.contactId;
}

export function draftCashDelta(draft: DraftPayload): number {
  if (draft.kind === 'transaction') {
    const { body } = draft;
    if (!body.affectsCash || body.type === 'other') return 0;
    return body.type === 'income' ? body.amount : -body.amount;
  }
  if (draft.kind === 'wagon') {
    const { body } = draft;
    const throughCash = body.customsThroughCash ?? true;
    return throughCash && body.customsExpense ? -body.customsExpense : 0;
  }
  return 0;
}

export function draftContactDeltas(draft: DraftPayload): { name: string; delta: number }[] {
  if (draft.kind === 'transaction') {
    const { body } = draft;
    if (!body.contactName || body.affectsBalance === false || body.type === 'other') return [];
    return [{ name: body.contactName, delta: body.type === 'income' ? -body.amount : body.amount }];
  }
  if (draft.kind === 'wagon') {
    const { body } = draft;
    const out: { name: string; delta: number }[] = [];
    const bought = wagonBuyTotal(body);
    const sold = wagonSellTotal(body);
    if (body.boughtFrom && bought !== null) out.push({ name: body.boughtFrom, delta: -bought });
    if (body.soldTo && sold !== null) out.push({ name: body.soldTo, delta: sold });
    return out;
  }
  return [];
}

export function draftContactDelta(draft: DraftPayload, name: string): number {
  const key = contactKey(name);
  return draftContactDeltas(draft)
    .filter((entry) => contactKey(entry.name) === key)
    .reduce((sum, entry) => sum + cents(entry.delta), 0) / 100;
}

export function wagonBuyTotal(body: CreateWagonBody): number | null {
  if (body.buyVolume === undefined || body.buyPrice === undefined) return null;
  return buyTotal(body.buyVolume, VOLUME_DECIMALS, body.buyPrice, MONEY_DECIMALS);
}

export function wagonSellTotal(body: CreateWagonBody): number | null {
  if (body.sellVolume === undefined || body.sellPrice === undefined) return null;
  return sellTotal(body.sellVolume, VOLUME_DECIMALS, body.sellPrice, MONEY_DECIMALS);
}

export function wagonDraftProfit(body: CreateWagonBody): number | null {
  const bought = wagonBuyTotal(body);
  const sold = wagonSellTotal(body);
  if (bought === null || sold === null) return null;
  return (cents(sold) - cents(bought) - cents(body.customsExpense ?? 0)) / 100;
}

export function pendingCash(drafts: DraftPayload[]): number {
  return drafts.reduce((sum, draft) => sum + cents(draftCashDelta(draft)), 0) / 100;
}

export function pendingForContact(drafts: DraftPayload[], name: string): number {
  return drafts.reduce((sum, draft) => sum + cents(draftContactDelta(draft, name)), 0) / 100;
}

export function applyWagonDrafts(
  wagons: Wagon[],
  status: WagonStatus,
  drafts: DraftPayload[],
  today: string,
): Wagon[] {
  const statusOf = new Map<string, { status: WagonStatus; wagon: Wagon }>();
  const locationOf = new Map<string, WagonLocation>();
  for (const draft of drafts) {
    if (draft.kind === 'wagonStatus') {
      statusOf.set(draft.wagon.id, { status: draft.status, wagon: draft.wagon });
    }
    if (draft.kind === 'wagonLocation') locationOf.set(draft.wagon.id, draft.location);
  }

  const kept = wagons.filter((wagon) => {
    const moved = statusOf.get(wagon.id);
    return !moved || moved.status === status;
  });
  const present = new Set(kept.map((wagon) => wagon.id));
  const arrived = [...statusOf.values()]
    .filter((entry) => entry.status === status && !present.has(entry.wagon.id))
    .map((entry) => ({ ...entry.wagon, status }));

  return [...arrived, ...kept].map((wagon) => {
    const location = locationOf.get(wagon.id);
    if (!location || location === wagon.location) return wagon;
    return {
      ...wagon,
      location,
      locationDates: { ...wagon.locationDates, [location]: today },
    };
  });
}
