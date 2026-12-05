import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { usePathname, useRouter } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { font, layout, motion, radius } from '../theme/tokens';
import { selectionHaptic } from './press';
import { useTheme } from '../theme/theme';
import { useReduceTransparency } from '../hooks/useReduceTransparency';
import type { Palette } from '../theme/palettes';
import { useI18n, type Translations } from '../i18n';
import { fadeColor } from '../theme/color';
import { WAGON_ICON } from '../theme/icons';

export interface NavItem {
  route: string;
  labelKey: keyof Translations['nav'];
  icon: keyof typeof Ionicons.glyphMap;
  iconActive: keyof typeof Ionicons.glyphMap;
}

export const NAV_ITEMS: NavItem[] = [
  { route: '/', labelKey: 'kassa', icon: 'wallet-outline', iconActive: 'wallet' },
  { route: '/wagons', labelKey: 'wagons', icon: WAGON_ICON.inactive, iconActive: WAGON_ICON.active },
  { route: '/people', labelKey: 'people', icon: 'people-outline', iconActive: 'people' },
];

export interface TabBarProps {
  state: { index: number; routes: { key: string; name: string }[] };
  navigateToTab: (routeKey: string) => void;
  onTabPress?: (index: number) => void;
}

const LIQUID_GLASS = Platform.OS === 'ios' && isLiquidGlassAvailable();

export function FloatingTabBar({ state, navigateToTab, onTabPress }: TabBarProps) {
  const { colors, scheme } = useTheme();
  const { t } = useI18n();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const solidChrome = useReduceTransparency();
  const count = state.routes.length;
  const offset = useSharedValue(state.index);

  useEffect(() => {
    offset.value = withSpring(state.index, motion.springs.standard);
  }, [state.index, offset]);

  const indicator = useAnimatedStyle(() => ({
    left: `${(offset.value * 100) / count}%`,
  }));

  const bottomGap = Math.round((Math.max(insets.bottom, 8) + 12) / 2);
  const liquidGlass = !solidChrome && LIQUID_GLASS;

  const items = (
    <>
      <Animated.View style={[styles.indicatorSlot, { width: `${100 / count}%` }, indicator]}>
        <View style={[styles.indicator, liquidGlass && styles.indicatorGlass]} />
      </Animated.View>
      {state.routes.map((route, index) => {
        const item = NAV_ITEMS[index];
        if (!item) return null;
        const active = state.index === index;
        return (
          <Pressable
            key={route.key}
            style={styles.tabItem}
            onPress={() => {
              if (!active) selectionHaptic();
              onTabPress?.(index);
              navigateToTab(route.key);
            }}
            accessibilityLabel={t.nav[item.labelKey]}
            accessibilityState={{ selected: active }}
          >
            <Ionicons
              name={active ? item.iconActive : item.icon}
              size={22}
              color={active ? colors.tabBar.activeIcon : colors.text.secondary}
            />
          </Pressable>
        );
      })}
    </>
  );

  if (liquidGlass) {
    return (
      <View style={[styles.tabBarGlassShadow, { bottom: Math.max(bottomGap, 10) }]}>
        <GlassView
          glassEffectStyle="regular"
          colorScheme={scheme === 'light' ? 'light' : 'dark'}
          style={[styles.tabBar, styles.tabBarGlass]}
        >
          {items}
        </GlassView>
      </View>
    );
  }

  const Chrome = solidChrome ? View : BlurView;
  const chromeProps = solidChrome
    ? {}
    : { intensity: 40, tint: scheme === 'light' ? ('light' as const) : ('dark' as const) };

  return (
    <View style={[styles.tabBarShadow, { bottom: Math.max(bottomGap, 10) }]}>
      <Chrome
        {...chromeProps}
        style={[styles.tabBar, solidChrome ? styles.tabBarSolid : styles.tabBarMaterial]}
      >
        {items}
      </Chrome>
    </View>
  );
}

export function Sidebar({ onSelect }: { onSelect?: (index: number) => void }) {
  const { colors, type } = useTheme();
  const { t } = useI18n();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.sidebar,
        { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 },
      ]}
    >
      <Text style={styles.brand}>{t.nav.brand}</Text>
      <View style={{ gap: 6, marginTop: 32 }}>
        {NAV_ITEMS.map((item, index) => {
          const active = pathname === item.route;
          return (
            <Pressable
              key={item.route}
              onPress={() => {
                onSelect?.(index);
                router.replace(item.route as never);
              }}
              style={[styles.sideItem, active && styles.sideItemActive]}
            >
              <Ionicons
                name={active ? item.iconActive : item.icon}
                size={20}
                color={active ? colors.control.onSelected : colors.text.secondary}
              />
              <Text
                style={{
                  fontSize: 15,
                  fontFamily: active ? font.semibold : font.regular,
                  color: active ? colors.control.onSelected : colors.text.secondary,
                }}
              >
                {t.nav[item.labelKey]}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <View style={{ flex: 1 }} />
      <Pressable onPress={() => router.push('/settings')} style={styles.sideItem}>
        <Ionicons name="options-outline" size={20} color={colors.text.secondary} />
        <Text style={type.subtitle}>{t.settings.title}</Text>
      </Pressable>
    </View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
  tabBarShadow: {
    position: 'absolute',
    left: layout.tabBarMargin,
    right: layout.tabBarMargin,
    height: layout.tabBarHeight,
    borderRadius: radius.pill,
    ...Platform.select({
      ios: {
        boxShadow: [
          { offsetX: 0, offsetY: 8, blurRadius: 40, color: fadeColor(colors.tabBar.shadow, 0.4) },
        ],
      },
      default: {},
    }),
  },
  tabBar: {
    flex: 1,
    flexDirection: 'row',
    borderRadius: radius.pill,
    overflow: 'hidden',
    borderWidth: layout.hairline,
  },
  tabBarGlassShadow: {
    position: 'absolute',
    left: layout.tabBarMargin,
    right: layout.tabBarMargin,
    height: layout.tabBarHeight,
    borderRadius: radius.pill,
    boxShadow: [{ offsetX: 0, offsetY: 4, blurRadius: 24, color: fadeColor(colors.tabBar.shadow, 0.15) }],
  },
  tabBarGlass: {
    overflow: 'visible',
    borderWidth: 0,
  },
  tabBarMaterial: {
    backgroundColor: colors.tabBar.material,
    borderColor: colors.surface.border,
    borderTopColor: colors.tabBar.materialEdge,
  },
  tabBarSolid: {
    backgroundColor: colors.tabBar.background,
    borderColor: colors.surface.border,
  },
  indicatorSlot: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  indicator: {
    alignSelf: 'stretch',
    height: layout.tabBarHeight - layout.tabBarActiveInset * 2,
    marginHorizontal: layout.tabBarActiveInset,
    borderRadius: layout.tabBarActiveRadius,
    backgroundColor: colors.tabBar.activeCircle,
    borderWidth: layout.hairline,
    borderColor: colors.tabBar.activeBorder,
  },
  indicatorGlass: {
    borderWidth: 0,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sidebar: {
    width: 272,
    backgroundColor: colors.surface.glass,
    paddingHorizontal: 20,
    borderRightWidth: layout.hairline,
    borderRightColor: colors.surface.border,
  },
  brand: {
    fontSize: 20,
    fontFamily: font.bold,
    color: colors.text.primary,
    paddingHorizontal: 12,
  },
  sideItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    height: 48,
    borderRadius: radius.pill,
  },
  sideItemActive: { backgroundColor: colors.control.selected },
});
