import { apiBaseUrl, isRejectedRefresh } from '../api/client';
import { authApi, usersApi } from '../api/endpoints';
import type { AuthTokens } from '../api/types';
import { clientHeaders, log, newRequestId } from '../logging/logger';
import { readCachedUser, useAuthStore } from './store';
import { tokenStorage } from './token-storage';

export async function bootstrapSession(): Promise<void> {
  const store = useAuthStore.getState();
  const refreshToken = await tokenStorage.getRefreshToken();
  if (!refreshToken) {
    await store.signOut();
    return;
  }
  try {
    const response = await fetch(`${apiBaseUrl}/auth/refresh`, {
      method: 'POST',
      headers: {
        ...clientHeaders(),
        'Content-Type': 'application/json',
        'X-Request-Id': newRequestId(),
      },
      body: JSON.stringify({ refreshToken }),
    });
    if (isRejectedRefresh(response.status)) {
      await store.signOut();
      return;
    }
    if (!response.ok) throw new Error(`refresh ${response.status}`);
    const tokens = (await response.json()) as AuthTokens;
    await store.setTokens(tokens);
    const user = await usersApi.me();
    store.setUser(user);
    store.markAuthed();
  } catch (error) {
    log.info('session_restore_offline', 'Session restore failed, using the cached user', {
      error,
    });
    const cached = store.user ?? (await readCachedUser());
    if (!cached) {
      useAuthStore.setState({ status: 'guest' });
      return;
    }
    store.setUser(cached);
    store.markAuthed();
  }
}

export async function signOutEverywhere(): Promise<void> {
  const refreshToken = await tokenStorage.getRefreshToken();
  if (refreshToken) {
    await authApi.logout(refreshToken).catch(() => undefined);
  }
  await useAuthStore.getState().signOut();
}
