import { useMemo } from 'react';
import { TextStyle } from 'react-native';
import { create } from 'zustand';
import { useIsTablet } from '../hooks/useIsTablet';
import { darkColors, lightColors, type Palette } from './palettes';
import { font, tracking } from './tokens';
import { readPreference, writePreference } from '../utils/preference';

export type Scheme = 'dark' | 'light';

const SCHEME_KEY = 'hesab_kitab.scheme';
export const TABLET_TYPE_SCALE = 1.3;

async function readScheme(): Promise<Scheme | null> {
  const value = await readPreference(SCHEME_KEY);
  return value === 'light' || value === 'dark' ? value : null;
}

interface ThemeState {
  scheme: Scheme;
  pendingScheme: Scheme | null;
  setScheme: (scheme: Scheme) => void;
  requestScheme: (scheme: Scheme) => void;
  clearPending: () => void;
  hydrate: () => Promise<void>;
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  scheme: 'light',
  pendingScheme: null,
  setScheme: (scheme) => {
    set({ scheme });
    void writePreference(SCHEME_KEY, scheme);
  },
  requestScheme: (scheme) => {
    const { scheme: current, pendingScheme } = get();
    if (pendingScheme || scheme === current) return;
    set({ pendingScheme: scheme });
  },
  clearPending: () => set({ pendingScheme: null }),
  hydrate: async () => {
    const stored = await readScheme();
    if (stored) set({ scheme: stored });
  },
}));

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
