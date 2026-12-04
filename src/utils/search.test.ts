import { describe, expect, it } from 'vitest';
import { expandSearchQuery, foldForSearch, groupByInitial, matchRank, searchByText } from './search';

describe('foldForSearch', () => {
  it('treats Azerbaijani letters as their plain Latin pairs', () => {
    expect(foldForSearch('Əli Şükürov Göyçay Ağdam')).toBe('eli sukurov goycay agdam');
  });

  it('treats İ, I, ı and i as the same letter', () => {
    expect(foldForSearch('İlqar')).toBe('ilqar');
    expect(foldForSearch('Ilqar')).toBe('ilqar');
    expect(foldForSearch('ılqar')).toBe('ilqar');
    expect(foldForSearch('i̇lqar')).toBe('ilqar');
  });
});

describe('matchRank', () => {
  it('ranks start of name, then start of a word, then anywhere', () => {
    expect(matchRank('Rəşad', 'r')).toBe(0);
    expect(matchRank('Əli Rəhimov', 'r')).toBe(1);
    expect(matchRank('Kərim', 'r')).toBe(2);
    expect(matchRank('Elnur', 'x')).toBe(-1);
  });
});

describe('searchByText', () => {
  const names = ['Kərim', 'Əli Rəhimov', 'Elnur', 'Rəşad', 'Nadir', 'Rauf'];

  it('puts names starting with the term first, keeping the original order within a tier', () => {
    expect(searchByText(names, 'r', (n) => n)).toEqual([
      'Rəşad',
      'Rauf',
      'Əli Rəhimov',
      'Kərim',
      'Elnur',
      'Nadir',
    ]);
  });

  it('matches regardless of Azerbaijani-specific letters', () => {
    expect(searchByText(['Şükür', 'Kənan', 'Ilqar'], 'suk', (n) => n)).toEqual(['Şükür']);
    expect(searchByText(['Şükür', 'Kənan', 'Ilqar'], 'kenan', (n) => n)).toEqual(['Kənan']);
    expect(searchByText(['Şükür', 'Kənan', 'İlqar'], 'ilq', (n) => n)).toEqual(['İlqar']);
  });

  it('returns everything for an empty query', () => {
    expect(searchByText(names, '  ', (n) => n)).toEqual(names);
  });
});

describe('expandSearchQuery', () => {
  const months = [
    ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'İyun', 'İyul', 'Avqust', 'Sentyabr', 'Oktyabr', 'Noyabr', 'Dekabr'],
    ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  ];

  it('adds month-number alternatives to month-name words', () => {
    expect(expandSearchQuery(' 1  dekabr ', months)).toBe('1 dekabr|-12-');
    expect(expandSearchQuery('mar', months)).toBe('mar|-03-');
    expect(expandSearchQuery('iyu', months)).toBe('iyu|-06-|-07-');
  });

  it('leaves names, numbers and short words alone', () => {
    expect(expandSearchQuery('Əli 1500 de', months)).toBe('Əli 1500 de');
  });
});

describe('groupByInitial', () => {
  it('groups by the Azerbaijani upper-case first letter, keeping order', () => {
    const names = ['Aram', 'araş', 'Əli', 'ilqar', 'İsmayıl', '7 Mərtəbə', 'Ömər'];
    expect(groupByInitial(names, (name) => name)).toEqual([
      { letter: 'A', items: ['Aram', 'araş'] },
      { letter: 'Ə', items: ['Əli'] },
      { letter: 'İ', items: ['ilqar', 'İsmayıl'] },
      { letter: '#', items: ['7 Mərtəbə'] },
      { letter: 'Ö', items: ['Ömər'] },
    ]);
  });
});
