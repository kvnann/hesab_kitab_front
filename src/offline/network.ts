import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';
import { onlineManager } from '@tanstack/react-query';
import { create } from 'zustand';
import { getTranslations } from '../i18n';
import { showNotice } from './notice';

interface NetworkState {
  online: boolean;
}

export const useNetworkStore = create<NetworkState>(() => ({ online: true }));

export function isOnlineNow(): boolean {
  return useNetworkStore.getState().online;
}

function isConnected(state: NetInfoState): boolean {
  return state.isConnected !== false && state.isInternetReachable !== false;
}

let started = false;

export function startNetworkWatch(onBackOnline: () => void): void {
  if (started) return;
  started = true;
  let known = false;
  NetInfo.addEventListener((state) => {
    const online = isConnected(state);
    const wasKnown = known;
    if (wasKnown && useNetworkStore.getState().online === online) return;
    known = true;
    useNetworkStore.setState({ online });
    onlineManager.setOnline(online);
    if (!online) {
      showNotice({
        icon: 'cloud-offline-outline',
        tone: 'default',
        title: getTranslations().network.offline,
      });
    } else if (wasKnown) {
      onBackOnline();
    }
  });
}

export function requireOnline(): boolean {
  if (isOnlineNow()) return true;
  showNotice({
    icon: 'cloud-offline-outline',
    tone: 'danger',
    title: getTranslations().drafts.needsInternet,
  });
  return false;
}
