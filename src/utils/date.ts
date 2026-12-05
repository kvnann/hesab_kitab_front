import type { DateNames } from '../i18n/types';

export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
}

export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatTime(iso: string): string | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export function todayIso(): string {
  return toIsoDate(new Date());
}

export function formatDayTitle(iso: string, names: DateNames): string {
  const date = parseIsoDate(iso);
  return names.dayTitle(
    date.getDate(),
    names.months[date.getMonth()] ?? '',
    names.weekdaysShort[date.getDay()] ?? '',
  );
}

export function formatWeekdayFull(iso: string, names: DateNames): string {
  return names.weekdays[parseIsoDate(iso).getDay()] ?? '';
}

export function formatFullDate(iso: string, names: DateNames): string {
  const date = parseIsoDate(iso);
  return names.fullDate(date.getDate(), names.months[date.getMonth()] ?? '', date.getFullYear());
}

export function formatShortDate(iso: string, names: DateNames): string {
  const date = parseIsoDate(iso);
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return names.shortDate(
    date.getDate(),
    names.monthsShort[date.getMonth()] ?? '',
    sameYear ? null : String(date.getFullYear()).slice(2),
  );
}

export function formatMonthTitle(year: number, month: number, names: DateNames): string {
  return names.monthTitle(names.months[month - 1] ?? '', year);
}

export function shiftMonth(
  year: number,
  month: number,
  delta: number,
): { year: number; month: number } {
  const monthsFromZero = year * 12 + (month - 1) + delta;
  return {
    year: Math.floor(monthsFromZero / 12),
    month: (monthsFromZero % 12) + 1,
  };
}

export function currentYearMonth(): { year: number; month: number } {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
}

export function formatGroupDate(
  iso: string,
  names: DateNames,
  today: string = todayIso(),
): string {
  if (iso === today) return names.today;
  const yesterday = parseIsoDate(today);
  yesterday.setDate(yesterday.getDate() - 1);
  if (iso === toIsoDate(yesterday)) return names.yesterday;
  const date = parseIsoDate(iso);
  const sameYear = date.getFullYear() === parseIsoDate(today).getFullYear();
  return names.groupDate(
    date.getDate(),
    names.months[date.getMonth()] ?? '',
    names.weekdays[date.getDay()] ?? '',
    sameYear ? null : date.getFullYear(),
  );
}

export function groupByDate<T extends { date: string }>(
  items: T[],
): { date: string; items: T[] }[] {
  const groups: { date: string; items: T[] }[] = [];
  for (const item of items) {
    const last = groups[groups.length - 1];
    if (last && last.date === item.date) last.items.push(item);
    else groups.push({ date: item.date, items: [item] });
  }
  return groups;
}
