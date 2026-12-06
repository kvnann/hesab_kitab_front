import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useState, type ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Reanimated, {
  Extrapolation,
  interpolate,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { useReduceTransparency } from '../hooks/useReduceTransparency';
import { fadeColor } from '../theme/color';
import { useTheme } from '../theme/theme';
import { layout } from '../theme/tokens';

const EDGE_FADE = 40;
const BLUR_LAYERS = 12;
const BLUR_STEPS = Array.from({ length: BLUR_LAYERS }, (_, index) =>
  Math.round((EDGE_FADE * index) / (BLUR_LAYERS - 1)),
);
const BLUR_STEP_INTENSITY = 3;
const BAR_TOP_GAP = 6;
const BAR_HEIGHT = layout.searchHeight + BAR_TOP_GAP * 2;
const SHOW_DISTANCE = 24;

export type TopBarGradient = { height: number; fade?: number };

function gradientAlpha(y: number, scroll: number, gradient: TopBarGradient) {
  'worklet';
  const end = gradient.height;
  if (end <= 0) return 0;
  const fade = Math.min(gradient.fade ?? end, end);
  const point = y + scroll;
  if (point <= end - fade) return 1;
  if (point >= end) return 0;
  return (end - point) / fade;
}

function StatusBarBlur({ green }: { green: SharedValue<number> }) {
  const { colors, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const reduceTransparency = useReduceTransparency();
  const frosted = Platform.OS === 'ios' && !reduceTransparency;
  const height = insets.top + EDGE_FADE;
  const solidUntil = insets.top / height;
  const veil = frosted ? 0.35 : 0.92;
  const base = colors.bg.base;
  const tint = colors.pageGradient[0];
  const greenStyle = useAnimatedStyle(() => ({ opacity: green.value }));
  return (
    <View pointerEvents="none" style={[styles.fill, { height }]}>
      {frosted
        ? BLUR_STEPS.map((extra) => (
            <BlurView
              key={extra}
              intensity={BLUR_STEP_INTENSITY}
              tint={scheme === 'light' ? 'light' : 'dark'}
              style={[styles.fill, { height: insets.top + extra }]}
            />
          ))
        : null}
      <LinearGradient
        colors={[fadeColor(base, veil), fadeColor(base, veil), fadeColor(base, 0)]}
        locations={[0, solidUntil, 1]}
        style={StyleSheet.absoluteFill}
      />
      <Reanimated.View style={[StyleSheet.absoluteFill, greenStyle]}>
        <LinearGradient
          colors={[fadeColor(tint, veil), fadeColor(tint, veil), fadeColor(tint, 0)]}
          locations={[0, solidUntil, 1]}
          style={StyleSheet.absoluteFill}
        />
      </Reanimated.View>
    </View>
  );
}

export function PhoneTopBar({
  scrollY,
  gradient,
  rest = 0,
  passed,
  children,
}: {
  scrollY: Readonly<SharedValue<number>>;
  gradient: TopBarGradient;
  rest?: number;
  passed: number;
  children: (bar: { onFocus: () => void; onBlur: () => void }) => ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const pinned = useSharedValue(0);
  const [interactive, setInteractive] = useState(false);
  const top = insets.top;
  const showAfter = passed > 0 ? Math.max(1, passed - top - BAR_HEIGHT) : 0;

  const shown = useDerivedValue(() => {
    const progress =
      showAfter > 0
        ? interpolate(
            scrollY.value,
            [showAfter, showAfter + SHOW_DISTANCE],
            [0, 1],
            Extrapolation.CLAMP,
          )
        : 0;
    return Math.max(progress, pinned.value);
  });

  useAnimatedReaction(
    () => shown.value > 0.5,
    (now, before) => {
      if (now !== before) scheduleOnRN(setInteractive, now);
    },
  );

  const green = useDerivedValue(() => gradientAlpha(top, scrollY.value, gradient));

  const blurStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [rest, rest + EDGE_FADE], [0, 1], Extrapolation.CLAMP),
  }));
  const rowStyle = useAnimatedStyle(() => ({
    opacity: shown.value,
    transform: [{ translateY: interpolate(shown.value, [0, 1], [-8, 0]) }],
  }));

  return (
    <View pointerEvents="box-none" style={styles.root}>
      <Reanimated.View pointerEvents="none" style={[styles.fill, blurStyle]}>
        <StatusBarBlur green={green} />
      </Reanimated.View>
      <Reanimated.View
        pointerEvents={interactive ? 'box-none' : 'none'}
        style={[styles.row, { top: top + BAR_TOP_GAP }, rowStyle]}
      >
        {children({
          onFocus: () => {
            pinned.value = 1;
          },
          onBlur: () => {
            pinned.value = 0;
          },
        })}
      </Reanimated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10 },
  fill: { position: 'absolute', top: 0, left: 0, right: 0 },
  row: {
    position: 'absolute',
    left: layout.screenPadding,
    right: layout.screenPadding,
    height: layout.searchHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
});
