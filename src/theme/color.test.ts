import { describe, expect, it } from 'vitest';
import { fadeColor } from './color';

describe('fadeColor', () => {
  it('turns a hex color into rgba with the given opacity', () => {
    expect(fadeColor('#000000', 0.4)).toBe('rgba(0,0,0,0.4)');
    expect(fadeColor('#121A16', 0.25)).toBe('rgba(18,26,22,0.25)');
  });

  it('multiplies an existing alpha', () => {
    expect(fadeColor('rgba(18,26,22,0.35)', 0.4)).toBe('rgba(18,26,22,0.14)');
    expect(fadeColor('rgb(1, 2, 3)', 0.5)).toBe('rgba(1,2,3,0.5)');
  });

  it('rejects colors it cannot read', () => {
    expect(() => fadeColor('red', 0.5)).toThrow('Unsupported color');
  });
});
