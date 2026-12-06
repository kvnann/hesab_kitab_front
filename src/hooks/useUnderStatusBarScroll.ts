import { Platform, type ScrollViewInstance } from 'react-native';
import {
  useAnimatedRef,
  useDerivedValue,
  useScrollOffset,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const IOS = Platform.OS === 'ios';

export function useUnderStatusBarScroll() {
  const insets = useSafeAreaInsets();
  const top = insets.top;
  const scrollRef = useAnimatedRef<ScrollViewInstance>();
  const restingOffset = useSharedValue(IOS ? -top : 0);
  const offset = useScrollOffset(scrollRef, restingOffset);
  const scrollY = useDerivedValue(() => offset.value + (IOS ? top : 0));
  return {
    scrollRef,
    scrollY,
    contentTop: IOS ? 0 : top,
    layoutTop: IOS ? top : 0,
    scrollProps: IOS
      ? {
          contentInset: { top },
          contentOffset: { x: 0, y: -top },
          scrollIndicatorInsets: { top },
        }
      : {},
  };
}
