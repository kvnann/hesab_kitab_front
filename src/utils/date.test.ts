import { describe, expect, it } from 'vitest';
import {
  formatGroupDate,
  formatTime,
  groupByDate,
  formatShortDate,
  formatDayTitle,
  formatFullDate,
  formatMonthTitle,
  formatWeekdayFull,
  parseIsoDate,
  shiftMonth,
  toIsoDate,
} from './date';
import { az } from '../i18n/locales/az';
import { en } from '../i18n/locales/en';

const AZ = az.dates;
const EN = en.dates;

describe('date utils (Azerbaijani)', () => {
  it('formats day titles like the design', () => {
    expect(formatDayTitle('2026-07-27', AZ)).toBe('27 İyul, Bazar E.');
    expect(formatDayTitle('2026-07-26', AZ)).toBe('26 İyul, Bazar');
    expect(formatDayTitle('2026-07-25', AZ)).toBe('25 İyul, Şənbə');
    expect(formatDayTitle('2026-07-24', AZ)).toBe('24 İyul, Cümə');
    expect(formatDayTitle('2026-07-23', AZ)).toBe('23 İyul, C.axşamı');
    expect(formatDayTitle('2026-07-22', AZ)).toBe('22 İyul, Çərşənbə');
    expect(formatDayTitle('2026-07-21', AZ)).toBe('21 İyul, Ç.axşamı');
  });

  it('formats full dates and weekday names', () => {
    expect(formatFullDate('2026-07-27', AZ)).toBe('27 İyul 2026');
    expect(formatWeekdayFull('2026-07-27', AZ)).toBe('Bazar ertəsi');
  });

  it('formats month titles', () => {
    expect(formatMonthTitle(2026, 7, AZ)).toBe('İyul 2026');
    expect(formatMonthTitle(2026, 1, AZ)).toBe('Yanvar 2026');
  });

  it('round-trips ISO dates without timezone drift', () => {
    expect(toIsoDate(parseIsoDate('2026-07-01'))).toBe('2026-07-01');
    expect(toIsoDate(parseIsoDate('2026-12-31'))).toBe('2026-12-31');
  });
});

describe('shiftMonth', () => {
  it('steps within a year', () => {
    expect(shiftMonth(2026, 7, -1)).toEqual({ year: 2026, month: 6 });
    expect(shiftMonth(2026, 7, 1)).toEqual({ year: 2026, month: 8 });
  });

  it('rolls across year boundaries', () => {
    expect(shiftMonth(2026, 1, -1)).toEqual({ year: 2025, month: 12 });
    expect(shiftMonth(2026, 12, 1)).toEqual({ year: 2027, month: 1 });
    expect(shiftMonth(2026, 3, -14)).toEqual({ year: 2025, month: 1 });
  });
});

describe('formatShortDate', () => {
  it('is compact enough to sit under a stepper label', () => {
    const thisYear = new Date().getFullYear();
    expect(formatShortDate(`${thisYear}-10-05`, AZ)).toBe('5 Okt');
    expect(formatShortDate(`${thisYear}-01-31`, AZ)).toBe('31 Yan');
  });

  it('adds a short year once the date is from another year', () => {
    expect(formatShortDate('2024-06-09', AZ)).toBe('9 İyn 24');
  });
});

describe('formatGroupDate', () => {
  it('names today and yesterday', () => {
    expect(formatGroupDate('2026-03-01', AZ, '2026-03-01')).toBe('Bu gün');
    expect(formatGroupDate('2026-02-28', AZ, '2026-03-01')).toBe('Dünən');
  });

  it('shows day, month and weekday within the current year', () => {
    expect(formatGroupDate('2026-02-20', AZ, '2026-03-01')).toBe('20 Fevral, Cümə');
  });

  it('shows the year for older dates', () => {
    expect(formatGroupDate('2025-12-31', AZ, '2026-03-01')).toBe('31 Dekabr 2025');
  });
});

describe('groupByDate', () => {
  it('groups consecutive items that share a date, keeping order', () => {
    const groups = groupByDate([
      { id: 'a', date: '2026-03-02' },
      { id: 'b', date: '2026-03-02' },
      { id: 'c', date: '2026-03-01' },
    ]);
    expect(groups.map((g) => [g.date, g.items.map((i) => i.id)])).toEqual([
      ['2026-03-02', ['a', 'b']],
      ['2026-03-01', ['c']],
    ]);
  });
});

describe('date utils (English)', () => {
  it('uses English names and word order', () => {
    expect(formatDayTitle('2026-07-27', EN)).toBe('Mon, July 27');
    expect(formatFullDate('2026-07-27', EN)).toBe('July 27, 2026');
    expect(formatMonthTitle(2026, 7, EN)).toBe('July 2026');
    expect(formatGroupDate('2026-03-01', EN, '2026-03-01')).toBe('Today');
    expect(formatGroupDate('2026-02-20', EN, '2026-03-01')).toBe('Friday, February 20');
    expect(formatGroupDate('2025-12-31', EN, '2026-03-01')).toBe('December 31, 2025');
  });
});

describe('formatTime', () => {
  it('shows the local 24-hour time with leading zeros', () => {
    expect(formatTime(new Date(2026, 11, 5, 9, 7).toISOString())).toBe('09:07');
    expect(formatTime(new Date(2026, 11, 5, 23, 45).toISOString())).toBe('23:45');
  });

  it('returns null for a value that is not a time', () => {
    expect(formatTime('not a date')).toBeNull();
  });
});
