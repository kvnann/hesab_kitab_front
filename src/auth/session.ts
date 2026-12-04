import { apiBaseUrl, isRejectedRefresh } from '../api/client';
import { authApi, usersApi } from '../api/endpoints';
import type { AuthTokens } from '../api/types';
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
      headers: { 'Content-Type': 'application/json' },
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
  } catch {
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
