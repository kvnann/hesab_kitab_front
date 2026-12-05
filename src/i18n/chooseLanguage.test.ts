import { describe, expect, it } from 'vitest';
import { chooseLanguage } from './chooseLanguage';

type L = 'az' | 'en';
const pick = (stored: L | null, system: L | null, lastSeenSystem: L | null) =>
  chooseLanguage<L>({ stored, system, lastSeenSystem, fallback: 'az' });

describe('chooseLanguage', () => {
  it('starts a new install in the default language', () => {
    expect(pick(null, 'en', null)).toBe('az');
    expect(pick(null, null, null)).toBe('az');
  });

  it('keeps the in-app choice while the system language stays the same', () => {
    expect(pick('en', 'az', 'az')).toBe('en');
    expect(pick('az', 'en', 'en')).toBe('az');
  });

  it('keeps an existing user on their language the first time the system language is read', () => {
    expect(pick('az', 'en', null)).toBe('az');
  });

  it('follows a language changed in the phone settings', () => {
    expect(pick('az', 'en', 'az')).toBe('en');
    expect(pick('en', 'az', 'en')).toBe('az');
  });

  it('ignores a system language the app does not have', () => {
    expect(pick('en', null, 'az')).toBe('en');
  });
});
