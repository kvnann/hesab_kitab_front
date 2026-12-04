import { ApiError } from '../api/http';
import { getTranslations } from '../i18n';
import { addDraft, findDraft, updateDraft, type Draft } from './drafts';
import type { DraftPayload } from './effects';
import { isOnlineNow } from './network';
import { showNotice } from './notice';

export function isNetworkFailure(error: unknown): boolean {
  return !(error instanceof ApiError);
}

export function saveDraft(payload: DraftPayload, draftId: string | null): void {
  if (draftId) updateDraft(draftId, payload);
  else addDraft(payload);
  if (isOnlineNow()) return;
  const t = getTranslations();
  showNotice({
    icon: 'cloud-offline-outline',
    tone: 'warning',
    title: t.drafts.savedOffline,
    message: t.drafts.statusPending,
  });
}

export function draftOfKind<K extends Draft['kind']>(
  id: string | undefined,
  kind: K,
): Extract<Draft, { kind: K }> | null {
  const draft = findDraft(typeof id === 'string' ? id : null);
  return draft && draft.kind === kind ? (draft as Extract<Draft, { kind: K }>) : null;
}
