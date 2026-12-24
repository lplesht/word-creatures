export interface Word {
  id: string;
  en: string;
  he: string;
  emoji: string;
  category: string;
}

const files = import.meta.glob<Word[]>('./data/weeks/*.json', { eager: true, import: 'default' });

/** All words, week by week, in teaching order. */
export const WORDS: Word[] = Object.keys(files).sort().flatMap((k) => files[k]);
export const byId = new Map(WORDS.map((w) => [w.id, w]));
