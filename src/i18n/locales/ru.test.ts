import { describe, expect, it } from 'vitest';
import { ru } from './ru';

describe('ru plurals', () => {
  it('picks the one, few and many forms', () => {
    expect(ru.common.operationCount(1)).toBe('1 операция');
    expect(ru.common.operationCount(3)).toBe('3 операции');
    expect(ru.common.operationCount(5)).toBe('5 операций');
    expect(ru.common.operationCount(11)).toBe('11 операций');
    expect(ru.common.operationCount(14)).toBe('14 операций');
    expect(ru.common.operationCount(21)).toBe('21 операция');
    expect(ru.common.operationCount(22)).toBe('22 операции');
  });

  it('titles a month in its standalone form', () => {
    expect(ru.dates.monthTitle(ru.dates.months[10] ?? '', 2026)).toBe('Ноябрь 2026');
  });
});
