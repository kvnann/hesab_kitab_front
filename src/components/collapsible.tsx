import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

const DURATION = 280;
const TIMING = {
  duration: DURATION,
  easing: Easing.bezier(0.2, 0, 0, 1),
  reduceMotion: ReduceMotion.System,
};

export function useOpenProgress(open: boolean): SharedValue<number> {
  const progress = useSharedValue(open ? 1 : 0);
  useEffect(() => {
    progress.set(withTiming(open ? 1 : 0, TIMING));
  }, [open, progress]);
  return progress;
}

export function Collapsible({
  open,
  progress,
  children,
}: {
  open: boolean;
  progress: SharedValue<number>;
  children: ReactNode;
}) {
  const [rendered, setRendered] = useState(open);
  if (open && !rendered) setRendered(true);
  const height = useSharedValue(0);

  useEffect(() => {
    if (open) return;
    const timer = setTimeout(() => setRendered(false), DURATION + 50);
    return () => clearTimeout(timer);
  }, [open]);

  const style = useAnimatedStyle(() => ({
    height: height.get() * progress.get(),
    opacity: progress.get(),
  }));

  if (!rendered) return null;
  return (
    <Animated.View style={[{ overflow: 'hidden' }, style]}>
      <View
        style={{ position: 'absolute', top: 0, left: 0, right: 0 }}
        onLayout={(event) => height.set(event.nativeEvent.layout.height)}
      >
        {children}
      </View>
    </Animated.View>
  );
}

export function TurningChevron({
  progress,
  color,
  size = 16,
}: {
  progress: SharedValue<number>;
  color: string;
  size?: number;
}) {
  const style = useAnimatedStyle(() => ({
    transform: [{ rotate: `${progress.get() * 180}deg` }],
  }));
  return (
    <Animated.View style={style}>
      <Ionicons name="chevron-down" size={size} color={color} />
    </Animated.View>
  );
}
