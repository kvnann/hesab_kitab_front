import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const SHEET_TOP = 32;

export function useSheetTopInset(): number {
  const insets = useSafeAreaInsets();
  return Platform.OS === 'ios' ? SHEET_TOP : insets.top + 8;
}
