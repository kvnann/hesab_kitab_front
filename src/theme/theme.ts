import { useMemo } from 'react';
import { Appearance, TextStyle } from 'react-native';
import { create } from 'zustand';
import { useIsTablet } from '../hooks/useIsTablet';
import { darkColors, lightColors, type Palette } from './palettes';
import { font, tracking } from './tokens';
import { readPreference, writePreference } from '../utils/preference';

export type Scheme = 'dark' | 'light';
export type ThemePreference = Scheme | 'system';

const SCHEME_KEY = 'hesab_kitab.scheme';
export const TABLET_TYPE_SCALE = 1.3;

function isPreference(value: string | null): value is ThemePreference {
  return value === 'light' || value === 'dark' || value === 'system';
}

function systemScheme(): Scheme {
  return Appearance.getColorScheme() === 'dark' ? 'dark' : 'light';
}

function applyNativeAppearance(preference: ThemePreference): void {
  try {
    Appearance.setColorScheme(preference === 'system' ? 'unspecified' : preference);
  } catch {
    return;
  }
}

interface ThemeState {
  preference: ThemePreference;
  scheme: Scheme;
  pendingScheme: Scheme | null;
  setScheme: (scheme: Scheme) => void;
  requestPreference: (preference: ThemePreference) => void;
  clearPending: () => void;
  hydrate: () => Promise<void>;
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  preference: 'light',
  scheme: 'light',
  pendingScheme: null,
  setScheme: (scheme) => set({ scheme }),
  requestPreference: (preference) => {
    const { scheme, pendingScheme, preference: current } = get();
    if (pendingScheme || preference === current) return;
    applyNativeAppearance(preference);
    const target = preference === 'system' ? systemScheme() : preference;
    set({ preference, pendingScheme: target === scheme ? null : target });
    void writePreference(SCHEME_KEY, preference);
  },
  clearPending: () => set({ pendingScheme: null }),
  hydrate: async () => {
    const stored = await readPreference(SCHEME_KEY);
    const preference = isPreference(stored) ? stored : 'light';
    applyNativeAppearance(preference);
    set({ preference, scheme: preference === 'system' ? systemScheme() : preference });
    if (!listening) {
      listening = true;
      Appearance.addChangeListener(({ colorScheme }) => {
        const state = get();
        if (state.preference !== 'system' || state.pendingScheme) return;
        const next: Scheme = colorScheme === 'dark' ? 'dark' : 'light';
        if (next !== state.scheme) set({ scheme: next });
      });
    }
  },
}));

let listening = false;

const numeric: Pick<TextStyle, 'fontVariant'> = { fontVariant: ['tabular-nums'] };

export function createType(colors: Palette, scale: number) {
  const size = (value: number) => Math.round(value * scale);
  const track = (px: number, em: number) => Math.round(px * em * 100) / 100;
  return {
    screenTitle: {
      fontSize: size(36),
      fontFamily: font.semibold,
      letterSpacing: track(size(36), tracking.display),
      color: colors.text.primary,
    },
    pageTitle: {
      fontSize: size(26),
      fontFamily: font.semibold,
      letterSpacing: track(size(26), tracking.heading),
      color: colors.text.primary,
    },
    subtitle: {
      fontSize: size(15),
      fontFamily: font.regular,
      color: colors.text.secondary,
    },
    heroAmount: {
      fontSize: size(44),
      fontFamily: font.semibold,
      letterSpacing: track(size(44), tracking.display),
      color: colors.text.primary,
      ...numeric,
    },
    sectionLabel: {
      fontSize: size(17),
      fontFamily: font.semibold,
      color: colors.text.primary,
    },
    rowTitle: {
      fontSize: size(16),
      fontFamily: font.semibold,
      color: colors.text.primary,
    },
    rowSubtitle: {
      fontSize: size(13),
      fontFamily: font.regular,
      color: colors.text.secondary,
    },
    rowAmount: {
      fontSize: size(16),
      fontFamily: font.bold,
      color: colors.text.primary,
      ...numeric,
    },
    statAmount: {
      fontSize: size(24),
      fontFamily: font.bold,
      color: colors.text.primary,
      ...numeric,
    },
    body: { fontSize: size(15), fontFamily: font.regular, color: colors.text.primary },
    secondary: {
      fontSize: size(13),
      fontFamily: font.regular,
      letterSpacing: track(size(13), tracking.small),
      color: colors.text.secondary,
    },
    caption: {
      fontSize: size(12),
      fontFamily: font.regular,
      letterSpacing: track(size(12), tracking.small),
      color: colors.text.tertiary,
    },
    label: { fontSize: size(13), fontFamily: font.medium, color: colors.text.secondary },
    link: { fontSize: size(14), fontFamily: font.semibold, color: colors.accent.lime },
    numeric,
  };
}

export type Typography = ReturnType<typeof createType>;

export function useTheme() {
  const scheme = useThemeStore((state) => state.scheme);
  const isTablet = useIsTablet();

  return useMemo(() => {
    const colors = scheme === 'light' ? lightColors : darkColors;
    const scale = isTablet ? TABLET_TYPE_SCALE : 1;
    return { colors, type: createType(colors, scale), scheme, isTablet, scale };
  }, [scheme, isTablet]);
}

export function useFontScale(): number {
  const isTablet = useIsTablet();
  return isTablet ? TABLET_TYPE_SCALE : 1;
}
