import { create } from 'zustand';
import type { AuthTokens, User } from '../api/types';
import { readPreference, removePreference, writePreference } from '../utils/preference';
import { tokenStorage } from './token-storage';

const CACHED_USER_KEY = 'hesab_kitab.cached_user';

export async function readCachedUser(): Promise<User | null> {
  const raw = await readPreference(CACHED_USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

export type AuthStatus = 'loading' | 'authed' | 'guest';

interface AuthState {
  status: AuthStatus;
  user: User | null;
  accessToken: string | null;
  setSession: (user: User, tokens: AuthTokens) => Promise<void>;
  setTokens: (tokens: AuthTokens) => Promise<void>;
  setUser: (user: User) => void;
  markAuthed: () => void;
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  status: 'loading',
  user: null,
  accessToken: null,

  async setSession(user, tokens) {
    await tokenStorage.setRefreshToken(tokens.refreshToken);
    void writePreference(CACHED_USER_KEY, JSON.stringify(user));
    set({ user, accessToken: tokens.accessToken, status: 'authed' });
  },

  async setTokens(tokens) {
    await tokenStorage.setRefreshToken(tokens.refreshToken);
    set({ accessToken: tokens.accessToken });
  },

  setUser(user) {
    void writePreference(CACHED_USER_KEY, JSON.stringify(user));
    set({ user });
  },

  markAuthed() {
    set({ status: 'authed' });
  },

  async signOut() {
    await tokenStorage.clearRefreshToken();
    await removePreference(CACHED_USER_KEY);
    set({ user: null, accessToken: null, status: 'guest' });
  },
}));
