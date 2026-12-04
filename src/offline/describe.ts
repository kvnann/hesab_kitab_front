import type { ComponentProps } from 'react';
import type { MaterialCommunityIcons } from '@expo/vector-icons';
import type { Translations } from '../i18n';
import { formatShortDate } from '../utils/date';
import { CURRENCY_SYMBOL, formatAmount, formatMoney, formatNumber } from '../utils/format';
import type { Draft } from './drafts';
import { isCashOnly, wagonBuyTotal, wagonDraftProfit, wagonSellTotal } from './effects';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

export function draftKindLabel(draft: Draft, t: Translations): string {
  if (draft.kind === 'transaction') {
    return isCashOnly(draft.body) ? t.drafts.kinds.cashEntry : t.drafts.kinds.transaction;
  }
  return t.drafts.kinds[draft.kind];
}

export function draftTitle(draft: Draft, t: Translations): string {
  switch (draft.kind) {
    case 'transaction':
      return draft.body.contactName || draft.body.description || draftKindLabel(draft, t);
    case 'wagon':
      return `${t.transaction.wagonNumberPrefix} ${draft.body.name}`;
    case 'wagonLocation':
    case 'wagonStatus':
      return `${t.transaction.wagonNumberPrefix} ${draft.wagon.name}`;
  }
}

export function draftIcon(draft: Draft): IconName {
  switch (draft.kind) {
    case 'transaction':
      return isCashOnly(draft.body) ? 'wallet-outline' : 'swap-horizontal';
    case 'wagon':
      return 'train-car-box';
    case 'wagonLocation':
      return 'map-marker-outline';
    case 'wagonStatus':
      return 'archive-outline';
  }
}

export function draftAmount(draft: Draft): number | null {
  if (draft.kind === 'transaction') {
    return draft.body.type === 'expense' ? -draft.body.amount : draft.body.amount;
  }
  if (draft.kind === 'wagon') return wagonDraftProfit(draft.body);
  return null;
}

export function draftSummary(draft: Draft, t: Translations): string {
  if (draft.kind === 'wagonLocation') return t.wagons.locations[draft.location];
  if (draft.kind === 'wagonStatus') {
    return draft.status === 'closed' ? t.drafts.fields.archived : t.drafts.fields.active;
  }
  return draftKindLabel(draft, t);
}

function side(volume: number | undefined, price: number | undefined, total: number | null) {
  if (volume === undefined || price === undefined || total === null) return null;
  return `${formatNumber(volume)} m³ × ${formatNumber(price)} ${CURRENCY_SYMBOL} = ${formatMoney(total)}`;
}

export function draftDetails(draft: Draft, t: Translations): [string, string][] {
  const rows: [string, string][] = [];
  const yesNo = (value: boolean) => (value ? t.drafts.fields.yes : t.drafts.fields.no);

  if (draft.kind === 'transaction') {
    const { body } = draft;
    rows.push([
      t.drafts.fields.direction,
      body.type === 'expense' ? t.common.gave : t.common.received,
    ]);
    rows.push([t.common.amount, formatMoney(body.amount)]);
    rows.push([t.common.date, formatShortDate(body.date, t.dates)]);
    if (body.contactName) rows.push([t.wagons.contact, body.contactName]);
    if (body.description) rows.push([t.drafts.fields.note, body.description]);
    rows.push([t.drafts.fields.throughCash, yesNo(Boolean(body.affectsCash))]);
  } else if (draft.kind === 'wagon') {
    const { body } = draft;
    const bought = side(body.buyVolume, body.buyPrice, wagonBuyTotal(body));
    const sold = side(body.sellVolume, body.sellPrice, wagonSellTotal(body));
    if (bought) rows.push([t.drafts.fields.buy, bought]);
    if (body.boughtFrom) rows.push([`${t.drafts.fields.buy} · ${t.wagons.contact}`, body.boughtFrom]);
    if (sold) rows.push([t.drafts.fields.sell, sold]);
    if (body.soldTo) rows.push([`${t.drafts.fields.sell} · ${t.wagons.contact}`, body.soldTo]);
    if (body.customsExpense) {
      rows.push([
        t.wagons.customs,
        `${formatMoney(body.customsExpense)}${(body.customsThroughCash ?? true) ? ` · ${t.wagons.fromCash}` : ''}`,
      ]);
    }
    const profit = wagonDraftProfit(body);
    if (profit !== null) rows.push([t.drafts.fields.profit, formatAmount(profit)]);
    if (body.description) rows.push([t.drafts.fields.note, body.description]);
  } else if (draft.kind === 'wagonLocation') {
    rows.push([t.drafts.fields.location, t.wagons.locations[draft.location]]);
  } else {
    rows.push([
      t.drafts.fields.status,
      draft.status === 'closed' ? t.drafts.fields.archived : t.drafts.fields.active,
    ]);
  }

  rows.push([t.drafts.fields.created, formatDateTime(draft.createdAt, t)]);
  return rows;
}

export function formatDateTime(iso: string, t: Translations): string {
  const date = new Date(iso);
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return `${formatShortDate(day, t.dates)}, ${formatTime(iso)}`;
}

export function formatTime(iso: string): string {
  const date = new Date(iso);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}
