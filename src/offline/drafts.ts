import { File, Paths } from 'expo-file-system';
import { useMemo } from 'react';
import { create } from 'zustand';
import { transactionsApi, wagonsApi } from '../api/endpoints';
import { ApiError, isRetryableError } from '../api/http';
import { useAuthStore } from '../auth/store';
import { setPendingDraftsProvider } from '../features/autoBackup';
import { queryClient } from '../features/queryClient';
import { getTranslations } from '../i18n';
import { log } from '../logging/logger';
import { newClientId } from '../utils/id';
import type { DraftPayload } from './effects';
import { isOnlineNow } from './network';
import { showNotice } from './notice';

export type DraftState = 'pending' | 'failed';

export type Draft = DraftPayload & {
  id: string;
  userId: string;
  createdAt: string;
  state: DraftState;
  error: string | null;
};

export type UploadedDraft = Draft & { uploadedAt: string };

interface DraftsStore {
  drafts: Draft[];
  uploaded: UploadedDraft[];
  syncing: boolean;
}

export const useDraftsStore = create<DraftsStore>(() => ({
  drafts: [],
  uploaded: [],
  syncing: false,
}));

const DRAFTS_FILE = 'offline-drafts.json';
const BROKEN_DRAFTS_FILE = 'offline-drafts.broken.json';
const SYNC_NOTICE_MS = 6000;

function draftsFile(): File {
  return new File(Paths.document, DRAFTS_FILE);
}

function persist(drafts: Draft[]): void {
  try {
    const file = draftsFile();
    if (!file.exists) file.create();
    file.writeSync(JSON.stringify(drafts));
  } catch (error) {
    log.error('drafts_save_failed', '', { error, details: { count: drafts.length } });
  }
}

function keepBrokenCopy(text: string): void {
  try {
    const file = new File(Paths.document, BROKEN_DRAFTS_FILE);
    if (!file.exists) file.create();
    file.writeSync(text);
  } catch (error) {
    log.error('drafts_backup_failed', '', { error });
  }
}

export async function hydrateDrafts(): Promise<void> {
  let text = '';
  try {
    const file = draftsFile();
    if (!file.exists) return;
    text = await file.text();
    const parsed = JSON.parse(text) as Draft[];
    if (Array.isArray(parsed)) {
      useDraftsStore.setState({ drafts: parsed.map(withClientId) });
    } else {
      keepBrokenCopy(text);
      log.error('drafts_unreadable', 'Drafts file is not a list', { details: { size: text.length } });
    }
  } catch (error) {
    if (text) keepBrokenCopy(text);
    log.error('drafts_load_failed', '', { error, details: { size: text.length } });
  }
}

function describeDraft(draft: Draft): { kind: string; draftId: string; clientId: string | null } {
  const clientId =
    draft.kind === 'transaction' || draft.kind === 'wagon'
      ? (draft.body.id ?? null)
      : draft.wagon.id;
  return { kind: draft.kind, draftId: draft.id, clientId };
}

setPendingDraftsProvider((userId) =>
  useDraftsStore.getState().drafts.filter((draft) => draft.userId === userId),
);

useDraftsStore.subscribe((state, previous) => {
  if (state.drafts !== previous.drafts) persist(state.drafts);
});

function withClientId(draft: Draft): Draft {
  if (draft.kind === 'transaction' && !draft.body.id) {
    return { ...draft, body: { ...draft.body, id: newClientId() } };
  }
  if (draft.kind === 'wagon' && !draft.body.id) {
    return { ...draft, body: { ...draft.body, id: newClientId() } };
  }
  return draft;
}

function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function currentUserId(): string | null {
  return useAuthStore.getState().user?.id ?? null;
}

function sameTarget(draft: Draft, payload: DraftPayload): boolean {
  if (draft.kind === 'wagonLocation' && payload.kind === 'wagonLocation') {
    return draft.wagon.id === payload.wagon.id;
  }
  if (draft.kind === 'wagonStatus' && payload.kind === 'wagonStatus') {
    return draft.wagon.id === payload.wagon.id;
  }
  return false;
}

function isNoOp(payload: DraftPayload): boolean {
  if (payload.kind === 'wagonLocation') return payload.wagon.location === payload.location;
  if (payload.kind === 'wagonStatus') return payload.wagon.status === payload.status;
  return false;
}

export function addDraft(payload: DraftPayload): void {
  const userId = currentUserId();
  if (!userId) return;
  const rest = useDraftsStore
    .getState()
    .drafts.filter((draft) => !(draft.userId === userId && sameTarget(draft, payload)));
  const drafts = isNoOp(payload)
    ? rest
    : [
        ...rest,
        withClientId({
          ...payload,
          id: newId(),
          userId,
          createdAt: new Date().toISOString(),
          state: 'pending' as const,
          error: null,
        }),
      ];
  useDraftsStore.setState({ drafts });
}

export function updateDraft(id: string, payload: DraftPayload): void {
  useDraftsStore.setState((state) => ({
    drafts: state.drafts.map((draft) =>
      draft.id === id ? { ...draft, ...payload, state: 'pending', error: null } : draft,
    ),
  }));
  void syncDrafts();
}

export function removeDraft(id: string): void {
  const draft = findDraft(id);
  if (draft) {
    log.info('draft_discarded', 'Offline draft deleted by the user', {
      details: { ...describeDraft(draft), state: draft.state, createdAt: draft.createdAt },
    });
  }
  useDraftsStore.setState((state) => ({
    drafts: state.drafts.filter((draft) => draft.id !== id),
  }));
}

export function retryDraft(id: string): void {
  useDraftsStore.setState((state) => ({
    drafts: state.drafts.map((draft) =>
      draft.id === id ? { ...draft, state: 'pending', error: null } : draft,
    ),
  }));
  void syncDrafts();
}

export function clearUploaded(): void {
  useDraftsStore.setState({ uploaded: [] });
}

export function findDraft(id: string | null): Draft | null {
  if (!id) return null;
  return useDraftsStore.getState().drafts.find((draft) => draft.id === id) ?? null;
}

async function send(draft: Draft): Promise<void> {
  switch (draft.kind) {
    case 'transaction':
      await transactionsApi.create(draft.body);
      return;
    case 'wagon':
      await wagonsApi.create(draft.body);
      return;
    case 'wagonLocation':
      await wagonsApi.setLocation(draft.wagon.id, draft.location);
      return;
    case 'wagonStatus':
      await wagonsApi.setStatus(draft.wagon.id, draft.status);
      return;
  }
}

export async function syncDrafts(): Promise<void> {
  const userId = currentUserId();
  const { drafts, syncing } = useDraftsStore.getState();
  if (syncing || !userId || !isOnlineNow()) return;
  if (useAuthStore.getState().status !== 'authed') return;
  const queue = drafts.filter((draft) => draft.userId === userId && draft.state === 'pending');
  if (queue.length === 0) return;

  useDraftsStore.setState({ syncing: true });
  let uploadedCount = 0;
  let failedCount = 0;

  for (const draft of queue) {
    try {
      await send(draft);
      uploadedCount += 1;
      log.info('draft_uploaded', 'Offline draft uploaded', {
        details: { ...describeDraft(draft), createdAt: draft.createdAt },
      });
      useDraftsStore.setState((state) => ({
        drafts: state.drafts.filter((item) => item.id !== draft.id),
        uploaded: [{ ...draft, uploadedAt: new Date().toISOString() }, ...state.uploaded],
      }));
    } catch (error) {
      if (isRetryableError(error) || !(error instanceof Error)) {
        log.info('draft_upload_paused', 'Upload paused, will retry', {
          error,
          details: describeDraft(draft),
          requestId: error instanceof ApiError ? error.requestId : null,
        });
        break;
      }
      failedCount += 1;
      log.warn('draft_rejected', error.message, {
        details: {
          ...describeDraft(draft),
          status: error instanceof ApiError ? error.status : null,
        },
        requestId: error instanceof ApiError ? error.requestId : null,
      });
      useDraftsStore.setState((state) => ({
        drafts: state.drafts.map((item) =>
          item.id === draft.id ? { ...item, state: 'failed', error: error.message } : item,
        ),
      }));
    }
  }

  useDraftsStore.setState({ syncing: false });
  if (uploadedCount === 0 && failedCount === 0) return;

  void queryClient.invalidateQueries();
  const t = getTranslations();
  showNotice(
    {
      icon: failedCount > 0 ? 'alert-circle-outline' : 'cloud-done-outline',
      tone: failedCount > 0 ? 'danger' : 'success',
      title:
        failedCount > 0
          ? t.drafts.syncedWithErrors(uploadedCount, failedCount)
          : t.drafts.synced(uploadedCount),
      message: t.drafts.tapToReview,
      opensDrafts: true,
    },
    SYNC_NOTICE_MS,
  );
}

export function hasPendingDrafts(): boolean {
  const userId = currentUserId();
  return useDraftsStore
    .getState()
    .drafts.some((draft) => draft.userId === userId && draft.state === 'pending');
}

export function useMyDrafts(): Draft[] {
  const drafts = useDraftsStore((state) => state.drafts);
  const userId = useAuthStore((state) => state.user?.id ?? null);
  return useMemo(() => drafts.filter((draft) => draft.userId === userId), [drafts, userId]);
}

export function usePendingDrafts(): Draft[] {
  const mine = useMyDrafts();
  return useMemo(() => mine.filter((draft) => draft.state === 'pending'), [mine]);
}

export function useMyUploaded(): UploadedDraft[] {
  const uploaded = useDraftsStore((state) => state.uploaded);
  const userId = useAuthStore((state) => state.user?.id ?? null);
  return useMemo(() => uploaded.filter((draft) => draft.userId === userId), [uploaded, userId]);
}
