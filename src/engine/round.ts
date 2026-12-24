import type { Word } from '../words';
import { letterDistractors, pickDistractors, placeAnswer } from './distractors';
import { Rng, shuffle } from './random';
import type { WordStat } from './srs';

export type ChoiceGame = 'hearPick' | 'feed' | 'picToWord' | 'heToEn' | 'enToHe' | 'firstLetter' | 'letterCase';
export type Turn =
  | { kind: 'intro'; wordId: string }
  | { kind: 'memory'; wordIds: string[] }
  | { kind: ChoiceGame; wordId: string; options: string[]; answerIndex: number; retry?: boolean };

export const NEW_PER_ROUND = 4;
export const ROUND_TURNS = 14;
const BOSS_WORDS = 10;

export function gamesForBox(box: number): ChoiceGame[] {
  if (box <= 1) return ['hearPick', 'feed'];
  if (box === 2) return ['picToWord', 'heToEn', 'hearPick', 'firstLetter'];
  return ['enToHe', 'firstLetter', 'letterCase', 'picToWord', 'heToEn'];
}

export function makeChoice(kind: ChoiceGame, word: Word, pool: Word[], history: number[], rng: Rng): Turn {
  if (kind === 'firstLetter' || kind === 'letterCase') {
    const letter = word.en[0];
    return { kind, wordId: word.id, ...placeAnswer(letter, letterDistractors(letter, 2, rng), history, rng) };
  }
  // Fewer cards when the child has to tap each one to hear it.
  const n = kind === 'picToWord' || kind === 'heToEn' ? 2 : 3;
  const others = pickDistractors(word, pool, n, rng).map((w) => w.id);
  return { kind, wordId: word.id, ...placeAnswer(word.id, others, history, rng) };
}

function chooseGame(box: number, previous: string | undefined, used: Map<string, number>, rng: Rng): ChoiceGame {
  const fresh = gamesForBox(box).filter((g) => g !== previous);
  return shuffle(fresh, rng).sort((a, b) => (used.get(a) ?? 0) - (used.get(b) ?? 0))[0];
}

/** Words to practise now: due ones first (weakest first), then the ones closest to due. */
export function reviewOrder(stats: Record<string, WordStat>, words: Word[], today: string, rng: Rng): Word[] {
  return shuffle(words.filter((w) => stats[w.id]), rng).sort((a, b) => {
    const x = stats[a.id];
    const y = stats[b.id];
    const dueX = x.due <= today;
    const dueY = y.due <= today;
    if (dueX !== dueY) return dueX ? -1 : 1;
    return dueX ? x.box - y.box : x.due.localeCompare(y.due);
  });
}

export function buildRound(words: Word[], stats: Record<string, WordStat>, today: string, rng: Rng = Math.random): Turn[] {
  const shaky = words.filter((w) => stats[w.id] && stats[w.id].box <= 1).length;
  const newLimit = shaky >= 8 ? 1 : shaky >= 5 ? 2 : NEW_PER_ROUND;
  const fresh = words.filter((w) => !stats[w.id]).slice(0, newLimit);
  const review = reviewOrder(stats, words, today, rng).slice(0, 10);

  // Each entry is one turn still to be scheduled. New words get two practice turns after their intro.
  const boxOf = (w: Word) => stats[w.id]?.box ?? 1;
  const active = [...fresh, ...review];
  if (!active.length) return [];
  const useMemory = active.length >= 3 && ROUND_TURNS > fresh.length * 3;
  const budget = ROUND_TURNS - fresh.length - (useMemory ? 1 : 0);
  const practice: Word[] = [...fresh, ...fresh, ...review];
  for (let i = 0; practice.length < budget - 2; i++) practice.push(active[i % active.length]);
  practice.length = Math.min(practice.length, budget);

  const turns: Turn[] = [];
  const history: number[] = [];
  const used = new Map<string, number>();
  const push = (turn: Turn) => {
    turns.push(turn);
    used.set(turn.kind, (used.get(turn.kind) ?? 0) + 1);
  };

  const introQueue = [...fresh];
  const waiting = shuffle(practice, rng);
  const introduced = new Set(Object.keys(stats));
  while (introQueue.length || waiting.length) {
    const last = turns[turns.length - 1];
    const ready = waiting.findIndex((w) => introduced.has(w.id) && !(last && 'wordId' in last && last.wordId === w.id));
    // Meet new words early, mixed with practice instead of all in a block.
    if (introQueue.length && (ready < 0 || (last?.kind !== 'intro' && rng() < 0.55))) {
      const w = introQueue.shift()!;
      introduced.add(w.id);
      push({ kind: 'intro', wordId: w.id });
      continue;
    }
    const [w] = waiting.splice(ready < 0 ? 0 : ready, 1);
    push(makeChoice(chooseGame(boxOf(w), last?.kind, used, rng), w, words, history, rng));
  }

  if (useMemory) {
    const pairs = shuffle(active, rng).slice(0, Math.min(4, active.length));
    const afterIntros = turns.reduce((at, t, i) => (t.kind === 'intro' ? i + 1 : at), 0);
    const at = afterIntros + Math.floor(rng() * (turns.length - afterIntros + 1));
    turns.splice(at, 0, { kind: 'memory', wordIds: pairs.map((w) => w.id) });
  }
  return turns;
}

export function buildBossRound(words: Word[], stats: Record<string, WordStat>, today: string, rng: Rng = Math.random): Turn[] {
  const known = words.filter((w) => stats[w.id]);
  const rate = (w: Word) => {
    const r = stats[w.id].recent;
    return r.length ? r.filter(Boolean).length / r.length : 0.5;
  };
  const picked = shuffle(known, rng).sort((a, b) => rate(a) - rate(b)).slice(0, BOSS_WORDS);
  const history: number[] = [];
  const used = new Map<string, number>();
  let previous: string | undefined;
  return shuffle(picked, rng).map((w) => {
    const kind = chooseGame(stats[w.id].box, previous, used, rng);
    previous = kind;
    used.set(kind, (used.get(kind) ?? 0) + 1);
    return makeChoice(kind, w, words, history, rng);
  });
}
