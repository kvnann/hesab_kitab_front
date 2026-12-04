export interface BackupFileSummary {
  exportedAt: string | null;
  username: string | null;
  contacts: number;
  wagons: number;
  transactions: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function summarizeBackupFile(value: unknown): BackupFileSummary | null {
  if (!isRecord(value) || value.format !== 'hesab-kitab-backup') return null;
  const { contacts, wagons, transactions } = value;
  if (!Array.isArray(contacts) || !Array.isArray(wagons) || !Array.isArray(transactions)) {
    return null;
  }
  const user = isRecord(value.user) ? value.user : null;
  return {
    exportedAt: typeof value.exportedAt === 'string' ? value.exportedAt : null,
    username: typeof user?.username === 'string' ? user.username : null,
    contacts: contacts.length,
    wagons: wagons.length,
    transactions: transactions.length,
  };
}

export function parseBackupText(text: string): { file: unknown; summary: BackupFileSummary } | null {
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch {
    return null;
  }
  const summary = summarizeBackupFile(file);
  return summary ? { file, summary } : null;
}
