import type { ComponentProps, Ref } from 'react';
import {
  Platform,
  StyleSheet,
  View,
  type ScrollViewInstance,
} from 'react-native';
import {
  GestureDetector,
  ScrollView,
  usePanGesture,
} from 'react-native-gesture-handler';
import Reanimated, {
  useAnimatedRef,
  useAnimatedStyle,
  useScrollOffset,
  useSharedValue,
  withSpring,
  type AnimatedRef,
} from 'react-native-reanimated';

const RESISTANCE = 0.55;
const AT_END_SLACK = 1;
const SETTLE = { damping: 28, stiffness: 260, mass: 1 };

type ElasticScrollViewProps = Omit<ComponentProps<typeof ScrollView>, 'ref'> & {
  scrollRef?: AnimatedRef<ScrollViewInstance>;
};

function rubberBand(distance: number, dimension: number) {
  'worklet';
  return (1 - 1 / ((distance * RESISTANCE) / dimension + 1)) * dimension;
}

export function ElasticScrollView(props: ElasticScrollViewProps) {
  if (Platform.OS !== 'android') {
    const { scrollRef, ...rest } = props;
    return <ScrollView {...rest} ref={scrollRef as Ref<ScrollViewInstance>} />;
  }
  return <AndroidElasticScrollView {...props} />;
}

function AndroidElasticScrollView({
  scrollRef,
  style,
  onLayout,
  onContentSizeChange,
  ...rest
}: ElasticScrollViewProps) {
  const ownRef = useAnimatedRef<ScrollViewInstance>();
  const ref = scrollRef ?? ownRef;
  const offset = useScrollOffset(ref);
  const viewport = useSharedValue(0);
  const content = useSharedValue(0);
  const pulled = useSharedValue(0);
  const shift = useSharedValue(0);

  const pan = usePanGesture({
    activeOffsetY: [-4, 4],
    failOffsetX: [-20, 20],
    onUpdate: (event) => {
      'worklet';
      const end = Math.max(0, content.value - viewport.value);
      const atEnd = offset.value >= end - AT_END_SLACK;
      if (pulled.value === 0 && !(atEnd && event.changeY < 0)) return;
      pulled.value = Math.max(0, pulled.value - event.changeY);
      shift.value = -rubberBand(pulled.value, viewport.value || 1);
    },
    onFinalize: () => {
      'worklet';
      pulled.value = 0;
      shift.value = withSpring(0, SETTLE);
    },
  });

  const stretch = useAnimatedStyle(() => ({
    transform: [{ translateY: shift.value }],
  }));

  return (
    <View style={[styles.clip, style]}>
      <GestureDetector gesture={pan}>
        <Reanimated.View style={[styles.fill, stretch]}>
          <ScrollView
            {...rest}
            ref={ref as Ref<ScrollViewInstance>}
            style={styles.fill}
            simultaneousWith={pan}
            overScrollMode="never"
            onLayout={(event) => {
              viewport.value = event.nativeEvent.layout.height;
              onLayout?.(event);
            }}
            onContentSizeChange={(width, height) => {
              content.value = height;
              onContentSizeChange?.(width, height);
            }}
          />
        </Reanimated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { flex: 1, overflow: 'hidden' },
  fill: { flex: 1 },
});
