import { Stack } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import {
  backupIfNewDay,
  cancelAutoBackup,
  useAutoBackupStore,
} from '../../src/features/autoBackup';
import { useEnsureDollarPrimary } from '../../src/features/queries';
import { useTheme } from '../../src/theme/theme';

export default function AppLayout() {
  const { colors } = useTheme();
  useEnsureDollarPrimary();

  useEffect(() => {
    void backupIfNewDay();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void backupIfNewDay();
    });
    return () => {
      subscription.remove();
      cancelAutoBackup();
      useAutoBackupStore.setState({ lastSavedAt: null, location: null, failed: false });
    };
  }, []);

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.bg.base },
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="new-operation" options={{ presentation: 'modal' }} />
      <Stack.Screen name="new-wagon" options={{ presentation: 'modal' }} />
      <Stack.Screen name="kassa-add" options={{ presentation: 'modal' }} />
      <Stack.Screen name="cash-entry" options={{ presentation: 'modal' }} />
      <Stack.Screen name="contact/[id]/info" options={{ presentation: 'modal' }} />
      <Stack.Screen name="drafts" options={{ presentation: 'modal' }} />
    </Stack>
  );
}
