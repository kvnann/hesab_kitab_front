import type { ComponentProps, ReactNode } from 'react';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import Reanimated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';

const SWIPE_START = 24;
const HIDDEN_BELOW = 0.05;
const OPAQUE_FROM = 0.5;

function HiddenWhenClosed({
  progress,
  children,
}: {
  progress: SharedValue<number>;
  children: ReactNode;
}) {
  const visibility = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [HIDDEN_BELOW, OPAQUE_FROM], [0, 1], Extrapolation.CLAMP),
  }));
  return <Reanimated.View style={[{ flexDirection: 'row' }, visibility]}>{children}</Reanimated.View>;
}

type SwipeableRowProps = Omit<ComponentProps<typeof Swipeable>, 'renderRightActions'> & {
  rightActions: () => ReactNode;
};

export function SwipeableRow({ rightActions, ...props }: SwipeableRowProps) {
  return (
    <Swipeable
      dragOffsetFromLeft={SWIPE_START}
      dragOffsetFromRight={-SWIPE_START}
      {...props}
      renderRightActions={(progress) => (
        <HiddenWhenClosed progress={progress}>{rightActions()}</HiddenWhenClosed>
      )}
    />
  );
}
