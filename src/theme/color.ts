function round(value: number): number {
  return Math.round(value * 1000) / 1000;
}

export function fadeColor(color: string, opacity: number): string {
  const hex = /^#([0-9a-f]{6})$/i.exec(color);
  if (hex) {
    const value = parseInt(hex[1] ?? '0', 16);
    return `rgba(${(value >> 16) & 255},${(value >> 8) & 255},${value & 255},${round(opacity)})`;
  }
  const rgba = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(color);
  if (rgba) {
    const alpha = rgba[4] === undefined ? 1 : Number(rgba[4]);
    return `rgba(${rgba[1]},${rgba[2]},${rgba[3]},${round(alpha * opacity)})`;
  }
  throw new Error(`Unsupported color: ${color}`);
}
