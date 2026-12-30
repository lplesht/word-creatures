import { isKnown, isStruggling, need } from '../../shared/stats.mjs';
import type { Word } from '../words';
import { letterDistractors, pickDistractors, placeAnswer } from './distractors';
import { Rng, shuffle } from './random';
import { restsUntil, type WordStat } from './srs';

export type ChoiceGame = 'hearPick' | 'feed' | 'catch' | 'shadow' | 'yesNo' | 'picToWord' | 'heToEn' | 'enToHe' | 'firstLetter' | 'letterCase';
export type Turn =
  /** `again`: a word that keeps being missed is shown once more before it is asked. */
  | { kind: 'intro'; wordId: string; again?: boolean }
  | { kind: 'memory'; wordIds: string[] }
  | { kind: ChoiceGame; wordId: string; options: string[]; answerIndex: number; retry?: boolean; said?: string };

/** On the very first round. Later rounds have fewer, so that old words keep coming back. */
export const NEW_PER_ROUND = 4;
const NEW_LATER = 3;
export const ROUND_TURNS = 14;
const BOSS_WORDS = 10;
/** Struggling words that are practised twice as much in one round. The rest of the round stays easier, so she also succeeds. */
const HARD_PER_ROUND = 4;
/** Struggling words that are taught again in one round, and how bad it has to be. */
const AGAIN_PER_ROUND = 2;
const AGAIN_NEED = 0.6;
/** Words she knows that pop in again after their rest, once each. */
const VISITORS = 2;
/** Turns one word may get in a round before words that rest are called in to fill it. */
const TURNS_PER_WORD = 3;
/** Fewer different words than this would be the same few over and over. */
const MIN_WORDS = 4;
/** The fewest questions in a round, besides new words shown. */
const MIN_PRACTICE = 8;

export function gamesForBox(box: number): ChoiceGame[] {
  if (box <= 1) return ['hearPick', 'feed', 'catch', 'shadow', 'yesNo'];
  if (box === 2) return ['picToWord', 'heToEn', 'firstLetter', 'catch', 'shadow', 'feed'];
  return ['enToHe', 'firstLetter', 'letterCase', 'picToWord', 'heToEn', 'catch'];
}

export function makeChoice(kind: ChoiceGame, word: Word, pool: Word[], history: number[], rng: Rng): Turn {
  if (kind === 'firstLetter' || kind === 'letterCase') {
    const letter = word.en[0];
    return { kind, wordId: word.id, ...placeAnswer(letter, letterDistractors(letter, 2, rng), history, rng) };
  }
  if (kind === 'yesNo') {
    // The creature shows a picture and says a word, half of the time the wrong one.
    const said = rng() < 0.5 ? word.id : pickDistractors(word, pool, 1, rng)[0].id;
    return { kind, wordId: word.id, said, options: ['yes', 'no'], answerIndex: said === word.id ? 0 : 1 };
  }
  // Fewer cards when the child has to tap each one to hear it.
  const n = kind === 'picToWord' || kind === 'heToEn' ? 2 : 3;
  const others = pickDistractors(word, pool, n, rng).map((w) => w.id);
  return { kind, wordId: word.id, ...placeAnswer(word.id, others, history, rng) };
}

/** Wrong answers come from words the child has met, so an unknown picture never gives the answer away. */
function metPool(words: Word[], met: Set<string>): Word[] {
  const known = words.filter((w) => met.has(w.id));
  return known.length >= 4 ? known : words;
}

function chooseGame(box: number, word: Word, previous: string | undefined, used: Map<string, number>, rng: Rng): ChoiceGame {
  // The creature eats only food.
  const fresh = gamesForBox(box).filter((g) => g !== previous && (g !== 'feed' || word.category === 'food'));
  return shuffle(fresh, rng).sort((a, b) => (used.get(a) ?? 0) - (used.get(b) ?? 0))[0];
}

/** Words to practise now: struggling ones first, due or not, then due ones (weakest first), then the ones closest to due. */
export function reviewOrder(stats: Record<string, WordStat>, words: Word[], today: string, rng: Rng): Word[] {
  return shuffle(words.filter((w) => stats[w.id]), rng).sort((a, b) => {
    const x = stats[a.id];
    const y = stats[b.id];
    if (isStruggling(x) || isStruggling(y)) return (isStruggling(y) ? need(y) : 0) - (isStruggling(x) ? need(x) : 0);
    const dueX = x.due <= today;
    const dueY = y.due <= today;
    if (dueX !== dueY) return dueX ? -1 : 1;
    return dueX ? x.box - y.box : x.due.localeCompare(y.due);
  });
}

/** Words she knows, the ones she has not been asked for the longest time first. */
function knownWords(stats: Record<string, WordStat>, words: Word[], rng: Rng): Word[] {
  const at = (w: Word) => stats[w.id].last ?? Date.parse(`${restsUntil(stats[w.id])}T00:00:00`) - 3 * 86_400_000;
  return shuffle(words.filter((w) => stats[w.id] && isKnown(stats[w.id])), rng).sort((a, b) => at(a) - at(b));
}

/**
 * A round is for new words and for words she does not know well yet. A word she knows (`isKnown`) rests for a few days
 * and then pops in, a couple in a round. Resting words come only when there is too little else to fill the round.
 */
export function buildRound(words: Word[], stats: Record<string, WordStat>, today: string, rng: Rng = Math.random): Turn[] {
  const shaky = words.filter((w) => stats[w.id] && stats[w.id].box <= 1 && !isKnown(stats[w.id])).length;
  const struggling = words.filter((w) => stats[w.id] && isStruggling(stats[w.id])).length;
  // Fewer new words while there is something to catch up on.
  const newLimit = shaky >= 8 || struggling >= 4 ? 1 : shaky >= 5 || struggling >= 2 ? 2 : Object.keys(stats).length ? NEW_LATER : NEW_PER_ROUND;
  const fresh = words.filter((w) => !stats[w.id]).slice(0, newLimit);
  const review = reviewOrder(stats, words.filter((w) => stats[w.id] && !isKnown(stats[w.id])), today, rng).slice(0, 10);
  const known = knownWords(stats, words, rng);
  const visitors = known.filter((w) => restsUntil(stats[w.id]) <= today).slice(0, VISITORS);
  const spare = known.filter((w) => !visitors.includes(w));
  const hard = review.filter((w) => isStruggling(stats[w.id])).slice(0, HARD_PER_ROUND);
  const again = hard.filter((w) => need(stats[w.id]) >= AGAIN_NEED).slice(0, AGAIN_PER_ROUND);

  // Each entry is one turn still to be scheduled. New words get two practice turns after their intro.
  const boxOf = (w: Word) => stats[w.id]?.box ?? 1;
  const learning = [...fresh, ...review];
  while (learning.length + visitors.length < MIN_WORDS && spare.length) visitors.push(spare.shift()!);
  const active = [...learning, ...visitors];
  if (!active.length) return [];
  // Pairs are easy: with little to learn, they would mostly bring words that should rest.
  const useMemory = learning.length >= 3 && ROUND_TURNS > fresh.length * 3;
  const budget = ROUND_TURNS - fresh.length - again.length - (useMemory ? 1 : 0);
  const practice: Word[] = [...fresh, ...fresh, ...hard, ...visitors, ...review];
  for (let n = 2; n <= TURNS_PER_WORD; n++) {
    for (const w of [...review, ...fresh]) if (practice.length < budget - 2 && practice.filter((x) => x === w).length < n) practice.push(w);
  }
  // Better a slightly shorter round than words she knows well all over again.
  while (practice.length < MIN_PRACTICE && spare.length) practice.push(spare.shift()!);
  for (let i = 0; practice.length < MIN_PRACTICE; i++) practice.push(active[i % active.length]);
  practice.length = Math.min(practice.length, budget);

  const turns: Turn[] = [];
  const history: number[] = [];
  const used = new Map<string, number>();
  const push = (turn: Turn) => {
    turns.push(turn);
    used.set(turn.kind, (used.get(turn.kind) ?? 0) + 1);
  };

  const introQueue = [...again, ...fresh];
  const waiting = shuffle(practice, rng);
  const introduced = new Set(Object.keys(stats).filter((id) => !again.some((w) => w.id === id)));
  while (introQueue.length || waiting.length) {
    const last = turns[turns.length - 1];
    const recent = turns.slice(-2).map((t) => ('wordId' in t ? t.wordId : ''));
    const left = (w: Word) => waiting.filter((x) => x === w).length;
    const spacedOut = (w: Word) => introduced.has(w.id) && !recent.includes(w.id);
    // A word with many turns left goes first, or its turns would pile up at the end.
    const crowded = waiting.findIndex((w) => spacedOut(w) && left(w) * 3 >= waiting.length);
    const spaced = crowded >= 0 ? crowded : waiting.findIndex(spacedOut);
    const ready = spaced >= 0 ? spaced : waiting.findIndex((w) => introduced.has(w.id) && recent[recent.length - 1] !== w.id);
    // Meet new words early, mixed with practice instead of all in a block.
    if (introQueue.length && (ready < 0 || (last?.kind !== 'intro' && rng() < 0.55))) {
      const w = introQueue.shift()!;
      introduced.add(w.id);
      push(again.includes(w) ? { kind: 'intro', wordId: w.id, again: true } : { kind: 'intro', wordId: w.id });
      continue;
    }
    // Only the word that was just asked is left: better a shorter round than the same word twice running.
    if (ready < 0 && turns.length >= MIN_PRACTICE - 1) break;
    const [w] = waiting.splice(ready < 0 ? 0 : ready, 1);
    push(makeChoice(chooseGame(boxOf(w), w, last?.kind, used, rng), w, metPool(words, introduced), history, rng));
  }

  if (useMemory) {
    const pairs = [...new Set([...shuffle(hard, rng).slice(0, 2), ...shuffle(learning, rng), ...shuffle(visitors, rng)])].slice(0, 4);
    const afterIntros = turns.reduce((at, t, i) => (t.kind === 'intro' ? i + 1 : at), 0);
    const at = afterIntros + Math.floor(rng() * (turns.length - afterIntros + 1));
    turns.splice(at, 0, { kind: 'memory', wordIds: pairs.map((w) => w.id) });
  }
  return turns;
}

/**
 * After a miss the word comes back twice in the same round: soon, and again later.
 * The later one takes the place of a word she has not missed, so the round hardly gets longer.
 */
export function bringBack(turns: Turn[], index: number, word: Word, missed: Set<string>, pool: Word[], rng: Rng = Math.random): Turn[] {
  const retry = (kind: ChoiceGame) => ({ ...makeChoice(kind, word, pool, [], rng), retry: true }) as Turn;
  const next = [...turns];
  next.splice(index + 3, 0, retry('hearPick'));
  const free = next.findIndex((t, i) => i >= index + 6 && 'options' in t && !t.retry && !missed.has(t.wordId)
    && [next[i - 1], next[i + 1]].every((n) => !n || !('wordId' in n) || n.wordId !== word.id));
  if (free >= 0) next[free] = retry('catch');
  return next;
}

export function buildBossRound(words: Word[], stats: Record<string, WordStat>, today: string, rng: Rng = Math.random): Turn[] {
  const learning = shuffle(words.filter((w) => stats[w.id] && !isKnown(stats[w.id])), rng).sort((a, b) => need(stats[b.id]) - need(stats[a.id]));
  const picked = [...learning, ...knownWords(stats, words, rng)].slice(0, BOSS_WORDS);
  const history: number[] = [];
  const used = new Map<string, number>();
  let previous: string | undefined;
  return shuffle(picked, rng).map((w) => {
    const kind = chooseGame(stats[w.id].box, w, previous, used, rng);
    previous = kind;
    used.set(kind, (used.get(kind) ?? 0) + 1);
    return makeChoice(kind, w, metPool(words, new Set(Object.keys(stats))), history, rng);
  });
}
