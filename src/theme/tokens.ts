import { StyleSheet } from 'react-native';

export const radius = {
  sm: 12,
  md: 20,
  lg: 28,
  xl: 32,
  pill: 999,
} as const;

export const spacing = {
  screen: 18,
  cardGap: 10,
  card: 16,
  cardWide: 20,
  hero: 24,
  section: 26,
} as const;

export const font = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
} as const;

export const layout = {
  screenPadding: spacing.screen,
  tabletScreenPadding: 20,
  cardRadius: radius.md,
  dayRowHeight: 68,
  listRowHeight: 68,
  tabBarHeight: 64,
  tabBarRadius: radius.pill,
  tabBarMargin: 56,
  tabBarActiveInset: 4,
  tabBarActiveRadius: radius.pill,
  iconButton: 48,
  avatar: 44,
  searchHeight: 52,
  hairline: StyleSheet.hairlineWidth,
  tabletBreakpoint: 768,
  scrollBottomInset: 124,
} as const;

export const motion = {
  pressScale: 0.97,
  springs: {
    standard: { dampingRatio: 1, duration: 350 },
    momentum: { dampingRatio: 0.8, duration: 300 },
    reposition: { dampingRatio: 1, duration: 400 },
  },
  decelerationRate: 0.998,
  stagger: 40,
} as const;

export const tracking = {
  display: -0.022,
  heading: -0.015,
  body: 0,
  small: 0.01,
} as const;

export const SHOW_BACKGROUND_BUBBLES = false;
