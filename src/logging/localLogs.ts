import { Directory, File } from 'expo-file-system';
import { AppState, Platform } from 'react-native';
import { childFolder, findFile, resolveBackupRoot } from '../features/backupFolder';
import {
  DEVICE_LOGS_FOLDER,
  LOGS_FOLDER,
  expiredLogFiles,
  logFileName,
  userFolderName,
} from '../features/backupPaths';
import { toIsoDate, todayIso } from '../utils/date';
import { formatLogLine, type LogEntry } from './entries';

const FLUSH_DELAY_MS = 3000;
const MAX_PENDING_LINES = 500;

interface PendingLine {
  folder: string;
  day: string;
  line: string;
}

let pending: PendingLine[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;
let flushing = false;
const folders = new Map<string, Directory>();
const pruned = new Set<string>();

export function saveLocalLog(entry: LogEntry, username: string | null, appVersion: string): void {
  if (Platform.OS === 'web') return;
  pending.push({
    folder: username ? userFolderName(username) : DEVICE_LOGS_FOLDER,
    day: toIsoDate(new Date(entry.at)),
    line: formatLogLine(entry, appVersion),
  });
  if (pending.length > MAX_PENDING_LINES) pending = pending.slice(-MAX_PENDING_LINES);
  if (entry.level === 'error') {
    void flushLocalLogs();
    return;
  }
  if (!timer) {
    timer = setTimeout(() => {
      timer = null;
      void flushLocalLogs();
    }, FLUSH_DELAY_MS);
  }
}

async function logsFolder(folder: string): Promise<Directory> {
  const cached = folders.get(folder);
  if (cached) return cached;
  const root = await resolveBackupRoot({ prompt: false });
  const dir = childFolder(childFolder(root.dir, folder), LOGS_FOLDER);
  folders.set(folder, dir);
  return dir;
}

function prune(dir: Directory, folder: string): void {
  const today = todayIso();
  const key = `${folder}:${today}`;
  if (pruned.has(key)) return;
  pruned.add(key);
  const files = dir.list().filter((entry): entry is File => entry instanceof File);
  const expired = new Set(expiredLogFiles(files.map((file) => file.name), today));
  for (const file of files) if (expired.has(file.name)) file.delete();
}

export async function flushLocalLogs(): Promise<void> {
  if (flushing || pending.length === 0) return;
  flushing = true;
  const batch = pending;
  pending = [];
  try {
    const groups = new Map<string, PendingLine[]>();
    for (const item of batch) {
      const key = `${item.folder}\n${item.day}`;
      groups.set(key, [...(groups.get(key) ?? []), item]);
    }
    for (const lines of groups.values()) {
      const first = lines[0];
      if (!first) continue;
      try {
        const dir = await logsFolder(first.folder);
        prune(dir, first.folder);
        const name = logFileName(first.day);
        const file = findFile(dir, name) ?? dir.createFile(name, 'text/plain');
        file.writeSync(`${lines.map((item) => item.line).join('\n')}\n`, { append: true });
      } catch {
        folders.delete(first.folder);
      }
    }
  } finally {
    flushing = false;
    if (pending.length > 0 && !timer) {
      timer = setTimeout(() => {
        timer = null;
        void flushLocalLogs();
      }, FLUSH_DELAY_MS);
    }
  }
}

export function forgetLogFolders(): void {
  folders.clear();
}

AppState.addEventListener('change', (state) => {
  if (state === 'background') void flushLocalLogs();
});
