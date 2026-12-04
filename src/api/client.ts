import { useAuthStore } from '../auth/store';
import { tokenStorage } from '../auth/token-storage';
import { resolveApiUrl } from './config';
import { ApiError, createHttpClient } from './http';
import { getTranslations } from '../i18n';
import { clientHeaders, log, newRequestId, reportApiFailure } from '../logging/logger';
import type { AuthTokens } from './types';

const baseUrl = resolveApiUrl();

export function isRejectedRefresh(status: number): boolean {
  return status === 400 || status === 401 || status === 403;
}

async function refreshTokens(): Promise<boolean> {
  const refreshToken = await tokenStorage.getRefreshToken();
  if (!refreshToken) return false;

  const requestId = newRequestId();
  const response = await fetch(`${baseUrl}/auth/refresh`, {
    method: 'POST',
    headers: { ...clientHeaders(), 'Content-Type': 'application/json', 'X-Request-Id': requestId },
    body: JSON.stringify({ refreshToken }),
  });
  if (isRejectedRefresh(response.status)) {
    log.info('refresh_rejected', `Refresh rejected (${response.status})`, { requestId });
    return false;
  }
  if (!response.ok) {
    reportApiFailure({
      method: 'POST',
      path: '/auth/refresh',
      status: response.status,
      requestId,
      message: `HTTP ${response.status}`,
    });
    throw new ApiError(
      response.status,
      getTranslations().errors.requestFailed(response.status),
      requestId,
    );
  }

  const tokens = (await response.json()) as AuthTokens;
  await useAuthStore.getState().setTokens(tokens);
  return true;
}

export const api = createHttpClient({
  baseUrl,
  getAccessToken: () => useAuthStore.getState().accessToken,
  refreshTokens,
  newRequestId,
  clientHeaders,
  onFailure: reportApiFailure,
  onSessionExpired: () => {
    log.info('session_expired', 'Session expired, signed out');
    void useAuthStore.getState().signOut();
  },
});

export { baseUrl as apiBaseUrl };
