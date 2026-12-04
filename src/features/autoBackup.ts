import { File, type Directory } from 'expo-file-system';
import { Platform } from 'react-native';
import { create } from 'zustand';
import { backupApi } from '../api/endpoints';
import type { BackupFile } from '../api/types';
import { useAuthStore } from '../auth/store';
import { forgetLogFolders } from '../logging/localLogs';
import { log } from '../logging/logger';
import { appVersion, platformLabel } from '../utils/appInfo';
import { toIsoDate, todayIso } from '../utils/date';
import { readPreference, writePreference } from '../utils/preference';
import {
  appStorageFolder,
  childFolder,
  pickAndroidFolder,
  replaceFile,
  resolveBackupRoot,
  saveAndroidFolder,
  type BackupLocation,
} from './backupFolder';
import { backupFileName, isLegacyBackupOf, userFolderName } from './backupPaths';

export type { BackupLocation } from './backupFolder';

const DEBOUNCE_MS = 4000;
const lastSavedKey = (userId: string) => `hesab_kitab.backup_last.${userId}`;
const movedKey = (userId: string) => `hesab_kitab.backup_moved.${userId}`;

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

type PendingDraftsProvider = (userId: string) => unknown[];
let pendingDraftsOf: PendingDraftsProvider = () => [];

export function setPendingDraftsProvider(provider: PendingDraftsProvider): void {
  pendingDraftsOf = provider;
}

export function withDeviceDetails(backup: BackupFile, userId: string): BackupFile {
  return {
    ...backup,
    device: { savedAt: new Date().toISOString(), appVersion, platform: platformLabel },
    pendingDrafts: pendingDraftsOf(userId),
  };
}

async function moveLegacyFiles(
  root: Directory,
  userDir: Directory,
  userId: string,
  username: string,
): Promise<void> {
  if ((await readPreference(movedKey(userId))) !== null) return;
  try {
    const legacy = root
      .list()
      .filter(
        (entry): entry is File => entry instanceof File && isLegacyBackupOf(entry.name, username),
      );
    for (const file of legacy) {
      await file.move(userDir).catch((error: unknown) => {
        log.warn('backup_move_failed', 'Could not move an old backup into the user folder', {
          error,
          details: { file: file.name },
        });
      });
    }
  } catch (error) {
    log.warn('backup_move_failed', 'Could not list old backups', { error });
  }
  await writePreference(movedKey(userId), new Date().toISOString());
}

async function backupOnce(): Promise<void> {
  const { status, user } = useAuthStore.getState();
  if (status !== 'authed' || !user) return;

  const backup = withDeviceDetails(await backupApi.create(), user.id);
  const json = JSON.stringify(backup, null, 2);
  const name = backupFileName(user.username, todayIso());

  const root = await resolveBackupRoot({ prompt: true });
  let location = root.location;
  try {
    const userDir = childFolder(root.dir, userFolderName(user.username));
    await moveLegacyFiles(root.dir, userDir, user.id, user.username);
    replaceFile(userDir, name, 'application/json', json);
  } catch (error) {
    if (root.location !== 'picked-folder') throw error;
    log.warn('backup_folder_unavailable', 'Chosen backup folder failed, saved in app storage', {
      error,
    });
    replaceFile(
      childFolder(appStorageFolder(), userFolderName(user.username)),
      name,
      'application/json',
      json,
    );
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
    .catch((error: unknown) => {
      log.warn('auto_backup_failed', 'Automatic backup failed', { error });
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
  await saveAndroidFolder(uri);
  forgetLogFolders();
  await runAutoBackup();
  return true;
}
