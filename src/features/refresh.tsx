import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import { Platform, RefreshControl } from 'react-native';
import { useTheme } from '../theme/theme';

export function usePullToRefresh() {
  const queryClient = useQueryClient();
  const { colors } = useTheme();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void queryClient
      .refetchQueries({ type: 'active' })
      .finally(() => setRefreshing(false));
  }, [queryClient]);

  return {
    refreshControl: (
      <RefreshControl
        refreshing={refreshing}
        onRefresh={onRefresh}
        tintColor={colors.accent.lime}
        colors={[colors.accent.lime]}
        progressBackgroundColor={colors.bg.base}
      />
    ),
    overScrollMode: 'always' as const,
    alwaysBounceVertical: true,
    contentInsetAdjustmentBehavior: 'never' as const,
    progressViewOffset: Platform.OS === 'android' ? 24 : undefined,
  };
}
