import { addDays, localDate, MASTERED_BOX } from '../../shared/stats.mjs';
import type { Progress, Session } from '../store/types';
import { openWeeks, WEEKS, type Word } from '../words';
import { isMastered, type WordStat } from './srs';

export const SPECIES = ['fluff', 'drake', 'bubble', 'star', 'owl', 'moss'] as const;
export type Species = (typeof SPECIES)[number];

export const MAX_STAGE = 4;

/**
 * One stage a week: the egg hatches with the first finished round, and the creature grows each time
 * every word of a week is learned (mastered). The drawings end at stage 4.
 * `stageBonus` keeps a creature that had already grown before weekly stages began from ever getting smaller.
 */
export function creatureStage(stats: Record<string, WordStat>, roundsDone: number, stageBonus = 0): number {
  if (roundsDone === 0) return 0;
  return Math.min(MAX_STAGE, 1 + weeksDone(stats) + stageBonus);
}

/** The creature's stage from a child's saved progress. */
export function stageOf(p: Progress): number {
  const rounds = p.sessions.filter((s) => s.done).length;
  return creatureStage(p.words, rounds, p.weekly ? p.weekly.stageBonus : weeklyStart(p.words, rounds).stageBonus);
}

/**
 * A word counts for growing after 3 right answers on at least 2 days (`peak` 3 takes two steps, a day apart).
 * This is lower than mastery (`peak` 4, a third step two days later), so the creature grows sooner; the review
 * schedule is unchanged, so a word she gets stuck on keeps coming back. `peak` and `correct` never go down.
 */
export const GROWN_BOX = 3;
export const GROWN_RIGHT = 3;
export const grown = (s: WordStat) => s.peak >= GROWN_BOX && s.correct >= GROWN_RIGHT;

const weekDone = (stats: Record<string, WordStat>, week: Word[]) => week.length > 0 && week.every((w) => stats[w.id] && grown(stats[w.id]));

/** Weeks whose words are all learned (`grown`). A learned word stays learned, so this never goes down. */
export const weeksDone = (stats: Record<string, WordStat>, weeks: Word[][] = WEEKS) => weeks.filter((w) => weekDone(stats, w)).length;

/** Every open week is learned: she can go on playing, and new words come on Tuesday. */
export const allLearned = (stats: Record<string, WordStat>, today = localDate()) => openWeeks(today).every((w) => weekDone(stats, w));

/** Before weekly stages, the creature grew at 4, 12 and 25 mastered words. Used only to know how big each creature already was. */
const LEGACY_STAGE_WORDS = [4, 12, 25];
export function legacyStage(stats: Record<string, WordStat>, roundsDone: number): number {
  if (roundsDone === 0) return 0;
  const mastered = Object.values(stats).filter(isMastered).length;
  return 1 + LEGACY_STAGE_WORDS.filter((n) => mastered >= n).length;
}

/** Saved once per child when weekly stages begin: the stages her creature had already grown beyond what her learned weeks give. */
export function weeklyStart(stats: Record<string, WordStat>, roundsDone: number, today = localDate()) {
  return { since: today, stageBonus: Math.max(0, legacyStage(stats, roundsDone) - creatureStage(stats, roundsDone)) };
}

/** How full the growth meter is: the steps taken by the words of the first week not learned yet. Full exactly when the creature grows. */
export function growth(stats: Record<string, WordStat>, today = localDate()): number {
  const week = openWeeks(today).find((w) => !weekDone(stats, w));
  if (!week) return 1;
  // Every right answer adds a step, so the meter moves in every round; a word is full exactly when it is `grown`.
  const full = GROWN_BOX - 1 + GROWN_RIGHT;
  const steps = (s?: WordStat) => (s ? Math.min(s.peak, GROWN_BOX) - 1 + Math.min(s.correct, GROWN_RIGHT) : 0);
  return week.reduce((sum, w) => sum + steps(stats[w.id]), 0) / (week.length * full);
}

/** The week starts on Sunday, as in Israel. */
export function weekStart(today = localDate()): string {
  return addDays(today, -new Date(`${today}T12:00:00`).getDay());
}

export const BOSS_AFTER_ROUNDS = 3;

export function bossState(sessions: Session[], lastBossWeek: string | undefined, today = localDate()) {
  const start = weekStart(today);
  // Counted since the last boss, not since Sunday: a new week never takes rounds away.
  const last = Math.max(0, ...sessions.filter((s) => s.done && s.boss).map((s) => s.start));
  const rounds = sessions.filter((s) => s.done && !s.boss && s.start > last).length;
  const beaten = lastBossWeek === start;
  return { beaten, ready: !beaten && rounds >= BOSS_AFTER_ROUNDS, roundsLeft: Math.max(0, BOSS_AFTER_ROUNDS - rounds) };
}
