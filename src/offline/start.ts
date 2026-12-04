import { AppState } from 'react-native';
import { useAuthStore } from '../auth/store';
import { queryClient } from '../features/queryClient';
import { getTranslations } from '../i18n';
import { hasPendingDrafts, syncDrafts } from './drafts';
import { startNetworkWatch } from './network';
import { showNotice } from './notice';

let started = false;

export function startOfflineSupport(): void {
  if (started) return;
  started = true;

  startNetworkWatch(() => {
    if (hasPendingDrafts()) {
      void syncDrafts();
      return;
    }
    showNotice(
      { icon: 'cloud-done-outline', tone: 'success', title: getTranslations().network.backOnline },
      2000,
    );
    void queryClient.invalidateQueries();
  });

  AppState.addEventListener('change', (state) => {
    if (state === 'active') void syncDrafts();
  });

  useAuthStore.subscribe((state, previous) => {
    if (state.status === 'authed' && previous.status !== 'authed') void syncDrafts();
  });
}
