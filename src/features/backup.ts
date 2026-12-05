import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { backupApi } from '../api/endpoints';
import { ApiError } from '../api/http';
import type { BackupFile, RestoreResult } from '../api/types';
import { getTranslations } from '../i18n';
import { useAuthStore } from '../auth/store';
import { scheduleAutoBackup, withDeviceDetails } from './autoBackup';
import { parseBackupText, type BackupFileSummary } from './backupFile';
import { queryClient } from './queryClient';

export interface BackupResult {
  backup: BackupFile;
  uri: string;
  fileName: string;
  shared: boolean;
}

function fileNameFor(exportedAt: string): string {
  const stamp = exportedAt.replace(/[:.]/g, '-').slice(0, 16);
  return `hesab-kitab-ehtiyat-${stamp}.json`;
}

export async function createAndShareBackup(): Promise<BackupResult> {
  const exported = await backupApi.create();
  const userId = useAuthStore.getState().user?.id;
  const backup = userId ? withDeviceDetails(exported, userId) : exported;
  const fileName = fileNameFor(backup.exportedAt);

  const file = new File(Paths.cache, fileName);
  if (file.exists) file.delete();
  file.create();
  file.writeSync(JSON.stringify(backup, null, 2));

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/json',
      UTI: 'public.json',
      dialogTitle: getTranslations().settings.backupShareTitle,
    });
  }

  return { backup, uri: file.uri, fileName, shared: canShare };
}

export type PickedBackup =
  | { canceled: true }
  | { canceled: false; file: unknown; summary: BackupFileSummary };

export async function pickBackupFile(): Promise<PickedBackup> {
  const picked = await File.pickFileAsync();
  if (picked.canceled) return { canceled: true };
  const parsed = parseBackupText(await picked.result.text());
  if (!parsed) throw new Error(getTranslations().settings.restoreInvalid);
  return { canceled: false, ...parsed };
}

export async function restoreBackup(file: unknown): Promise<RestoreResult> {
  try {
    const result = await backupApi.restore(file);
    await queryClient.invalidateQueries();
    scheduleAutoBackup();
    return result;
  } catch (error) {
    const t = getTranslations();
    if (error instanceof ApiError && error.status === 409) throw new Error(t.settings.restoreNotEmpty);
    if (error instanceof ApiError && error.status === 400) {
      throw new Error(`${t.settings.restoreInvalid}\n${error.message}`);
    }
    throw error;
  }
}
