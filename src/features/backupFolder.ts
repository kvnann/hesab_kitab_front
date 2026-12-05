import { Directory, File, Paths } from 'expo-file-system';
import { Alert, Platform } from 'react-native';
import { getTranslations } from '../i18n';
import { readPreference, writePreference } from '../utils/preference';
import { BACKUP_ROOT_FOLDER } from './backupPaths';

const ANDROID_FOLDER_KEY = 'hesab_kitab.backup_folder';
const INTERNAL = 'internal';

export type BackupLocation = 'files-app' | 'picked-folder' | 'app-storage';

export interface BackupRoot {
  dir: Directory;
  location: BackupLocation;
}

export function appStorageFolder(): Directory {
  const dir = new Directory(Paths.document, BACKUP_ROOT_FOLDER);
  dir.create({ intermediates: true, idempotent: true });
  return dir;
}

function askForAndroidFolder(): Promise<boolean> {
  const t = getTranslations().backup;
  return new Promise((resolve) => {
    Alert.alert(t.folderPromptTitle, t.folderPromptMessage, [
      { text: t.folderPromptSkip, style: 'cancel', onPress: () => resolve(false) },
      { text: t.folderPromptChoose, onPress: () => resolve(true) },
    ]);
  });
}

export async function pickAndroidFolder(): Promise<string | null> {
  try {
    const picked = await Directory.pickDirectoryAsync();
    return picked.uri;
  } catch {
    return null;
  }
}

export async function saveAndroidFolder(uri: string): Promise<void> {
  await writePreference(ANDROID_FOLDER_KEY, uri);
}

export async function resolveBackupRoot(options: { prompt: boolean }): Promise<BackupRoot> {
  if (Platform.OS !== 'android') {
    return { dir: appStorageFolder(), location: 'files-app' };
  }
  let stored = await readPreference(ANDROID_FOLDER_KEY);
  if (stored === null) {
    if (!options.prompt) return { dir: appStorageFolder(), location: 'app-storage' };
    const wants = await askForAndroidFolder();
    stored = (wants ? await pickAndroidFolder() : null) ?? INTERNAL;
    await writePreference(ANDROID_FOLDER_KEY, stored);
  }
  if (stored === INTERNAL) return { dir: appStorageFolder(), location: 'app-storage' };
  return { dir: new Directory(stored), location: 'picked-folder' };
}

export function childFolder(parent: Directory, name: string): Directory {
  const existing = parent
    .list()
    .find((entry): entry is Directory => entry instanceof Directory && entry.name === name);
  return existing ?? parent.createDirectory(name);
}

export function findFile(dir: Directory, name: string): File | null {
  return (
    dir.list().find((entry): entry is File => entry instanceof File && entry.name === name) ??
    null
  );
}

export function replaceFile(dir: Directory, name: string, mimeType: string, content: string): void {
  findFile(dir, name)?.delete();
  dir.createFile(name, mimeType).writeSync(content);
}
