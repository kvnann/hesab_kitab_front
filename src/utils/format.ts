export const MINUS = '−';

export const CURRENCY_SYMBOL = '$';

export function formatNumber(value: number): string {
  const abs = Math.abs(value);
  const [whole = '0', frac] = abs.toFixed(abs % 1 === 0 ? 0 : 2).split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return frac ? `${grouped},${frac}` : grouped;
}

export function formatAmount(
  value: number,
  options: { forceSign?: boolean } = { forceSign: true },
): string {
  const body = `${formatNumber(value)}${CURRENCY_SYMBOL}`;
  if (value === 0) return body;
  if (value < 0) return `${MINUS}${body}`;
  return options.forceSign ? `+${body}` : body;
}

export function formatMoney(value: number): string {
  return `${formatNumber(value)}${CURRENCY_SYMBOL}`;
}

export function amountTone(value: number): 'income' | 'expense' | 'neutral' {
  if (value > 0) return 'income';
  if (value < 0) return 'expense';
  return 'neutral';
}

export function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? fullName;
}

export function initialOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  return words
    .slice(0, 2)
    .map((word) => [...word][0] ?? '')
    .join('')
    .toLocaleUpperCase('az');
}

const WAGON_NUMBER_GROUPS = [3, 2, 3] as const;
export const WAGON_NUMBER_LENGTH = 8;
export const WAGON_NUMBER_MAX_INPUT = WAGON_NUMBER_LENGTH + 2;

export function formatWagonNumber(input: string): string {
  const digits = input.replace(/\D/g, '').slice(0, WAGON_NUMBER_LENGTH);

  const groups: string[] = [];
  let at = 0;
  for (const size of WAGON_NUMBER_GROUPS) {
    if (at >= digits.length) break;
    groups.push(digits.slice(at, at + size));
    at += size;
  }
  return groups.join(' ');
}

export function wagonNumberDigits(value: string): string {
  return value.replace(/\D/g, '');
}
