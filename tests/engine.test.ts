import { describe, expect, it } from 'vitest';
import { PROMPTS } from '../src/games/Choice';
import { DRESSING, SHELVES } from '../src/engine/fashion';
import { letters } from '../src/ui/speech';
import voice from '../src/data/voice.json';
import { nameToEmail, passwordFor } from '../shared/family.mjs';
import { addDays, isStruggling, need, summarize } from '../shared/stats.mjs';
import { placeAnswer } from '../src/engine/distractors';
import { bringBack, buildBossRound, buildRound, NEW_PER_ROUND, type Turn } from '../src/engine/round';
import { answer, introduce, isMastered, type WordStat } from '../src/engine/srs';
import { buy, coins, FASHION, fashionById } from '../src/engine/fashion';
import { inSlot, toggleTreasure, TREASURES, treasureOrder } from '../src/engine/treasure';
import { bossState, creatureStage, growth } from '../src/engine/world';
import { WORDS } from '../src/words';

const today = '2026-01-04';
const seeded = (seed: number) => () => ((seed = (seed * 48271) % 2147483647) - 1) / 2147483646;

function check(turns: Turn[], stats: Record<string, WordStat>) {
  const seen = new Set(Object.keys(stats));
  turns.forEach((t, i) => {
    if (t.kind === 'intro') return void seen.add(t.wordId);
    if (t.kind === 'memory') return void t.wordIds.forEach((id) => expect(seen).toContain(id));
    expect(seen).toContain(t.wordId); // never quizzed before being introduced
    expect(new Set(t.options).size).toBe(t.options.length);
    const expected = t.kind === 'firstLetter' || t.kind === 'letterCase' ? t.wordId[0] : t.kind === 'yesNo' ? (t.said === t.wordId ? 'yes' : 'no') : t.wordId;
    expect(t.options[t.answerIndex]).toBe(expected);
    if (i > 0 && turns[i - 1].kind !== 'intro') expect(turns[i - 1].kind).not.toBe(t.kind);
  });
}

describe('spaced repetition', () => {
  it('needs several days to master a word', () => {
    let s = introduce(today);
    s = answer(s, true, today);
    s = answer(s, true, today);
    expect(s.box).toBe(2);
    expect(isMastered(s)).toBe(false);
    s = answer(s, true, addDays(today, 1));
    s = answer(s, true, addDays(today, 3));
    expect(isMastered(s)).toBe(true);
  });
  it('drops one box on a mistake and keeps the sticker', () => {
    const s = answer({ ...introduce(today), box: 4, peak: 4 }, false, today);
    expect(s).toMatchObject({ box: 3, peak: 4, due: addDays(today, 1) });
  });
});

describe('rounds', () => {
  it('starts with four new words', () => {
    for (let seed = 1; seed < 300; seed++) {
      const turns = buildRound(WORDS, {}, today, seeded(seed));
      expect(turns.filter((t) => t.kind === 'intro')).toHaveLength(NEW_PER_ROUND);
      expect(turns.length).toBeGreaterThanOrEqual(12);
      expect(turns.length).toBeLessThanOrEqual(15);
      check(turns, {});
    }
  });
  it('feeds the creature only food and brings old words back', () => {
    const stats = Object.fromEntries(WORDS.slice(0, 4).map((w) => [w.id, { ...introduce(today), box: 2, peak: 2 }]));
    const kinds = new Set<string>();
    for (let seed = 1; seed < 300; seed++) {
      const first = buildRound(WORDS, {}, today, seeded(seed));
      expect(new Set(first.map((t) => t.kind)).size).toBeGreaterThanOrEqual(5);
      const turns = buildRound(WORDS, stats, today, seeded(seed));
      const asked = new Set(turns.flatMap((t) => ('options' in t && stats[t.wordId] ? [t.wordId] : [])));
      expect(asked.size).toBeGreaterThanOrEqual(3);
      for (const t of [...first, ...turns]) {
        kinds.add(t.kind);
        if (t.kind === 'feed') expect(WORDS.find((w) => w.id === t.wordId)!.category).toBe('food');
      }
    }
    for (const k of ['feed', 'catch', 'shadow', 'yesNo']) expect(kinds).toContain(k);
  });
  it('stays valid with progress at every level', () => {
    for (let seed = 1; seed < 500; seed++) {
      const rng = seeded(seed);
      const stats = Object.fromEntries(
        WORDS.slice(0, 1 + (seed % WORDS.length)).map((w) => [w.id, { ...introduce(today), box: 1 + Math.floor(rng() * 5) }]),
      );
      const turns = buildRound(WORDS, stats, today, rng);
      expect(turns.length).toBeGreaterThanOrEqual(8);
      expect(turns.length).toBeLessThanOrEqual(15);
      check(turns, stats);
      check(buildBossRound(WORDS, stats, today, rng), stats);
    }
  });
  it('never puts the answer in one place three times running', () => {
    const history: number[] = [];
    const rng = seeded(7);
    for (let i = 0; i < 2000; i++) placeAnswer('a', ['b', 'c'], history, rng);
    expect(history.join('')).not.toMatch(/000|111|222/);
    expect(new Set(history).size).toBe(3);
  });
});

describe('words she does not know', () => {
  const known = (recent: boolean[], more = {}) => ({ ...introduce(today), box: 3, peak: 3, due: addDays(today, 5), recent, ...more });
  const stats = Object.fromEntries(WORDS.slice(0, 10).map((w) => [w.id, known([true, true, true])]));
  // Missed yesterday or earlier today, and not due yet.
  stats.cat = known([true, false, false], { box: 1, due: addDays(today, 1) });
  stats.sun = known([false, true, false], { box: 1, due: addDays(today, 1) });

  it('notices misses, and forgets them as she improves', () => {
    expect(need(known([]))).toBe(0);
    expect(need(known([false, true]))).toBeLessThan(need(known([true, false])));
    expect(isStruggling(known([true, false, false]))).toBe(true);
    expect(isStruggling(known([false, false, true, true]))).toBe(false);
  });
  it('come in every round, about twice as often as the others', () => {
    const count: Record<string, number> = {};
    for (let seed = 1; seed <= 300; seed++) {
      const turns = buildRound(WORDS, stats, today, seeded(seed));
      check(turns, Object.fromEntries(Object.entries(stats)));
      expect(turns.length).toBeLessThanOrEqual(15);
      const asked = turns.flatMap((t) => ('options' in t ? [t.wordId] : []));
      for (const id of ['cat', 'sun']) expect(asked.filter((x) => x === id).length).toBeGreaterThanOrEqual(2);
      asked.forEach((id) => (count[id] = (count[id] ?? 0) + 1));
      turns.forEach((t, i) => i && 'options' in t && 'options' in turns[i - 1] && expect((turns[i - 1] as typeof t).wordId).not.toBe(t.wordId));
    }
    const easy = Object.keys(stats).filter((id) => id !== 'cat' && id !== 'sun').map((id) => count[id] ?? 0);
    expect(count.cat).toBeGreaterThan(2 * Math.max(...easy));
  });
  it('are taught again first when they are missed over and over', () => {
    const turns = buildRound(WORDS, { ...stats, cat: known([false, false, false, false], { box: 1 }) }, today, seeded(5));
    const card = turns.findIndex((t) => t.kind === 'intro' && t.again && t.wordId === 'cat');
    expect(card).toBeGreaterThanOrEqual(0);
    expect(turns.findIndex((t) => 'options' in t && t.wordId === 'cat')).toBeGreaterThan(card);
  });
  it('come back twice in the same round after a miss', () => {
    for (let seed = 1; seed < 200; seed++) {
      const turns = buildRound(WORDS, stats, today, seeded(seed));
      const at = turns.findIndex((t) => 'options' in t);
      const word = WORDS.find((w) => w.id === (turns[at] as { wordId: string }).wordId)!;
      const after = bringBack(turns, at, word, new Set([word.id]), WORDS, seeded(seed));
      expect(after.length).toBe(turns.length + 1);
      expect(after.filter((t) => 'options' in t && t.retry && t.wordId === word.id)).toHaveLength(2);
    }
  });
});

describe('rewards', () => {
  it('gives every treasure once, something to wear first, in a fixed order per child', () => {
    const order = treasureOrder('u-1');
    expect(new Set(order.map((t) => t.id)).size).toBe(TREASURES.length);
    expect(order[0].slot).toBe('head');
    expect(treasureOrder('u-1')).toEqual(order);
    expect(treasureOrder('u-2')).not.toEqual(order);
  });
  it('shows one treasure per place', () => {
    const on = toggleTreasure(['hat', 'tent'], 'crown');
    expect(on).toEqual(['tent', 'crown']);
    expect(inSlot(on, 'head')).toBe('crown');
    expect(toggleTreasure(on, 'crown')).toEqual(['tent']);
  });
  it('moves the growth meter with every right answer', () => {
    const s = introduce(today);
    expect(growth({ a: answer(answer(s, true, today), true, today) })).toBeGreaterThan(growth({ a: answer(s, true, today) }));
  });
  it('keeps the rounds towards the boss when a new week starts', () => {
    const played = (start: number, date: string, boss = false) => ({ id: `${start}`, start, date, activeSec: 1, turns: 1, correct: 1, done: true, boss });
    const two = [played(1, today), played(2, addDays(today, 1))];
    expect(bossState(two, undefined, addDays(today, 7)).roundsLeft).toBe(1);
    expect(bossState([...two, played(3, today, true)], undefined, addDays(today, 7)).roundsLeft).toBe(3);
  });
  it('fills the growth meter exactly when the creature grows', () => {
    const stats = (peaks: number[]) => Object.fromEntries(peaks.map((peak, i) => [`w${i}`, { ...introduce(today), box: peak, peak }]));
    expect(growth(stats([4, 4, 4, 3]))).toBeCloseTo(15 / 16);
    expect(creatureStage(stats([4, 4, 4, 3]), 1)).toBe(1);
    expect(creatureStage(stats([4, 4, 4, 4]), 1)).toBe(2);
    expect(growth(stats([4, 4, 4, 4]))).toBeCloseTo(4 / 12);
  });
});

describe('shop', () => {
  const session = (turns: number, bonus?: number) => ({ id: `${turns}`, start: 1, date: today, activeSec: 1, turns, correct: turns, done: true, boss: false, bonus });
  it('sells something after the first round, and never goes into debt', () => {
    const first = buy({}, [session(16)], 'nailspink', toggleTreasure);
    expect(first).toMatchObject({ bought: ['nailspink'], wearing: ['nailspink'] });
    expect(coins([session(16)], first)).toBe(16 - fashionById.get('nailspink')!.price);
    expect(buy(first, [session(16)], 'princess', toggleTreasure)).toBe(first);
    expect(buy(first, [session(160)], 'nailspink', toggleTreasure)).toBe(first);
    expect(coins([session(10, 6)], {})).toBe(16);
  });
  it('shares places between treasures and bought things', () => {
    expect(toggleTreasure(['hat', 'tutu'], 'tiara')).toEqual(['tutu', 'tiara']);
    expect(toggleTreasure(['tiara'], 'crown')).toEqual(['crown']);
    const ids = [...FASHION, ...TREASURES].map((x) => x.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('summary', () => {
  it('counts minutes, known and struggling words', () => {
    const words = {
      dog: { ...introduce(today), box: 4 },
      cat: { ...introduce(today), recent: [false, false, true] },
    };
    const sessions = [
      { date: today, activeSec: 300, done: true },
      { date: addDays(today, -6), activeSec: 120, done: false },
      { date: addDays(today, -7), activeSec: 999, done: true },
    ];
    expect(summarize(words, sessions, today)).toMatchObject({
      minutesToday: 5, minutesWeek: 7, roundsWeek: 1, known: ['dog'], learning: ['cat'], struggling: ['cat'],
    });
  });
  it('turns a 4-digit code into a password Firebase accepts', () => {
    expect(passwordFor('1234').length).toBeGreaterThanOrEqual(6);
  });
  it('maps Hebrew names to stable addresses', () => {
    expect(nameToEmail(' נועה ')).toBe(nameToEmail('נועה'));
    expect(nameToEmail('נועה')).toMatch(/^u-[0-9a-f]+@word-creatures\.invalid$/);
  });
});

describe('weekly email', () => {
  it('escapes names and lists words', async () => {
    const { reportHtml } = await import('../scripts/report.mjs');
    const html = reportHtml([{ firstName: '<b>x', words: { dog: { box: 4 } }, sessions: [] }], WORDS, today);
    expect(html).toContain('&lt;b&gt;x');
    expect(html).toContain('<bdi>dog</bdi>');
  });
});

describe('the recorded voice', () => {
  const recorded = new Set(Object.keys(voice).map(letters));

  it('has every item and instruction', () => {
    const texts = [...FASHION, ...TREASURES].map((x) => x.he).concat(Object.values(PROMPTS), Object.values(DRESSING), SHELVES.map(([, he]) => he));
    expect(texts.filter((t) => !recorded.has(letters(t)))).toEqual([]);
  });

  it('has every English word and letter', () => {
    const texts = [...WORDS.map((w) => w.en), ...'abcdefghijklmnopqrstuvwxyz'];
    expect(texts.filter((t) => !recorded.has(letters(t)))).toEqual([]);
  });

  it('has every sentence that is written inside a say()', () => {
    const files = import.meta.glob<string>('../src/**/*.{ts,tsx}', { eager: true, query: '?raw', import: 'default' });
    const lines = Object.values(files).join('\n').split('\n').filter((l) => /\bsay(After)?\(/.test(l));
    const texts = lines.flatMap((l) => l.slice(l.search(/\bsay(After)?\(/)).match(/'[^']*[\u05d0-\u05ea][^']*'/g) ?? []);
    expect(texts.length).toBeGreaterThan(20);
    expect(texts.filter((t) => !recorded.has(letters(t)))).toEqual([]);
  });
});
