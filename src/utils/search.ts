const LETTER_FOLDS: Record<string, string> = {
  ə: 'e',
  ü: 'u',
  ö: 'o',
  ğ: 'g',
  ş: 's',
  ç: 'c',
  ı: 'i',
};

export function foldForSearch(value: string): string {
  return value
    .toLocaleLowerCase('az')
    .normalize('NFD')
    .replace(/̇/g, '')
    .normalize('NFC')
    .replace(/[əüöğşçı]/g, (letter) => LETTER_FOLDS[letter] ?? letter);
}

export function matchRank(text: string, foldedTerm: string): number {
  if (!foldedTerm) return 0;
  const folded = foldForSearch(text);
  if (folded.startsWith(foldedTerm)) return 0;
  if (folded.split(/[\s\-.,/]+/).some((word) => word.startsWith(foldedTerm))) return 1;
  if (folded.includes(foldedTerm)) return 2;
  return -1;
}

export function bestRank(ranks: number[]): number {
  const hits = ranks.filter((rank) => rank >= 0);
  return hits.length ? Math.min(...hits) : -1;
}

export function rankedSearch<T>(
  items: readonly T[],
  query: string,
  rankOf: (item: T, foldedTerm: string) => number,
): T[] {
  const foldedTerm = foldForSearch(query.trim());
  if (!foldedTerm) return [...items];
  return items
    .map((item, index) => ({ item, index, rank: rankOf(item, foldedTerm) }))
    .filter((entry) => entry.rank >= 0)
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .map((entry) => entry.item);
}

export function searchByText<T>(
  items: readonly T[],
  query: string,
  textOf: (item: T) => string,
): T[] {
  return rankedSearch(items, query, (item, term) => matchRank(textOf(item), term));
}

const MIN_MONTH_PREFIX = 3;

export function expandSearchQuery(query: string, monthNameLists: readonly string[][]): string {
  return query
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => {
      const folded = foldForSearch(word);
      if (folded.length < MIN_MONTH_PREFIX || !/^\p{L}+$/u.test(folded)) return word;
      const months = new Set<number>();
      for (const names of monthNameLists) {
        names.forEach((name, index) => {
          if (foldForSearch(name).startsWith(folded)) months.add(index + 1);
        });
      }
      const alternatives = [...months].map((month) => `-${String(month).padStart(2, '0')}-`);
      return [word, ...alternatives].join('|');
    })
    .join(' ');
}

export function groupByInitial<T>(
  items: readonly T[],
  textOf: (item: T) => string,
): { letter: string; items: T[] }[] {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const first = textOf(item).trim().charAt(0).toLocaleUpperCase('az');
    const letter = /\p{L}/u.test(first) ? first : '#';
    const group = groups.get(letter);
    if (group) group.push(item);
    else groups.set(letter, [item]);
  }
  return [...groups].map(([letter, grouped]) => ({ letter, items: grouped }));
}
