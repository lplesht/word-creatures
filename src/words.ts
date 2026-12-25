import { addDays, localDate } from '../shared/stats.mjs';

export interface Word {
  id: string;
  en: string;
  he: string;
  emoji: string;
  category: string;
  /** How to write the Hebrew for the voice (with niqqud), when it could be read as another word. */
  heSay?: string;
}

const files = import.meta.glob<Word[]>('./data/weeks/*.json', { eager: true, import: 'default' });

/**
 * The game goes week by week. Week 1 opened on Tuesday 22 December 2026, and every Tuesday after it the next week opens:
 * its 5 words (and so their stickers), shop items and treasures. A week prepared ahead waits for its Tuesday by itself.
 * Never change the words of a week that is already open: a finished week would count as unfinished again.
 */
export const FIRST_WEEK = '2026-12-22';
export const weekRelease = (week: number): string => addDays(FIRST_WEEK, 7 * (week - 1));
/** Week 1, and anything without a week, is always open. */
export const isOpen = (week: number | undefined, today: string = localDate()) => !week || week <= 1 || weekRelease(week) <= today;

/** Every week that exists, open or not, in order. */
export const WEEKS: Word[][] = Object.keys(files).sort().map((k) => files[k]);
/** All words, week by week, in teaching order, including weeks that are not open yet. */
export const WORDS: Word[] = WEEKS.flat();
export const spoken = (w: Word) => w.heSay ?? w.he;
export const byId = new Map(WORDS.map((w) => [w.id, w]));

/** The weeks that are open today. */
export const openWeeks = (today: string = localDate()) => WEEKS.filter((_, i) => isOpen(i + 1, today));
/** The words she can learn today. */
export const openWords = (today: string = localDate()) => openWeeks(today).flat();

/** The coming Tuesday, never today. */
export function nextTuesday(today: string = localDate()): string {
  const day = new Date(`${today}T12:00:00`).getDay();
  return addDays(today, (2 - day + 7) % 7 || 7);
}
