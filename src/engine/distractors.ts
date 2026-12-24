import type { Word } from '../words';
import { Rng, shuffle } from './random';

/** Higher means easier to confuse with the target. */
export function similarity(a: Word, b: Word): number {
  let score = 0;
  if (a.category === b.category) score += 3;
  if (a.en[0] === b.en[0]) score += 2;
  if (a.en.slice(-1) === b.en.slice(-1)) score += 1;
  if (a.en.length === b.en.length) score += 1;
  return score;
}

export function pickDistractors(target: Word, pool: Word[], n: number, rng: Rng): Word[] {
  return shuffle(pool.filter((w) => w.id !== target.id), rng)
    .map((w) => ({ w, score: similarity(target, w) + rng() * 2.5 }))
    .sort((a, b) => b.score - a.score)
    .slice(0, n)
    .map((x) => x.w);
}

const LOOKALIKES = ['bdpq', 'mnhu', 'ft', 'ij', 'vwy', 'ceo', 'as', 'gq'];
const ALPHABET = 'abcdefghijklmnopqrstuvwxyz';

export function letterDistractors(letter: string, n: number, rng: Rng): string[] {
  const near = LOOKALIKES.filter((g) => g.includes(letter)).join('').split('');
  const unique = [...new Set(shuffle(near, rng).filter((l) => l !== letter))];
  const rest = shuffle(ALPHABET.split('').filter((l) => l !== letter && !unique.includes(l)), rng);
  return [...unique, ...rest].slice(0, n);
}

/**
 * Places the answer at a random position, never the same position three turns running.
 * `history` holds earlier answer positions and is appended to.
 */
export function placeAnswer<T>(answerValue: T, others: T[], history: number[], rng: Rng): { options: T[]; answerIndex: number } {
  const size = others.length + 1;
  const [a, b] = history.slice(-2);
  const banned = history.length >= 2 && a === b ? a : -1;
  const slots = [...Array(size).keys()].filter((i) => i !== banned);
  const answerIndex = slots[Math.floor(rng() * slots.length)];
  const options = shuffle(others, rng);
  options.splice(answerIndex, 0, answerValue);
  history.push(answerIndex);
  return { options, answerIndex };
}
