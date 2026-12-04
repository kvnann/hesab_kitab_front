import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { backupApi } from '../api/endpoints';
import type { BackupFile } from '../api/types';
import { getTranslations } from '../i18n';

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
  const backup = await backupApi.create();
  const fileName = fileNameFor(backup.exportedAt);

  const file = new File(Paths.cache, fileName);
  if (file.exists) file.delete();
  file.create();
  file.write(JSON.stringify(backup, null, 2));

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
