import { useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, withTiming, Easing } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../theme/theme';
import type { Palette } from '../theme/palettes';
import { SHOW_BACKGROUND_BUBBLES } from '../theme/tokens';

type Spot = { x: number; y: number; opacity: number };

const bubblesFor = (colors: Palette): { size: number; color: string; at: Spot[] }[] => [
  {
    size: 340,
    color: colors.accent.glow,
    at: [
      { x: 0.58, y: -0.16, opacity: 1 },
      { x: -0.34, y: 0.14, opacity: 0.9 },
      { x: 0.46, y: 0.58, opacity: 0.85 },
    ],
  },
  {
    size: 240,
    color: colors.accent.glowFaint,
    at: [
      { x: -0.26, y: 0.55, opacity: 0.7 },
      { x: 0.62, y: 0.46, opacity: 1 },
      { x: -0.20, y: -0.12, opacity: 0.9 },
    ],
  },
  {
    size: 180,
    color: colors.accent.glowWarm,
    at: [
      { x: 0.70, y: 0.78, opacity: 0.6 },
      { x: 0.10, y: -0.14, opacity: 0.75 },
      { x: 0.72, y: 0.20, opacity: 1 },
    ],
  },
];

const TIMING = { duration: 620, easing: Easing.out(Easing.cubic) };

function Bubble({
  spec,
  index,
  width,
  height,
}: {
  spec: ReturnType<typeof bubblesFor>[number];
  index: number;
  width: number;
  height: number;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const fallback: Spot = { x: 0, y: 0, opacity: 1 };
  const spot = spec.at[index] ?? spec.at[0] ?? fallback;
  const animated = useAnimatedStyle(() => ({
    opacity: withTiming(spot.opacity, TIMING),
    transform: [
      { translateX: withTiming(width * spot.x, TIMING) },
      { translateY: withTiming(height * spot.y, TIMING) },
    ],
  }));

  return (
    <Animated.View
      style={[
        styles.bubble,
        {
          width: spec.size,
          height: spec.size,
          borderRadius: spec.size / 2,
          backgroundColor: spec.color,
        },
        animated,
      ]}
    />
  );
}

export function TabsAmbience({
  index,
  showBubbles = true,
}: {
  index: number;
  showBubbles?: boolean;
}) {
  const { colors } = useTheme();
  const { width, height } = useWindowDimensions();
  const bubbles = useMemo(() => bubblesFor(colors), [colors]);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient
        colors={[colors.bg.gradientTop, colors.bg.gradientBottom]}
        locations={[0, 0.45]}
        style={StyleSheet.absoluteFill}
      />
      {showBubbles && SHOW_BACKGROUND_BUBBLES
        ? bubbles.map((spec, i) => (
            <Bubble key={i} spec={spec} index={index} width={width} height={height} />
          ))
        : null}
    </View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
  bubble: { position: 'absolute', top: 0, left: 0 },
});
