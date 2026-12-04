export function parseAmount(text: string, decimals: number): number | null {
  const cleaned = text.replace(/[\s  ]/g, '');
  if (!cleaned) return null;

  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');
  let normalized = cleaned;
  if (lastComma >= 0 && lastDot >= 0) {
    normalized =
      lastComma > lastDot
        ? cleaned.replace(/\./g, '').replace(',', '.')
        : cleaned.replace(/,/g, '');
  } else if (lastComma >= 0) {
    normalized = cleaned.replace(',', '.');
  }

  const value = Number(normalized);
  if (!Number.isFinite(value)) return null;

  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function parsePositiveAmount(text: string, decimals: number): number | null {
  const value = parseAmount(text, decimals);
  return value !== null && value > 0 ? value : null;
}

function scaledProduct(
  volume: number,
  volumeDecimals: number,
  price: number,
  priceDecimals: number,
): { value: bigint; scale: bigint } {
  const v = BigInt(Math.round(volume * 10 ** volumeDecimals));
  const p = BigInt(Math.round(price * 10 ** priceDecimals));
  return { value: v * p, scale: 10n ** BigInt(volumeDecimals + priceDecimals) };
}

export function buyTotal(
  volume: number,
  volumeDecimals: number,
  price: number,
  priceDecimals: number,
): number {
  const { value, scale } = scaledProduct(volume, volumeDecimals, price, priceDecimals);
  return Number(value / scale);
}

export function sellTotal(
  volume: number,
  volumeDecimals: number,
  price: number,
  priceDecimals: number,
): number {
  const { value, scale } = scaledProduct(volume, volumeDecimals, price, priceDecimals);
  return Number((value * 2n + scale) / (scale * 2n));
}
