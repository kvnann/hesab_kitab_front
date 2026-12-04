import { useMemo } from 'react';
import { useMyDrafts, type Draft } from './drafts';
import { draftCashDelta, draftContactDelta, pendingCash, pendingForContact } from './effects';

function pendingOnly(drafts: Draft[]): Draft[] {
  return drafts.filter((draft) => draft.state === 'pending');
}

export function useKassaDrafts() {
  const mine = useMyDrafts();
  return useMemo(() => {
    const drafts = mine.filter((draft) => draftCashDelta(draft) !== 0);
    return { drafts, pending: pendingCash(pendingOnly(drafts)), count: mine.length };
  }, [mine]);
}

export function useContactDrafts(name: string | undefined) {
  const mine = useMyDrafts();
  return useMemo(() => {
    if (!name) return { drafts: [] as Draft[], pending: 0 };
    const drafts = mine.filter((draft) => draftContactDelta(draft, name) !== 0);
    return { drafts, pending: pendingForContact(pendingOnly(drafts), name) };
  }, [mine, name]);
}

export function useWagonDrafts() {
  const mine = useMyDrafts();
  return useMemo(() => {
    const created = mine.filter((draft) => draft.kind === 'wagon');
    const changes = pendingOnly(mine).filter(
      (draft) => draft.kind === 'wagonLocation' || draft.kind === 'wagonStatus',
    );
    const changed = new Set(
      changes.flatMap((draft) =>
        draft.kind === 'wagonLocation' || draft.kind === 'wagonStatus' ? [draft.wagon.id] : [],
      ),
    );
    return { created, changes, changed };
  }, [mine]);
}
