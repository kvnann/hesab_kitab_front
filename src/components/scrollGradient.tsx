import { LinearGradient } from 'expo-linear-gradient';
import { Animated, StyleSheet } from 'react-native';
import { useTheme } from '../theme/theme';

const OVERSCROLL = 400;

export function ScrollGradient({
  scrollY,
  height,
  fade,
}: {
  scrollY: Animated.Value;
  height: number;
  fade?: number;
}) {
  const { colors } = useTheme();
  if (height <= 0) return null;
  const total = height + OVERSCROLL;
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.root,
        { height: total, transform: [{ translateY: Animated.multiply(scrollY, -1) }] },
      ]}
    >
      <LinearGradient
        colors={[colors.pageGradient[0], colors.pageGradient[0], colors.pageGradient[1]]}
        locations={[0, (OVERSCROLL + Math.max(0, height - (fade ?? height))) / total, 1]}
        style={StyleSheet.absoluteFill}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { position: 'absolute', top: -OVERSCROLL, left: 0, right: 0 },
});
