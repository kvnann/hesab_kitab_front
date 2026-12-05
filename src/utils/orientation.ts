import { lockAsync, OrientationLock } from 'expo-screen-orientation';
import { Dimensions, Platform } from 'react-native';

const TABLET_MIN_SIDE = 600;

export function isPhoneScreen(width: number, height: number): boolean {
  return Math.min(width, height) < TABLET_MIN_SIDE;
}

export function lockPhonesToPortrait(): void {
  if (Platform.OS === 'web') return;
  const { width, height } = Dimensions.get('screen');
  if (!isPhoneScreen(width, height)) return;
  void lockAsync(OrientationLock.PORTRAIT_UP).catch(() => undefined);
}
