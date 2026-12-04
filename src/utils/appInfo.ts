import Constants from 'expo-constants';
import { Platform } from 'react-native';

export const appVersion = Constants.expoConfig?.version ?? 'dev';
export const platformLabel = `${Platform.OS} ${String(Platform.Version)}`.slice(0, 40);
