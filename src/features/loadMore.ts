import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

const LOAD_MORE_THRESHOLD = 400;

export function useLoadMoreOnScroll(paged: {
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => Promise<unknown>;
}) {
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = paged;

  function onScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    if (!hasNextPage || isFetchingNextPage) return;
    const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
    const distanceFromEnd = contentSize.height - (layoutMeasurement.height + contentOffset.y);
    if (distanceFromEnd < LOAD_MORE_THRESHOLD) void fetchNextPage();
  }

  return { onScroll, scrollEventThrottle: 100 };
}
