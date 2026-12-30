import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PROMPTS } from '../src/games/Choice';
import { DRESSING, SHELVES } from '../src/engine/fashion';
import { letters } from '../src/ui/speech';
import voice from '../src/data/voice.json';
import { nameToEmail, passwordFor } from '../shared/family.mjs';
import { addDays, isKnown, isStruggling, need, summarize } from '../shared/stats.mjs';
import { placeAnswer } from '../src/engine/distractors';
import { bringBack, buildBossRound, buildRound, NEW_PER_ROUND, type Turn } from '../src/engine/round';
import { answer, introduce, isMastered, restsUntil, type WordStat } from '../src/engine/srs';
import { buy, coins, FASHION, fashionById } from '../src/engine/fashion';
import { inSlot, openTreasures, toggleTreasure, TREASURES, treasureOrder, treasuresFound } from '../src/engine/treasure';
import { allLearned, bossState, creatureStage, growBar, grown, growth, legacyStage, stageOf, seenBefore, unseenGrowth, weekBar, weeklyStart } from '../src/engine/world';
import { nextTuesday, openWords, WEEKS, weekRelease, WORDS } from '../src/words';
import { openFashion } from '../src/engine/fashion';
import { GROW_CHEERS, NEW_WORDS } from '../src/world/Home';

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

  describe('making a mistake good on the same day', () => {
    const minute = 60_000;
    const start = { ...introduce(today), box: 3, peak: 4, due: today };
    const after = (...answers: [boolean, number][]) => answers.reduce((s, [ok, at]) => answer(s, ok, today, at * minute), answer(start, false, today, 0));

    it('takes two right answers in a row, both at least 5 minutes later', () => {
      expect(after([true, 5])).toMatchObject({ box: 2, due: addDays(today, 1) });
      const good = after([true, 5], [true, 6]);
      expect(good).toMatchObject({ box: 3, peak: 4, due: today, correct: 2, wrong: 1 });
      expect(good).not.toHaveProperty('missed');
      // From here the word goes on as usual.
      expect(answer(good, true, today, 7 * minute)).toMatchObject({ box: 4, due: addDays(today, 4) });
    });
    it('does not count right answers sooner than that', () => {
      expect(after([true, 1], [true, 4], [true, 6])).toMatchObject({ box: 2, due: addDays(today, 1) });
      expect(after([true, 1], [true, 4], [true, 6], [true, 7])).toMatchObject({ box: 3, due: today });
    });
    it('starts over after another mistake', () => {
      expect(after([true, 6], [false, 7], [true, 13])).toMatchObject({ box: 1, due: addDays(today, 1) });
      // Only the last mistake is made good.
      expect(after([true, 6], [false, 7], [true, 13], [true, 14])).toMatchObject({ box: 2 });
    });
    it('gives back the old date of a word that was not due yet', () => {
      const early = { ...start, due: addDays(today, 3) };
      const s = [6, 7].reduce((x, at) => answer(x, true, today, at * minute), answer(early, false, today, 0));
      expect(s).toMatchObject({ box: 3, due: addDays(today, 3) });
    });
    it('is not needed the next day, when the word moves up as usual', () => {
      const s = answer(after([true, 6]), true, addDays(today, 1), 24 * 60 * minute);
      expect(s).toMatchObject({ box: 3, due: addDays(today, 3) });
      expect(s).not.toHaveProperty('missed');
    });
  });
});

describe('rounds', () => {
  it('starts with four new words', () => {
    for (let seed = 1; seed < 300; seed++) {
      const turns = buildRound(WORDS, {}, today, seeded(seed));
      expect(turns.filter((t) => t.kind === 'intro')).toHaveLength(NEW_PER_ROUND);
      expect(turns.length).toBeGreaterThanOrEqual(11);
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

describe('words she knows', () => {
  const at = (day: string) => Date.parse(`${day}T16:00:00`);
  const after = (answers: boolean[], day = today) => answers.reduce((s, ok) => answer(s, ok, day, at(day)), introduce(day));
  const asked = (turns: Turn[]) => turns.flatMap((t) => ('options' in t ? [t.wordId] : t.kind === 'memory' ? t.wordIds : []));

  it('are the ones she gets right about 3 times out of 4, and not one she just missed', () => {
    expect(isKnown(after([true, true]))).toBe(false);
    expect(isKnown(after([true, true, true]))).toBe(true);
    expect(isKnown(after([false, true, true, true]))).toBe(true);
    expect(isKnown(after([true, false, true]))).toBe(false);
    expect(isKnown(after([true, true, true, true, false]))).toBe(false);
    // Whatever rests already counts for growing, or the meter would wait for a word that is not asked.
    for (let n = 0; n < 64; n++) {
      const s = after([0, 1, 2, 3, 4, 5].map((i) => !!(n & (1 << i))));
      if (isKnown(s)) expect(grown(s, growBar(7))).toBe(true);
    }
  });

  it('rest for three days, then pop in a couple at a time, once each', () => {
    const stats = Object.fromEntries(WORDS.slice(0, 16).map((w, i) => [w.id, after(i < 8 ? [true, true, true] : [true, false])]));
    const easy = WORDS.slice(0, 8).map((w) => w.id);
    for (let seed = 1; seed < 200; seed++) {
      for (const d of [0, 1, 2]) expect(asked(buildRound(WORDS, stats, addDays(today, d), seeded(seed))).filter((id) => easy.includes(id))).toEqual([]);
      const turns = buildRound(WORDS, stats, addDays(today, 3), seeded(seed)).filter((t) => 'options' in t);
      const back = asked(turns).filter((id) => easy.includes(id));
      expect(back).toHaveLength(2);
      expect(new Set(back).size).toBe(2);
    }
  });

  it('still fill the round when there is too little else, the longest rested first', () => {
    const later = addDays(today, 1);
    const words = WORDS.slice(0, 17);
    const stats = Object.fromEntries(words.map((w, i) => [w.id, i < 8 ? after([true, true, true], later) : after([true, true, true])]));
    for (let seed = 1; seed < 200; seed++) {
      const turns = buildRound(words, stats, later, seeded(seed));
      expect(turns.length).toBeGreaterThanOrEqual(8);
      expect(new Set(asked(turns)).size).toBeGreaterThanOrEqual(4);
      const seen = asked(turns.filter((t) => 'options' in t));
      expect(Math.max(...seen.map((id) => seen.filter((x) => x === id).length))).toBeLessThanOrEqual(2);
      check(turns, stats);
      // One word left to learn: it comes most, but not all the time.
      const one = { ...stats, [words[0].id]: after([true, false], later) };
      const n = asked(buildRound(words, one, later, seeded(seed)).filter((t) => 'options' in t)).filter((id) => id === words[0].id).length;
      expect(n).toBeGreaterThanOrEqual(2);
      expect(n).toBeLessThanOrEqual(3);
    }
  });

  it('are mastered with the first right answer after a rest', () => {
    const s = after([true, true, true]);
    expect(s.box).toBe(2);
    const back = answer(s, true, addDays(today, 3), at(addDays(today, 3)));
    expect(back.box).toBe(4);
    expect(restsUntil(back)).toBe(addDays(today, 7));
  });

  it('rest also when they were saved before the time of the answer was kept', () => {
    const { last, ...old } = after([true, true, true]);
    expect(restsUntil(old)).toBe(addDays(today, 3));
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
    expect(growth({ dog: answer(answer(s, true, today), true, today) }, today)).toBeGreaterThan(growth({ dog: answer(s, true, today) }, today));
  });
  it('keeps the rounds towards the boss when a new week starts', () => {
    const played = (start: number, date: string, boss = false) => ({ id: `${start}`, start, date, activeSec: 1, turns: 1, correct: 1, done: true, boss });
    const two = [played(1, today), played(2, addDays(today, 1))];
    expect(bossState(two, undefined, addDays(today, 7)).roundsLeft).toBe(1);
    expect(bossState([...two, played(3, today, true)], undefined, addDays(today, 7)).roundsLeft).toBe(3);
  });
  // Week 1 runs Tuesday Dec 22 to Monday Dec 28, 2026; week 2's words come on Dec 29.
  const tuesday = '2026-12-22', friday = '2026-12-25', sunday = '2026-12-27', monday = '2026-12-28';
  const tried = (right: number, wrong: number) => {
    let s = introduce(tuesday);
    for (let i = 0; i < wrong; i++) s = answer(s, false, tuesday);
    for (let i = 0; i < right; i++) s = answer(s, true, tuesday);
    return s;
  };
  const week = (stat: WordStat) => Object.fromEntries(WEEKS[0].map((w) => [w.id, stat]));
  it('counts a word by how often she gets it right, with a bar that drops as Tuesday comes closer', () => {
    expect([tuesday, friday, sunday, monday].map((d) => weekBar(0, d))).toEqual([0.7, 2 / 3, 0.5, 0]);
    // 4 right of 5 is 80%: enough all week, on the very first day.
    expect(grown(tried(4, 1), weekBar(0, tuesday))).toBe(true);
    // 2 right of 4 is half: not yet early in the week, enough on Sunday.
    expect(grown(tried(2, 2), weekBar(0, friday))).toBe(false);
    expect(grown(tried(2, 2), weekBar(0, sunday))).toBe(true);
    // On Monday every word she has tried counts, even one she finds hard.
    expect(grown(tried(0, 2), weekBar(0, monday))).toBe(true);
    expect(creatureStage(week(tried(0, 2)), 1, 0, monday)).toBe(2);
    expect(creatureStage(week(tried(0, 2)), 1, 0, sunday)).toBe(1);
    // A week whose Monday has passed counts the same way.
    expect(creatureStage(week(tried(0, 1)), 1, 0, '2027-01-02')).toBeGreaterThanOrEqual(2);
  });
  it('never takes a grown word back, and keeps the hard words coming back', () => {
    const s = tried(3, 0);
    expect(grown(s, 0.8)).toBe(true);
    const after = answer(answer(s, false, tuesday), false, tuesday);
    expect(grown(after, 0.8)).toBe(true);
    expect(after.due > tuesday).toBe(true);
    // Saved before the best rate was kept: a mistake does not take it away either.
    const old = { ...introduce(tuesday), correct: 3, recent: [true, true, true] };
    expect(grown(answer(old, false, tuesday), 0.8)).toBe(true);
    // The rule that was live before still counts.
    expect(grown({ ...introduce(tuesday), peak: 3, correct: 3 }, 0.8)).toBe(true);
  });
  it('fills the growth meter with every right answer, and exactly when the creature grows', () => {
    let s = introduce(tuesday);
    let last = growth(week(s), tuesday);
    for (const ok of [true, false, true, true]) {
      s = answer(s, ok, tuesday);
      const now = growth(week(s), tuesday);
      if (ok) expect(now).toBeGreaterThan(last);
      expect(now).toBeGreaterThanOrEqual(last);
      last = now;
    }
    expect(last).toBe(1);
    expect(creatureStage(week(s), 1, 0, tuesday)).toBe(2);
    const almost = { ...week(s), [WEEKS[0][0].id]: tried(2, 2) };
    expect(growth(almost, tuesday)).toBeLessThan(1);
    expect(creatureStage(almost, 1, 0, tuesday)).toBe(1);
    // The meter rises by itself as the bar drops, and fills on Monday.
    expect(growth(almost, sunday)).toBe(1);
  });
  it('does not count the memory game: it only finds pairs', () => {
    expect(readFileSync('src/games/Round.tsx', 'utf8')).toMatch(/turn\.kind === 'intro' \|\| turn\.kind === 'memory'\) return;/);
  });
});

/** A child's saved words: every word of the given weeks learned (box 4), and `extra` more words of the next week. */
function learnedWeeks(weeks: number, extra = 0, peak = 4) {
  const words = [...WEEKS.slice(0, weeks).flat(), ...(WEEKS[weeks] ?? []).slice(0, extra)];
  return Object.fromEntries(words.map((w) => [w.id, { ...introduce(today), box: peak, peak, correct: 5 }]));
}

describe('weeks', () => {
  it('opens a new week every Tuesday', () => {
    expect(weekRelease(1)).toBe('2026-12-22');
    expect(weekRelease(2)).toBe('2026-12-29');
    expect(new Date(`${weekRelease(3)}T12:00:00`).getDay()).toBe(2);
    expect(openWords('2026-12-25').map((w) => w.id)).toEqual(WEEKS[0].map((w) => w.id));
    expect(openWords('2026-12-28')).toHaveLength(WEEKS[0].length);
    expect(openWords('2026-12-29')).toHaveLength(WEEKS[0].length + 5);
    // Words played before the first Tuesday are open too.
    expect(openWords('2026-12-01')).toHaveLength(WEEKS[0].length);
    expect(nextTuesday('2026-12-25')).toBe('2026-12-29');
    expect(nextTuesday('2026-12-28')).toBe('2026-12-29');
    expect(nextTuesday('2026-12-29')).toBe('2027-01-05');
  });
  it('has 5 new words, shop items and treasures in every week after the first', () => {
    WEEKS.slice(1).forEach((words, i) => {
      expect(words).toHaveLength(5);
      expect(FASHION.filter((f) => f.week === i + 2).length).toBeGreaterThan(0);
      expect(TREASURES.filter((t) => t.week === i + 2).length).toBeGreaterThan(0);
    });
  });
  it('puts new things in the shop on their Tuesday', () => {
    const before = openFashion('2026-12-28').map((f) => f.id);
    expect(before).toEqual(FASHION.filter((f) => !f.week).map((f) => f.id));
    expect(openFashion('2026-12-29').length).toBeGreaterThan(before.length);
    // What was bought stays paid for, whatever the day.
    expect(coins([{ id: '1', start: 1, date: today, activeSec: 1, turns: 100, correct: 1, done: true, boss: false }], { bought: ['starband'] })).toBe(100 - fashionById.get('starband')!.price);
  });
  it('grows the creature one stage for every learned week', () => {
    expect(creatureStage({}, 0)).toBe(0);
    expect(creatureStage({}, 1)).toBe(1);
    expect(creatureStage(learnedWeeks(0, 0), 3)).toBe(1);
    expect(creatureStage(learnedWeeks(1, 4), 9)).toBe(2);
    expect(creatureStage(learnedWeeks(2), 9)).toBe(3);
    expect(creatureStage(learnedWeeks(3), 9)).toBe(4);
    // Early in the week, right answers alone are not enough: the words need the bar.
    expect(creatureStage(learnedWeeks(1, 0, 2), 9, 0, '2026-12-22')).toBe(1);
    expect(creatureStage(learnedWeeks(1, 0, 3), 9, 0, '2026-12-22')).toBe(2);
  });
  it('says new words come on Tuesday only when every open word is learned', () => {
    expect(allLearned(learnedWeeks(1), '2026-12-28')).toBe(true);
    expect(allLearned(learnedWeeks(1), '2026-12-29')).toBe(false);
    expect(allLearned(learnedWeeks(1, 4), '2026-12-29')).toBe(false);
    expect(allLearned(learnedWeeks(2), '2026-12-29')).toBe(true);
    // A new week starts the meter again from where the new words are.
    expect(growth(learnedWeeks(1), '2026-12-29')).toBe(0);
    expect(growth(learnedWeeks(1, 2), '2026-12-29')).toBeCloseTo(2 / 5);
  });
});

describe('progress saved before weekly stages', () => {
  const played = (n: number, date = '2026-12-23') => Array.from({ length: n }, (_, i) => ({ id: `${i}`, start: i + 1, date, activeSec: 60, turns: 14, correct: 12, done: true, boss: false }));
  it('never makes a creature smaller than it was', () => {
    for (let mastered = 0; mastered <= WEEKS[0].length; mastered++) {
      const words = Object.fromEntries(WEEKS[0].slice(0, mastered).map((w) => [w.id, { ...introduce(today), box: 4, peak: 4 }]));
      for (const rounds of [0, 1, 5]) {
        const old = legacyStage(words, rounds);
        const saved = { words, sessions: played(rounds), world: { species: 'fluff' as const } };
        // Just loaded, before or after the start was saved, and when it could not be read.
        expect(stageOf(saved)).toBe(old);
        expect(stageOf({ ...saved, weekly: weeklyStart(words, rounds) })).toBe(old);
        expect(stageOf({ ...saved, weekly: null })).toBe(old);
      }
    }
  });
  it('keeps growing every week from where it was', () => {
    // Four words learned: the old creature had grown once; learning week 1 grows it again.
    const four = Object.fromEntries(WEEKS[0].slice(0, 4).map((w) => [w.id, { ...introduce(today), box: 4, peak: 4 }]));
    const weekly = weeklyStart(four, 5);
    expect(weekly.stageBonus).toBe(1);
    const sessions = played(5);
    expect(stageOf({ words: four, sessions, world: {}, weekly })).toBe(2);
    expect(stageOf({ words: learnedWeeks(1), sessions, world: {}, weekly })).toBe(3);
    expect(stageOf({ words: learnedWeeks(2), sessions, world: {}, weekly })).toBe(4);
    expect(stageOf({ words: learnedWeeks(3), sessions, world: {}, weekly })).toBe(4);
  });

  it('celebrates growth that came between rounds, once', () => {
    const sessions = played(3);
    const weekly = { since: '2026-12-14', stageBonus: 0 };
    // Every word of week 1 tried but not known well: on its Monday, or later, they count.
    const words = Object.fromEntries(WEEKS[0].map((w) => [w.id, { ...introduce(today), correct: 1, wrong: 3, recent: [false, false, true, false] }]));
    const late = '2027-03-01';
    const p = { words, sessions, world: {}, weekly };
    expect(seenBefore(p, late)).toBe(1);
    expect(unseenGrowth({ ...p, seen: seenBefore(p, late) }, late)).toEqual([1, 2]);
    expect(unseenGrowth({ ...p, seen: 2 }, late)).toBeUndefined();
    // Not known (offline): no party rather than a wrong one.
    expect(unseenGrowth({ ...p, seen: null }, late)).toBeUndefined();
    // Learned by the earlier rule, so she saw it in a round.
    const before = { ...p, words: learnedWeeks(1) };
    expect(unseenGrowth({ ...before, seen: seenBefore(before, late) }, late)).toBeUndefined();
    // A new child: the egg hatches in her first round.
    const fresh = { words: {}, sessions: [], world: {} };
    expect(unseenGrowth({ ...fresh, seen: seenBefore(fresh, late) }, late)).toBeUndefined();
  });
  it('keeps every treasure already found, in the same order', () => {
    // The order before weekly treasures, copied from the old code.
    function oldOrder(uid: string) {
      let seed = 7;
      for (const c of uid) seed = (seed * 31 + c.charCodeAt(0)) % 2147483647;
      const rng = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
      const list = TREASURES.filter((t) => !t.week);
      for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
      }
      const first = list.findIndex((t) => t.slot === 'head');
      return [list[first], ...list.filter((_, i) => i !== first)];
    }
    for (const uid of ['u-1', 'u-d7a0d7a0', 'AbC123xyz', 'Zq9']) {
      const old = oldOrder(uid);
      expect(old).toHaveLength(21);
      expect(treasureOrder(uid).slice(0, old.length)).toEqual(old);
      for (const rounds of [0, 1, 7, 21, 30]) expect(treasuresFound(uid, played(rounds))).toEqual(old.slice(0, rounds));
    }
  });
  it('brings new treasures in chests after their Tuesday', () => {
    const before = played(30, '2026-12-27');
    const after = [...before, ...played(2, '2026-12-29').map((s, i) => ({ ...s, id: `n${i}`, start: 100 + i }))];
    const found = treasuresFound('u-1', after);
    expect(found).toHaveLength(23);
    expect(found.slice(21).every((t) => t.week === 2)).toBe(true);
    // Rounds not finished open no chest.
    expect(treasuresFound('u-1', [...before, { ...after[30], done: false }])).toHaveLength(21);
    expect(openTreasures('2026-12-28')).toHaveLength(21);
    expect(openTreasures('2026-12-29').length).toBeGreaterThan(21);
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
    const texts = [...FASHION, ...TREASURES].map((x) => x.he).concat(Object.values(PROMPTS), Object.values(DRESSING), SHELVES.map(([, he]) => he), NEW_WORDS, ...GROW_CHEERS, 'אוצרות חדשים יגיעו ביום שלישי הקרוב!');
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

describe('parent word chart', () => {
  const stat = (box: number, recent: boolean[]) => ({ box, peak: box, due: '2026-12-25', correct: 3, wrong: 1, recent });
  it('sorts each word into one level', async () => {
    const { levelOf } = await import('../src/parent/Dashboard');
    expect(levelOf(undefined)).toBe('new');
    expect(levelOf(stat(5, [true, true, true]))).toBe('known');
    expect(levelOf(stat(4, [true, true]))).toBe('known');
    expect(levelOf(stat(2, [true, true]))).toBe('learning');
    expect(levelOf(stat(2, [true, false, false]))).toBe('hard');
  });
});

describe('letters page', () => {
  it('has a recording for every letter', async () => {
    const { ALPHABET } = await import('../src/world/Letters');
    const voice = (await import('../src/data/voice.json')).default as Record<string, string>;
    const keys = new Set(Object.keys(voice).map((t) => t.toLowerCase().replace(/[^a-z]/g, '')));
    expect(ALPHABET).toHaveLength(26);
    for (const L of ALPHABET) expect(keys.has(L.toLowerCase())).toBe(true);
  });
  it('records what the letters game says, and has no spoken words on it', async () => {
    const { FIND, PRAISE, DONE } = await import('../src/world/Letters');
    const voice = (await import('../src/data/voice.json')).default as Record<string, string>;
    const letters = (t: string) => t.toLowerCase().replace(/[^a-z\u05d0-\u05ea]/g, '');
    const keys = new Set(Object.keys(voice).map(letters));
    for (const t of [FIND, ...PRAISE, DONE]) expect(keys.has(letters(t)), t).toBe(true);
    // Every letter key appears once, so upper and lower case can't play different recordings.
    const single = Object.keys(voice).filter((t) => letters(t).length === 1);
    expect(new Set(single.map(letters)).size).toBe(single.length);
  });
  it('picks five different letters, unopened ones first', async () => {
    const { pickLetters, ALPHABET } = await import('../src/world/Letters');
    const opened = new Set(ALPHABET.slice(0, 23));
    const picked = pickLetters(opened);
    expect(new Set(picked).size).toBe(5);
    expect(picked.slice(0, 3).sort()).toEqual(['X', 'Y', 'Z']);
  });
});
