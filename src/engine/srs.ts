import { addDays, MASTERED_BOX } from '../../shared/stats.mjs';

export interface WordStat {
  box: number; // 1..5
  peak: number; // highest box ever reached: stickers and the creature never go backwards
  due: string; // YYYY-MM-DD
  correct: number;
  wrong: number;
  recent: boolean[]; // last 6 first-try answers
  /** The last mistake, while it can still be made good today: where the word stood before it, when it was, and the right answers in a row since. */
  missed?: { box: number; due: string; at: number; right: number };
}

export const INTERVALS = [0, 0, 1, 2, 4, 7];
export const MAX_BOX = 5;
/** A mistake is made good by this many right answers in a row. They count only some time later, when she no longer just repeats what she was shown. */
export const MAKE_GOOD_RIGHT = 2;
export const MAKE_GOOD_AFTER = 5 * 60_000;

export function introduce(today: string): WordStat {
  return { box: 1, peak: 1, due: today, correct: 0, wrong: 0, recent: [] };
}

/** Records the first attempt of a turn. A word moves up only when it is due, so mastery takes several days. */
export function answer(stat: WordStat, ok: boolean, today: string, now = Date.now()): WordStat {
  const recent = [...stat.recent, ok].slice(-6);
  if (!ok) {
    return { ...stat, box: Math.max(1, stat.box - 1), due: addDays(today, 1), wrong: stat.wrong + 1, recent, missed: { box: stat.box, due: stat.due, at: now, right: 0 } };
  }
  const next = { ...stat, correct: stat.correct + 1, recent };
  if (stat.due <= today) {
    next.box = Math.min(MAX_BOX, stat.box + 1);
    next.due = addDays(today, INTERVALS[next.box]);
    next.peak = Math.max(stat.peak, next.box);
    delete next.missed;
  } else if (stat.missed && now - stat.missed.at >= MAKE_GOOD_AFTER) {
    const right = stat.missed.right + 1;
    if (right < MAKE_GOOD_RIGHT) return { ...next, missed: { ...stat.missed, right } };
    // As if the mistake had not happened: back to its box, and no waiting for tomorrow.
    next.box = stat.missed.box;
    next.due = stat.missed.due;
    delete next.missed;
  }
  return next;
}

export const isMastered = (s: WordStat) => s.peak >= MASTERED_BOX;
