import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useTheme } from '../theme/theme';

const OVERSCROLL = 400;

export function ScrollGradient({
  scrollY,
  height,
  fade,
}: {
  scrollY?: Readonly<SharedValue<number>>;
  height: number;
  fade?: number;
}) {
  const { colors } = useTheme();
  const follow = useAnimatedStyle(() => ({
    transform: [{ translateY: scrollY ? -scrollY.value : 0 }],
  }));
  if (height <= 0) return null;
  const total = height + OVERSCROLL;
  return (
    <Animated.View pointerEvents="none" style={[styles.root, { height: total }, follow]}>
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
