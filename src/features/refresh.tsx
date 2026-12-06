import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import { Platform } from 'react-native';
import { RefreshControl } from 'react-native-gesture-handler';
import { useTheme } from '../theme/theme';

export function usePullToRefresh(topInset = 0) {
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
        progressViewOffset={Platform.OS === 'android' ? topInset + 24 : undefined}
      />
    ),
    overScrollMode: 'always' as const,
    alwaysBounceVertical: true,
    contentInsetAdjustmentBehavior: 'never' as const,
  };
}
