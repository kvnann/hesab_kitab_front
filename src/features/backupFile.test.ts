import { describe, expect, it } from 'vitest';
import { parseBackupText, summarizeBackupFile } from './backupFile';

const file = {
  format: 'hesab-kitab-backup',
  version: 2,
  exportedAt: '2026-12-04T10:00:00.000Z',
  user: { username: 'kanan', fullName: 'K', note: null },
  contacts: [{}, {}],
  wagons: [{}],
  transactions: [{}, {}, {}],
};

describe('summarizeBackupFile', () => {
  it('counts the records of an exported backup', () => {
    expect(summarizeBackupFile(file)).toEqual({
      exportedAt: '2026-12-04T10:00:00.000Z',
      username: 'kanan',
      contacts: 2,
      wagons: 1,
      transactions: 3,
    });
  });

  it('rejects anything that is not a backup', () => {
    expect(summarizeBackupFile(null)).toBeNull();
    expect(summarizeBackupFile([])).toBeNull();
    expect(summarizeBackupFile({ ...file, format: 'other' })).toBeNull();
    expect(summarizeBackupFile({ ...file, wagons: undefined })).toBeNull();
  });
});

describe('parseBackupText', () => {
  it('parses a backup file', () => {
    expect(parseBackupText(JSON.stringify(file))?.summary.transactions).toBe(3);
  });

  it('returns null for text that is not JSON', () => {
    expect(parseBackupText('not json')).toBeNull();
    expect(parseBackupText('{"format":"hesab-kitab-backup"}')).toBeNull();
  });
});
