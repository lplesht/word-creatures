import { addDays, localDate, MASTERED_BOX } from '../../shared/stats.mjs';
import type { Session } from '../store/types';
import { isMastered, type WordStat } from './srs';

export const SPECIES = ['fluff', 'drake', 'bubble', 'star', 'owl', 'moss'] as const;
export type Species = (typeof SPECIES)[number];

/** Mastered words needed for stages 2, 3 and 4. Stage 1 (hatching) comes with the first finished round. */
export const STAGE_WORDS = [4, 12, 25];

export function creatureStage(stats: Record<string, WordStat>, roundsDone: number): number {
  if (roundsDone === 0) return 0;
  const mastered = Object.values(stats).filter(isMastered).length;
  return 1 + STAGE_WORDS.filter((n) => mastered >= n).length;
}

/** How full the growth meter is. It fills up a little with every step a word takes, and is full exactly when the creature grows. */
export function growth(stats: Record<string, WordStat>): number {
  const mastered = Object.values(stats).filter(isMastered).length;
  const goal = STAGE_WORDS.find((n) => n > mastered);
  if (!goal) return 1;
  const best = Object.values(stats).map((s) => Math.min(s.peak, MASTERED_BOX)).sort((a, b) => b - a).slice(0, goal);
  return best.reduce((sum, n) => sum + n, 0) / (goal * MASTERED_BOX);
}

/** The week starts on Sunday, as in Israel. */
export function weekStart(today = localDate()): string {
  return addDays(today, -new Date(`${today}T12:00:00`).getDay());
}

export const BOSS_AFTER_ROUNDS = 3;

export function bossState(sessions: Session[], lastBossWeek: string | undefined, today = localDate()) {
  const start = weekStart(today);
  const rounds = sessions.filter((s) => s.done && !s.boss && s.date >= start).length;
  const beaten = lastBossWeek === start;
  return { beaten, ready: !beaten && rounds >= BOSS_AFTER_ROUNDS, roundsLeft: Math.max(0, BOSS_AFTER_ROUNDS - rounds) };
}
