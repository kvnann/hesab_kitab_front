import type { CreateWagonBody, UpdateWagonBody } from '../../api/endpoints';
import type { Wagon } from '../../api/types';
import { formatWagonNumber } from '../../utils/format';
import {
  buyTotal as computeBuyTotal,
  parseAmount,
  parsePositiveAmount,
  sellTotal as computeSellTotal,
} from '../../utils/number';

export const VOLUME_DECIMALS = 3;
export const MONEY_DECIMALS = 2;

export interface WagonFields {
  name: string;
  buyPrice: string;
  buyVolume: string;
  boughtFrom: string;
  sellPrice: string;
  sellVolume: string;
  soldTo: string;
  customs: string;
  customsThroughCash: boolean;
  description: string;
}

export interface WagonFigures {
  buyPrice: number | null;
  buyVolume: number | null;
  sellPrice: number | null;
  sellVolume: number | null;
  buyTotal: number | null;
  sellTotal: number | null;
  customs: number | null;
  difference: number | null;
  hasBuySide: boolean;
  hasSellSide: boolean;
}

export type WagonFormError =
  | 'numberRequired'
  | 'sideRequired'
  | 'buyIncomplete'
  | 'sellIncomplete'
  | 'buyPairIncomplete'
  | 'sellPairIncomplete'
  | 'amountInvalid'
  | 'customsInvalid';

export type WagonStep =
  | 'number'
  | 'buyPrice'
  | 'buyVolume'
  | 'seller'
  | 'sellPrice'
  | 'sellVolume'
  | 'buyer'
  | 'extra'
  | 'review';

function numberToText(value: number | null | undefined): string {
  return value === null || value === undefined ? '' : String(value).replace('.', ',');
}

export function fieldsFrom(wagon: Wagon | null, draft: CreateWagonBody | null): WagonFields {
  return {
    name: formatWagonNumber(wagon?.name ?? draft?.name ?? ''),
    buyPrice: numberToText(wagon?.buyPrice ?? draft?.buyPrice),
    buyVolume: numberToText(wagon?.buyVolume ?? draft?.buyVolume),
    boughtFrom: wagon?.boughtFrom?.name ?? draft?.boughtFrom ?? '',
    sellPrice: numberToText(wagon?.sellPrice ?? draft?.sellPrice),
    sellVolume: numberToText(wagon?.sellVolume ?? draft?.sellVolume),
    soldTo: wagon?.soldTo?.name ?? draft?.soldTo ?? '',
    customs: numberToText(wagon?.customsExpense ?? draft?.customsExpense),
    customsThroughCash: wagon?.customsThroughCash ?? draft?.customsThroughCash ?? true,
    description: wagon?.description ?? draft?.description ?? '',
  };
}

export function wagonFigures(fields: WagonFields): WagonFigures {
  const buyPrice = parsePositiveAmount(fields.buyPrice, MONEY_DECIMALS);
  const buyVolume = parsePositiveAmount(fields.buyVolume, VOLUME_DECIMALS);
  const sellPrice = parsePositiveAmount(fields.sellPrice, MONEY_DECIMALS);
  const sellVolume = parsePositiveAmount(fields.sellVolume, VOLUME_DECIMALS);
  const buyTotal =
    buyPrice !== null && buyVolume !== null
      ? computeBuyTotal(buyVolume, VOLUME_DECIMALS, buyPrice, MONEY_DECIMALS)
      : null;
  const sellTotal =
    sellPrice !== null && sellVolume !== null
      ? computeSellTotal(sellVolume, VOLUME_DECIMALS, sellPrice, MONEY_DECIMALS)
      : null;
  const customs = parsePositiveAmount(fields.customs, MONEY_DECIMALS);
  return {
    buyPrice,
    buyVolume,
    sellPrice,
    sellVolume,
    buyTotal,
    sellTotal,
    customs,
    difference:
      buyTotal !== null && sellTotal !== null ? sellTotal - buyTotal - (customs ?? 0) : null,
    hasBuySide: buyTotal !== null,
    hasSellSide: sellTotal !== null,
  };
}

function pairIncomplete(price: string, volume: string, complete: boolean): boolean {
  return !complete && (price.trim() !== '' || volume.trim() !== '');
}

function customsInvalid(text: string): boolean {
  if (!text.trim()) return false;
  const value = parseAmount(text, MONEY_DECIMALS);
  return value === null || value < 0;
}

function amountInvalid(text: string, decimals: number): boolean {
  return text.trim() !== '' && parsePositiveAmount(text, decimals) === null;
}

export function validateStep(step: WagonStep, fields: WagonFields): WagonFormError | null {
  const figures = wagonFigures(fields);
  switch (step) {
    case 'number':
      return fields.name.trim() ? null : 'numberRequired';
    case 'buyPrice':
      if (amountInvalid(fields.buyPrice, MONEY_DECIMALS)) return 'amountInvalid';
      return !fields.buyPrice.trim() && fields.buyVolume.trim() ? 'buyPairIncomplete' : null;
    case 'buyVolume':
      if (amountInvalid(fields.buyVolume, VOLUME_DECIMALS)) return 'amountInvalid';
      return figures.hasBuySide ? null : 'buyPairIncomplete';
    case 'sellPrice':
      if (amountInvalid(fields.sellPrice, MONEY_DECIMALS)) return 'amountInvalid';
      if (!fields.sellPrice.trim() && fields.sellVolume.trim()) return 'sellPairIncomplete';
      return fields.sellPrice.trim() || figures.hasBuySide ? null : 'sideRequired';
    case 'sellVolume':
      if (amountInvalid(fields.sellVolume, VOLUME_DECIMALS)) return 'amountInvalid';
      return figures.hasSellSide ? null : 'sellPairIncomplete';
    case 'extra':
      return customsInvalid(fields.customs) ? 'customsInvalid' : null;
    default:
      return null;
  }
}

export function validateWagon(fields: WagonFields): WagonFormError | null {
  const figures = wagonFigures(fields);
  if (!fields.name.trim()) return 'numberRequired';
  if (pairIncomplete(fields.buyPrice, fields.buyVolume, figures.hasBuySide)) {
    return 'buyPairIncomplete';
  }
  if (pairIncomplete(fields.sellPrice, fields.sellVolume, figures.hasSellSide)) {
    return 'sellPairIncomplete';
  }
  if (!figures.hasBuySide && !figures.hasSellSide) return 'sideRequired';
  if (fields.boughtFrom.trim() && !figures.hasBuySide) return 'buyIncomplete';
  if (fields.soldTo.trim() && !figures.hasSellSide) return 'sellIncomplete';
  if (customsInvalid(fields.customs)) return 'customsInvalid';
  return null;
}

function started(...texts: string[]): boolean {
  return texts.some((text) => text.trim() !== '');
}

export function stepsFor(fields: WagonFields): WagonStep[] {
  const { hasBuySide, hasSellSide } = wagonFigures(fields);
  const steps: WagonStep[] = ['number', 'buyPrice'];
  if (started(fields.buyPrice, fields.buyVolume)) steps.push('buyVolume');
  if (hasBuySide) steps.push('seller');
  steps.push('sellPrice');
  if (started(fields.sellPrice, fields.sellVolume)) steps.push('sellVolume');
  if (hasSellSide) steps.push('buyer');
  steps.push('extra', 'review');
  return steps;
}

const CHAINED: [WagonStep, WagonStep][] = [
  ['buyPrice', 'buyVolume'],
  ['buyVolume', 'seller'],
  ['sellPrice', 'sellVolume'],
  ['sellVolume', 'buyer'],
];

export function nextStep(
  current: WagonStep,
  fields: WagonFields,
  returnToReview: boolean,
): WagonStep {
  const steps = stepsFor(fields);
  const following = steps[steps.indexOf(current) + 1] ?? 'review';
  if (!returnToReview) return following;
  return CHAINED.some(([from, to]) => from === current && to === following)
    ? following
    : 'review';
}

export function previousStep(current: WagonStep, fields: WagonFields): WagonStep | null {
  const steps = stepsFor(fields);
  const index = steps.indexOf(current);
  return index > 0 ? (steps[index - 1] ?? null) : null;
}

function trimmedOr<T>(text: string, empty: T): string | T {
  return text.trim() || empty;
}

export function createBody(fields: WagonFields, clientId: string): CreateWagonBody {
  const figures = wagonFigures(fields);
  return {
    id: clientId,
    name: fields.name.trim(),
    buyVolume: figures.hasBuySide ? (figures.buyVolume ?? undefined) : undefined,
    buyPrice: figures.hasBuySide ? (figures.buyPrice ?? undefined) : undefined,
    boughtFrom: figures.hasBuySide ? trimmedOr(fields.boughtFrom, undefined) : undefined,
    sellVolume: figures.hasSellSide ? (figures.sellVolume ?? undefined) : undefined,
    sellPrice: figures.hasSellSide ? (figures.sellPrice ?? undefined) : undefined,
    soldTo: figures.hasSellSide ? trimmedOr(fields.soldTo, undefined) : undefined,
    customsExpense: figures.customs ?? undefined,
    customsThroughCash: fields.customsThroughCash,
    description: trimmedOr(fields.description, undefined),
  };
}

export function updateBody(fields: WagonFields): UpdateWagonBody {
  const figures = wagonFigures(fields);
  const boughtFrom = figures.hasBuySide ? trimmedOr(fields.boughtFrom, null) : null;
  const soldTo = figures.hasSellSide ? trimmedOr(fields.soldTo, null) : null;
  return {
    name: fields.name.trim(),
    buyVolume: figures.hasBuySide ? figures.buyVolume : null,
    buyPrice: figures.hasBuySide ? figures.buyPrice : null,
    boughtFrom,
    sellVolume: figures.hasSellSide ? figures.sellVolume : null,
    sellPrice: figures.hasSellSide ? figures.sellPrice : null,
    soldTo,
    description: trimmedOr(fields.description, null),
    applyBuyToBalance: boughtFrom !== null,
    applySellToBalance: soldTo !== null,
    customsExpense: figures.customs,
    customsThroughCash: fields.customsThroughCash,
  };
}

function blank(...texts: string[]): boolean {
  return texts.every((text) => !text.trim());
}

export function canSkip(step: WagonStep, fields: WagonFields): boolean {
  switch (step) {
    case 'buyPrice':
      return blank(fields.buyPrice, fields.buyVolume);
    case 'sellPrice':
      return blank(fields.sellPrice, fields.sellVolume) && wagonFigures(fields).hasBuySide;
    case 'seller':
      return blank(fields.boughtFrom);
    case 'buyer':
      return blank(fields.soldTo);
    case 'extra':
      return blank(fields.customs, fields.description);
    default:
      return false;
  }
}

export function dropOrphanContacts(step: WagonStep, fields: WagonFields): Partial<WagonFields> {
  const { hasBuySide, hasSellSide } = wagonFigures(fields);
  const buyStep = step === 'buyPrice' || step === 'buyVolume';
  const sellStep = step === 'sellPrice' || step === 'sellVolume';
  if (buyStep && !hasBuySide && fields.boughtFrom) return { boughtFrom: '' };
  if (sellStep && !hasSellSide && fields.soldTo) return { soldTo: '' };
  return {};
}
