import Constants from 'expo-constants';
import { Platform } from 'react-native';

export function resolvePublicUrl(path: string): string {
  return `${resolveApiUrl().replace(/\/api\/v\d+\/?$/, '')}${path}`;
}

export function resolveApiUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  const fromConfig = (Constants.expoConfig?.extra as { apiUrl?: string } | undefined)
    ?.apiUrl;
  let url = fromEnv || fromConfig || 'http://localhost:3000/api/v1';
  if (Platform.OS === 'android') {
    url = url.replace('://localhost', '://10.0.2.2').replace('://127.0.0.1', '://10.0.2.2');
  }
  return url;
}
