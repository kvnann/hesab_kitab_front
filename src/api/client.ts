import { useAuthStore } from '../auth/store';
import { tokenStorage } from '../auth/token-storage';
import { resolveApiUrl } from './config';
import { ApiError, createHttpClient } from './http';
import { getTranslations } from '../i18n';
import type { AuthTokens } from './types';

const baseUrl = resolveApiUrl();

export function isRejectedRefresh(status: number): boolean {
  return status === 400 || status === 401 || status === 403;
}

async function refreshTokens(): Promise<boolean> {
  const refreshToken = await tokenStorage.getRefreshToken();
  if (!refreshToken) return false;

  const response = await fetch(`${baseUrl}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });
  if (isRejectedRefresh(response.status)) return false;
  if (!response.ok) {
    throw new ApiError(response.status, getTranslations().errors.requestFailed(response.status));
  }

  const tokens = (await response.json()) as AuthTokens;
  await useAuthStore.getState().setTokens(tokens);
  return true;
}

export const api = createHttpClient({
  baseUrl,
  getAccessToken: () => useAuthStore.getState().accessToken,
  refreshTokens,
  onSessionExpired: () => {
    void useAuthStore.getState().signOut();
  },
});

export { baseUrl as apiBaseUrl };
