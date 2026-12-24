import { describe, expect, it } from 'vitest';
import { nameToEmail, passwordFor } from '../shared/family.mjs';
import { addDays, summarize } from '../shared/stats.mjs';
import { placeAnswer } from '../src/engine/distractors';
import { buildBossRound, buildRound, NEW_PER_ROUND, type Turn } from '../src/engine/round';
import { answer, introduce, isMastered, type WordStat } from '../src/engine/srs';
import { inSlot, toggleTreasure, TREASURES, treasureOrder } from '../src/engine/treasure';
import { creatureStage, growth } from '../src/engine/world';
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
    const expected = t.kind === 'firstLetter' || t.kind === 'letterCase' ? t.wordId[0] : t.wordId;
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
  it('fills the growth meter exactly when the creature grows', () => {
    const stats = (peaks: number[]) => Object.fromEntries(peaks.map((peak, i) => [`w${i}`, { ...introduce(today), box: peak, peak }]));
    expect(growth(stats([4, 4, 4, 3]))).toBeCloseTo(15 / 16);
    expect(creatureStage(stats([4, 4, 4, 3]), 1)).toBe(1);
    expect(creatureStage(stats([4, 4, 4, 4]), 1)).toBe(2);
    expect(growth(stats([4, 4, 4, 4]))).toBeCloseTo(4 / 12);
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
