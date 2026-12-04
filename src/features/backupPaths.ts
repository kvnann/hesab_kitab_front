export const BACKUP_ROOT_FOLDER = 'Backups';
export const DEVICE_LOGS_FOLDER = 'Device logs';
export const LOGS_FOLDER = 'logs';
export const LOG_KEEP_DAYS = 30;

export function safeName(username: string): string {
  const cleaned = username.replace(/[^A-Za-z0-9_-]/g, '_');
  return cleaned || 'user';
}

export function userFolderName(username: string): string {
  const cleaned = username.replace(/[^A-Za-z0-9._-]/g, '_').replace(/^\./, '_');
  return cleaned || 'user';
}

export function backupFileName(username: string, day: string): string {
  return `hesab-kitab-${safeName(username)}-${day}.json`;
}

export function isLegacyBackupOf(fileName: string, username: string): boolean {
  const prefix = `hesab-kitab-${safeName(username)}-`;
  if (!fileName.startsWith(prefix)) return false;
  return /^\d{4}-\d{2}-\d{2}\.json$/.test(fileName.slice(prefix.length));
}

export function logFileName(day: string): string {
  return `${day}.txt`;
}

export function expiredLogFiles(names: string[], today: string, keepDays = LOG_KEEP_DAYS): string[] {
  const cutoff = new Date(`${today}T00:00:00Z`);
  cutoff.setUTCDate(cutoff.getUTCDate() - keepDays);
  const cutoffDay = cutoff.toISOString().slice(0, 10);
  return names.filter((name) => {
    const match = /^(\d{4}-\d{2}-\d{2})\.txt$/.exec(name);
    return match !== null && (match[1] ?? '') < cutoffDay;
  });
}
