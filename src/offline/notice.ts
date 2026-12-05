import type { Ionicons } from '@expo/vector-icons';
import { create } from 'zustand';

export type NoticeTone = 'default' | 'success' | 'warning' | 'danger';

export interface Notice {
  id: number;
  icon: keyof typeof Ionicons.glyphMap;
  tone: NoticeTone;
  title: string;
  message?: string;
  opensDrafts?: boolean;
}

interface NoticeState {
  notice: Notice | null;
  visible: boolean;
}

export const useNoticeStore = create<NoticeState>(() => ({ notice: null, visible: false }));

const DEFAULT_DURATION_MS = 3500;
let hideTimer: ReturnType<typeof setTimeout> | null = null;
let nextId = 1;

export function showNotice(notice: Omit<Notice, 'id'>, durationMs = DEFAULT_DURATION_MS): void {
  if (hideTimer) clearTimeout(hideTimer);
  useNoticeStore.setState({ notice: { ...notice, id: nextId++ }, visible: true });
  hideTimer = setTimeout(hideNotice, durationMs);
}

export function hideNotice(): void {
  if (hideTimer) clearTimeout(hideTimer);
  hideTimer = null;
  useNoticeStore.setState({ visible: false });
}

export function showError(message: string): void {
  showNotice({ icon: 'alert-circle', tone: 'danger', title: message });
}
