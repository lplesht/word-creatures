import { addDays, KNOWN_RATE, localDate, MASTERED_BOX } from '../../shared/stats.mjs';
import type { Progress, Session } from '../store/types';
import { openWeeks, weekRelease, WEEKS, type Word } from '../words';
import { bestRate, isMastered, type WordStat } from './srs';

export const SPECIES = ['fluff', 'drake', 'bubble', 'star', 'owl', 'moss'] as const;
export type Species = (typeof SPECIES)[number];

export const MAX_STAGE = 4;

/**
 * One stage a week: the egg hatches with the first finished round, and the creature grows each time
 * every word of a week is learned (mastered). The drawings end at stage 4.
 * `stageBonus` keeps a creature that had already grown before weekly stages began from ever getting smaller.
 */
export function creatureStage(stats: Record<string, WordStat>, roundsDone: number, stageBonus = 0, today = localDate()): number {
  if (roundsDone === 0) return 0;
  return Math.min(MAX_STAGE, 1 + weeksDone(stats, WEEKS, today) + stageBonus);
}

/** The creature's stage from a child's saved progress. */
export function stageOf(p: Progress, today = localDate()): number {
  const rounds = p.sessions.filter((s) => s.done).length;
  return creatureStage(p.words, rounds, p.weekly ? p.weekly.stageBonus : weeklyStart(p.words, rounds, today).stageBonus, today);
}

/**
 * A word counts for growing by how often she gets it right (`bestRate`, among her last 6 tries), not by days.
 * The bar drops as the week's last day comes closer, so she always has a reason to play: `KNOWN_RATE` early in the
 * week (a word that rests always counts), then 2 in 3, then half, and on Monday, the day before new words, every word she has tried counts, so the
 * creature grows by then at the latest. The review schedule is unchanged, so a word she gets stuck on keeps
 * coming back. `bestRate` never goes down and the bar never goes up, so a grown creature never shrinks.
 */
export function growBar(daysLeft: number): number {
  if (daysLeft >= 5) return KNOWN_RATE;
  if (daysLeft >= 3) return 2 / 3;
  if (daysLeft >= 2) return 0.5;
  return 0;
}

const daysUntil = (today: string, date: string) => Math.round((Date.parse(`${date}T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) / 86_400_000);

/** The bar for week `index` (from 0) today: its last day is the day before the next week's words come. */
export const weekBar = (index: number, today = localDate()) => growBar(daysUntil(today, weekRelease(index + 2)));

/** The rule that was live before (2 steps a day apart and 3 right answers) still counts, so no creature shrinks. */
const grownBefore = (s: WordStat) => s.peak >= 3 && s.correct >= 3;
export const grown = (s: WordStat, bar: number) =>
  grownBefore(s) || (bar === 0 ? s.correct + s.wrong > 0 : bestRate(s) >= bar - 1e-9);

const weekDone = (stats: Record<string, WordStat>, week: Word[], bar: number) =>
  week.length > 0 && week.every((w) => stats[w.id] && grown(stats[w.id], bar));

/** Weeks whose words are all learned (`grown`). This never goes down. */
export const weeksDone = (stats: Record<string, WordStat>, weeks: Word[][] = WEEKS, today = localDate()) =>
  weeks.filter((w, i) => weekDone(stats, w, weekBar(i, today))).length;

/**
 * For a child with no saved `seen` stage: the size her creature had by the rule before success rates (28 Dec 2026).
 * Until then it grew only in rounds, where she saw it. What came after may have come with a new day, without a party.
 */
export function seenBefore(p: Progress, today = localDate()): number {
  const rounds = p.sessions.filter((s) => s.done).length;
  if (rounds === 0) return 0;
  const bonus = (p.weekly ?? weeklyStart(p.words, rounds, today)).stageBonus;
  return Math.min(MAX_STAGE, 1 + WEEKS.filter((w) => weekDone(p.words, w, Infinity)).length + bonus);
}

/** The stages to celebrate on the home screen: the creature also grows between rounds, when a new day lowers the bar. */
export function unseenGrowth(p: Progress, today = localDate()): [from: number, to: number] | undefined {
  const to = stageOf(p, today);
  return p.seen != null && to > p.seen ? [p.seen, to] : undefined;
}

/** Every open week is learned: she can go on playing, and new words come on Tuesday. */
export const allLearned = (stats: Record<string, WordStat>, today = localDate()) =>
  openWeeks(today).every((w, i) => weekDone(stats, w, weekBar(i, today)));

/** Before weekly stages, the creature grew at 4, 12 and 25 mastered words. Used only to know how big each creature already was. */
const LEGACY_STAGE_WORDS = [4, 12, 25];
export function legacyStage(stats: Record<string, WordStat>, roundsDone: number): number {
  if (roundsDone === 0) return 0;
  const mastered = Object.values(stats).filter(isMastered).length;
  return 1 + LEGACY_STAGE_WORDS.filter((n) => mastered >= n).length;
}

/** Saved once per child when weekly stages begin: the stages her creature had already grown beyond what her learned weeks give. */
export function weeklyStart(stats: Record<string, WordStat>, roundsDone: number, today = localDate()) {
  return { since: today, stageBonus: Math.max(0, legacyStage(stats, roundsDone) - creatureStage(stats, roundsDone, 0, today)) };
}

/** How full the growth meter is, for the first week not learned yet. It moves with every right answer, never goes back, and is full exactly when the creature grows. */
export function growth(stats: Record<string, WordStat>, today = localDate()): number {
  const weeks = openWeeks(today);
  const i = weeks.findIndex((w, i) => !weekDone(stats, w, weekBar(i, today)));
  if (i < 0) return 1;
  const bar = weekBar(i, today);
  // Half for the first 3 right answers, the rest for getting closer to the bar; full only when the word counts.
  const part = (s?: WordStat) =>
    !s ? 0 : grown(s, bar) ? 1 : 0.5 * Math.min(s.correct, 3) / 3 + 0.45 * Math.min(1, bar ? bestRate(s) / bar : 1);
  return weeks[i].reduce((sum, w) => sum + part(stats[w.id]), 0) / weeks[i].length;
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
