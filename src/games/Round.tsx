import { useEffect, useRef, useState } from 'preact/hooks';
import { MEMORY_BONUS } from '../engine/fashion';
import { makeChoice, type Turn } from '../engine/round';
import { Creature, Monster, type Mood } from '../world/Creature';
import type { Species } from '../engine/world';
import { artUrl, Pic } from '../ui/Pic';
import { say } from '../ui/speech';
import { burst, fly } from '../fx/fx';
import { sfx } from '../fx/sfx';
import { Scene } from '../world/Scene';
import { byId, spoken, WORDS } from '../words';
import { Choice, cue, PROMPTS } from './Choice';
import { Intro } from './Intro';
import { Memory } from './Memory';

/** Time between taps counts as playing only up to this long. */
const IDLE_CAP = 20_000;

export interface Tally {
  activeSec: number;
  turns: number;
  correct: number;
  bonus: number;
  done: boolean;
}

interface Props {
  turns: Turn[];
  boss: boolean;
  species: Species;
  stage: number;
  wearing?: string[];
  /** Words from earlier rounds. Remembering one earns extra coins. */
  known: string[];
  onAnswer(wordId: string, ok: boolean): void;
  onIntro(wordId: string): void;
  onProgress(tally: Tally): void;
  onExit(): void;
}

const PRAISE = ['יש!', 'מעולה!', 'וואו!', 'אלופה!', 'מדהים!', 'בול!', 'איזה יופי!', 'כוכבת!'];

export function Round({ turns: initial, boss, species, stage, wearing, known, onAnswer, onIntro, onProgress, onExit }: Props) {
  const [turns, setTurns] = useState(initial);
  const [index, setIndex] = useState(0);
  const [mood, setMood] = useState<Mood>('idle');
  const [streak, setStreak] = useState(0);
  const [stars, setStars] = useState(0);
  const [praise, setPraise] = useState('');
  const [extra, setExtra] = useState(0);
  const old = useRef(new Set(known));
  const [hit, setHit] = useState(false);
  const tally = useRef({ ms: 0, last: Date.now(), turns: 0, correct: 0, bonus: 0 });
  const explained = useRef(new Set<string>());
  const retried = useRef(new Set<string>());
  const buddy = useRef<HTMLDivElement>(null);
  const monster = useRef<HTMLDivElement>(null);
  const counter = useRef<HTMLDivElement>(null);
  const turn = turns[index];
  // A delayed "next" must not fire after the child has left the round.
  const alive = useRef(true);
  useEffect(() => () => void (alive.current = false), []);
  // An added retry makes the round longer, but the bar never moves back.
  const shown = useRef(0);
  shown.current = Math.max(shown.current, index / turns.length);

  function tap() {
    const now = Date.now();
    tally.current.ms += Math.min(now - tally.current.last, IDLE_CAP);
    tally.current.last = now;
  }

  useEffect(() => {
    setMood('idle');
    setPraise('');
    setHit(false);
    if (turn.kind === 'intro') {
      const w = byId.get(turn.wordId)!;
      const first = !explained.current.has('intro');
      explained.current.add('intro');
      say(...(first ? [{ he: 'מילה חדשה! הקשיבי ותגידי אחריי!' }] : []), { en: w.en }, { he: spoken(w) }, { en: w.en });
      return;
    }
    if (turn.kind === 'memory') {
      say({ he: 'בואי נמצא זוגות!' });
      return;
    }
    // Instructions are read aloud the first time each game shows up in a round.
    const first = !explained.current.has(turn.kind);
    explained.current.add(turn.kind);
    say(...(first ? [{ he: PROMPTS[turn.kind] }] : []), ...cue(turn, byId.get(turn.wordId)!));
  }, [index]);

  function next() {
    if (!alive.current) return;
    tap();
    const t = tally.current;
    t.turns++;
    const done = index + 1 >= turns.length;
    onProgress({ activeSec: Math.round(t.ms / 1000), turns: t.turns, correct: t.correct, bonus: t.bonus, done });
    if (!done) setIndex(index + 1);
  }

  /** Every finished turn earns a coin, however many tries it took. */
  function coinFrom(el: Element | null, n = 1) {
    fly(artUrl('ui/coin'), el, counter.current).then(() => {
      if (!alive.current) return;
      setStars((all) => all + n);
      sfx.star();
      burst(counter.current, { count: 12, power: 6, shapes: ['star'], colors: ['#ffe14d', '#ffb627'] });
    });
  }

  /** A word from an earlier round, answered from memory. A yes/no is half luck. */
  const remembered = () => 'options' in turn && turn.kind !== 'yesNo' && !turn.retry && old.current.has(turn.wordId);

  function right(card: Element | null, first: boolean) {
    const run = first ? streak + 1 : 0;
    setStreak(run);
    setPraise(PRAISE[Math.floor(Math.random() * PRAISE.length)]);
    sfx.good(run);
    burst(card, { count: 34 + Math.min(run, 6) * 9, power: 11 + Math.min(run, 6) });
    const gift = first && remembered() ? MEMORY_BONUS : 0;
    setExtra(gift);
    tally.current.bonus += gift;
    coinFrom(card, 1 + gift);
    if (boss) {
      setMood('happy');
      fly(artUrl('ui/star'), buddy.current, monster.current, { size: 70, ms: 520, spin: 720 }).then(() => {
        if (!alive.current) return;
        setHit(true);
        sfx.hit();
        burst(monster.current, { count: 30, power: 10, colors: ['#c98bff', '#ffe58a', '#ff8ad1'] });
      });
    } else if (turn.kind === 'feed') {
      setMood('eat');
      fly(artUrl(turn.wordId), card, buddy.current, { size: 90, ms: 600, spin: 0 }).then(() => {
        if (!alive.current) return;
        sfx.munch();
        setTimeout(() => alive.current && setMood('happy'), 550);
      });
    } else setMood('happy');
  }

  function wrong() {
    setStreak(0);
    sfx.oops();
    setMood('oops');
    setTimeout(() => alive.current && setMood((m) => (m === 'oops' ? 'idle' : m)), 1400);
  }

  /** Words already seen in this round, for the wrong answers of a retry. */
  function metSoFar() {
    const ids = new Set(turns.slice(0, index + 1).flatMap((t) => ('wordIds' in t ? t.wordIds : 'said' in t ? [t.wordId, t.said!] : [t.wordId])));
    const met = WORDS.filter((w) => ids.has(w.id));
    return met.length >= 4 ? met : WORDS;
  }

  function firstTry(ok: boolean) {
    if (turn.kind === 'intro' || turn.kind === 'memory') return;
    if (ok) tally.current.correct++;
    // A retry later in the same round is practice only.
    // A yes/no is half luck, so a right one does not move the word up.
    if (!turn.retry && !(ok && turn.kind === 'yesNo')) onAnswer(turn.wordId, ok);
    if (!ok && !retried.current.has(turn.wordId)) {
      retried.current.add(turn.wordId);
      const again = makeChoice('hearPick', byId.get(turn.wordId)!, metSoFar(), [], Math.random) as Extract<Turn, { options: string[] }>;
      const copy = [...turns];
      copy.splice(index + 3, 0, { ...again, retry: true });
      setTurns(copy);
    }
  }

  /** For the turns that have no right or wrong: a star, a happy creature, and on to the next. */
  function finish(from: Element | null) {
    setMood('happy');
    sfx.good(1);
    setExtra(0);
    coinFrom(from);
    setTimeout(next, 950);
  }

  const prompt = turn.kind === 'intro' ? 'הקשיבי וחזרי בקול!' : turn.kind === 'memory' ? 'מצאי זוגות: תמונה וקול' : PROMPTS[turn.kind];
  return (
    <main class={`screen round ${boss ? 'bossRound' : ''}`}>
      <Scene species={species} />
      <header>
        <button class="icon" aria-label="יציאה" onClick={onExit}><b class="cross" /></button>
        <div class="meter"><i style={{ '--full': Math.max(0.04, shown.current) }} /></div>
        <div class="pill stars" ref={counter}><Pic name="ui/coin" /> <b key={stars} class="bump" dir="ltr">{stars}</b></div>
      </header>
      <div class="buddyRow">
        <div class={`buddy ${turn.kind === 'feed' ? 'hungry' : ''}`} ref={buddy}>
          <Creature species={species} stage={stage} size={118} mood={mood} wearing={wearing} />
        </div>
        {boss && (
          <div class={`foe ${hit ? 'hit' : ''}`} ref={monster} style={{ '--shrink': 1 - shown.current * 0.45 }}>
            <Monster size={128} />
          </div>
        )}
        <p key={index} class="prompt">{prompt}</p>
      </div>
      {turn.kind === 'intro' ? (
        <Intro key={index} wordId={turn.wordId} onDone={(el) => { onIntro(turn.wordId); finish(el); }} />
      ) : turn.kind === 'memory' ? (
        <Memory key={index} wordIds={turn.wordIds} onTap={tap} onPair={() => setMood('happy')} onDone={finish} />
      ) : (
        <Choice key={index} turn={turn} onTap={tap} onFirstTry={firstTry} onRight={right} onWrong={wrong} onSolved={next} />
      )}
      {praise && <div key={`${index}`} class="praise" aria-hidden="true">{praise}{extra > 0 ? <small>זכרת! עוד {extra} מטבעות</small> : streak > 1 && <small>{streak} ברצף!</small>}</div>}
    </main>
  );
}
