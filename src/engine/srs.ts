import { addDays, MASTERED_BOX } from '../../shared/stats.mjs';

export interface WordStat {
  box: number; // 1..5
  peak: number; // highest box ever reached: stickers and the creature never go backwards
  due: string; // YYYY-MM-DD
  correct: number;
  wrong: number;
  recent: boolean[]; // last 6 first-try answers
}

export const INTERVALS = [0, 0, 1, 2, 4, 7];
export const MAX_BOX = 5;

export function introduce(today: string): WordStat {
  return { box: 1, peak: 1, due: today, correct: 0, wrong: 0, recent: [] };
}

/** Records the first attempt of a turn. A word moves up only when it is due, so mastery takes several days. */
export function answer(stat: WordStat, ok: boolean, today: string): WordStat {
  const recent = [...stat.recent, ok].slice(-6);
  if (!ok) {
    return { ...stat, box: Math.max(1, stat.box - 1), due: addDays(today, 1), wrong: stat.wrong + 1, recent };
  }
  const next = { ...stat, correct: stat.correct + 1, recent };
  if (stat.due <= today) {
    next.box = Math.min(MAX_BOX, stat.box + 1);
    next.due = addDays(today, INTERVALS[next.box]);
    next.peak = Math.max(stat.peak, next.box);
  }
  return next;
}

export const isMastered = (s: WordStat) => s.peak >= MASTERED_BOX;
