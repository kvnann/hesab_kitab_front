import { Directory, File, Paths } from 'expo-file-system';
import { Alert, Platform } from 'react-native';
import { create } from 'zustand';
import { backupApi } from '../api/endpoints';
import { useAuthStore } from '../auth/store';
import { getTranslations } from '../i18n';
import { toIsoDate, todayIso } from '../utils/date';
import { readPreference, writePreference } from '../utils/preference';


const DEBOUNCE_MS = 4000;
const FOLDER_NAME = 'Backups';
const ANDROID_FOLDER_KEY = 'hesab_kitab.backup_folder';
const INTERNAL = 'internal';
const lastSavedKey = (userId: string) => `hesab_kitab.backup_last.${userId}`;

export type BackupLocation = 'files-app' | 'picked-folder' | 'app-storage';

interface AutoBackupState {
  lastSavedAt: string | null;
  location: BackupLocation | null;
  failed: boolean;
}

export const useAutoBackupStore = create<AutoBackupState>(() => ({
  lastSavedAt: null,
  location: null,
  failed: false,
}));

export function backupFileName(username: string, day: string): string {
  const safeName = username.replace(/[^A-Za-z0-9_-]/g, '_');
  return `hesab-kitab-${safeName}-${day}.json`;
}

function appStorageFolder(): Directory {
  const dir = new Directory(Paths.document, FOLDER_NAME);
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

async function pickAndroidFolder(): Promise<string | null> {
  try {
    const picked = await Directory.pickDirectoryAsync();
    return picked.uri;
  } catch {
    return null;
  }
}

async function resolveFolder(): Promise<{ dir: Directory; location: BackupLocation }> {
  if (Platform.OS !== 'android') {
    return { dir: appStorageFolder(), location: 'files-app' };
  }
  let stored = await readPreference(ANDROID_FOLDER_KEY);
  if (stored === null) {
    const wants = await askForAndroidFolder();
    stored = (wants ? await pickAndroidFolder() : null) ?? INTERNAL;
    await writePreference(ANDROID_FOLDER_KEY, stored);
  }
  if (stored === INTERNAL) return { dir: appStorageFolder(), location: 'app-storage' };
  return { dir: new Directory(stored), location: 'picked-folder' };
}

function writeInto(dir: Directory, name: string, json: string): void {
  const existing = dir.list().find((entry) => entry instanceof File && entry.name === name);
  if (existing) existing.delete();
  const file = dir.createFile(name, 'application/json');
  file.write(json);
}

async function backupOnce(): Promise<void> {
  const { status, user } = useAuthStore.getState();
  if (status !== 'authed' || !user) return;

  const backup = await backupApi.create();
  const json = JSON.stringify(backup, null, 2);
  const name = backupFileName(user.username, todayIso());

  const target = await resolveFolder();
  let location = target.location;
  try {
    writeInto(target.dir, name, json);
  } catch (error) {
    if (target.location !== 'picked-folder') throw error;
    writeInto(appStorageFolder(), name, json);
    location = 'app-storage';
  }

  const savedAt = new Date().toISOString();
  await writePreference(lastSavedKey(user.id), savedAt);
  useAutoBackupStore.setState({ lastSavedAt: savedAt, location, failed: false });
}

let timer: ReturnType<typeof setTimeout> | null = null;
let running: Promise<void> | null = null;
let runAgain = false;

export function runAutoBackup(): Promise<void> {
  if (Platform.OS === 'web') return Promise.resolve();
  if (running) {
    runAgain = true;
    return running;
  }
  running = backupOnce()
    .catch(() => {
      useAutoBackupStore.setState({ failed: true });
    })
    .finally(() => {
      running = null;
      if (runAgain) {
        runAgain = false;
        void runAutoBackup();
      }
    });
  return running;
}

export function scheduleAutoBackup(): void {
  if (Platform.OS === 'web') return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    void runAutoBackup();
  }, DEBOUNCE_MS);
}

export function cancelAutoBackup(): void {
  if (timer) clearTimeout(timer);
  timer = null;
}

export async function backupIfNewDay(): Promise<void> {
  const user = useAuthStore.getState().user;
  if (!user || Platform.OS === 'web') return;
  const lastSavedAt = await readPreference(lastSavedKey(user.id));
  if (lastSavedAt && !useAutoBackupStore.getState().lastSavedAt) {
    useAutoBackupStore.setState({ lastSavedAt });
  }
  if (lastSavedAt && toIsoDate(new Date(lastSavedAt)) === todayIso()) return;
  await runAutoBackup();
}

export async function chooseAndroidBackupFolder(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  const uri = await pickAndroidFolder();
  if (!uri) return false;
  await writePreference(ANDROID_FOLDER_KEY, uri);
  await runAutoBackup();
  return true;
}
