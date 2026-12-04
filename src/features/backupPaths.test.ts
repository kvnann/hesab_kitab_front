import { describe, expect, it } from 'vitest';
import {
  DEVICE_LOGS_FOLDER,
  backupFileName,
  expiredLogFiles,
  isLegacyBackupOf,
  logFileName,
  userFolderName,
} from './backupPaths';

describe('backup paths', () => {
  it('gives every account its own folder', () => {
    expect(userFolderName('kanan')).toBe('kanan');
    expect(userFolderName('ali.veli')).toBe('ali.veli');
    expect(userFolderName('ali_veli')).toBe('ali_veli');
    expect(userFolderName('.hidden')).toBe('_hidden');
    expect(userFolderName('')).toBe('user');
    expect(userFolderName('x')).not.toBe(DEVICE_LOGS_FOLDER);
  });

  it('keeps the existing backup file name', () => {
    expect(backupFileName('kanan', '2026-12-05')).toBe('hesab-kitab-kanan-2026-12-05.json');
  });

  it('recognises old root-level backups of exactly this user', () => {
    expect(isLegacyBackupOf('hesab-kitab-ali-2026-12-01.json', 'ali')).toBe(true);
    expect(isLegacyBackupOf('hesab-kitab-ali-2-2026-12-01.json', 'ali')).toBe(false);
    expect(isLegacyBackupOf('hesab-kitab-ali-2-2026-12-01.json', 'ali-2')).toBe(true);
    expect(isLegacyBackupOf('hesab-kitab-ali-notes.json', 'ali')).toBe(false);
    expect(isLegacyBackupOf('hesab-kitab-ehtiyat-2026-12-01T10-00.json', 'ali')).toBe(false);
  });

  it('names one log file per day and expires those older than 30 days', () => {
    expect(logFileName('2026-12-05')).toBe('2026-12-05.txt');
    expect(
      expiredLogFiles(
        ['2026-11-04.txt', '2026-11-05.txt', '2026-12-05.txt', 'notes.txt', '2026-10-01.json'],
        '2026-12-05',
      ),
    ).toEqual(['2026-11-04.txt']);
  });
});
