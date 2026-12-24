import { useEffect, useRef, useState } from 'preact/hooks';
import { makeChoice, type Turn } from '../engine/round';
import { Creature, Monster } from '../world/Creature';
import type { Species } from '../engine/world';
import { say } from '../ui/speech';
import { byId, WORDS } from '../words';
import { Choice, cue, PROMPTS } from './Choice';
import { Intro } from './Intro';
import { Memory } from './Memory';

/** Time between taps counts as playing only up to this long. */
const IDLE_CAP = 20_000;

export interface Tally {
  activeSec: number;
  turns: number;
  correct: number;
  done: boolean;
}

interface Props {
  turns: Turn[];
  boss: boolean;
  species: Species;
  stage: number;
  onAnswer(wordId: string, ok: boolean): void;
  onIntro(wordId: string): void;
  onProgress(tally: Tally): void;
  onExit(): void;
}

export function Round({ turns: initial, boss, species, stage, onAnswer, onIntro, onProgress, onExit }: Props) {
  const [turns, setTurns] = useState(initial);
  const [index, setIndex] = useState(0);
  const tally = useRef({ ms: 0, last: Date.now(), turns: 0, correct: 0 });
  const explained = useRef(new Set<string>());
  const retried = useRef(new Set<string>());
  const turn = turns[index];
  // A delayed "next" must not fire after the child has left the round.
  const alive = useRef(true);
  useEffect(() => () => void (alive.current = false), []);

  function tap() {
    const now = Date.now();
    tally.current.ms += Math.min(now - tally.current.last, IDLE_CAP);
    tally.current.last = now;
  }

  useEffect(() => {
    if (turn.kind === 'intro') {
      const w = byId.get(turn.wordId)!;
      say({ en: w.en }, { he: w.he }, { en: w.en });
      return;
    }
    if (turn.kind === 'memory') {
      say({ he: 'מצאי את הזוגות' });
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
    onProgress({ activeSec: Math.round(t.ms / 1000), turns: t.turns, correct: t.correct, done });
    if (!done) setIndex(index + 1);
  }

  function firstTry(ok: boolean) {
    if (turn.kind === 'intro' || turn.kind === 'memory') return;
    if (ok) tally.current.correct++;
    // A retry later in the same round is practice only.
    if (!turn.retry) onAnswer(turn.wordId, ok);
    if (!ok && !retried.current.has(turn.wordId)) {
      retried.current.add(turn.wordId);
      const again = makeChoice('hearPick', byId.get(turn.wordId)!, WORDS, [], Math.random) as Extract<Turn, { options: string[] }>;
      const copy = [...turns];
      copy.splice(index + 3, 0, { ...again, retry: true });
      setTurns(copy);
    }
  }

  return (
    <main class="screen round">
      <header>
        <button class="icon" aria-label="יציאה" onClick={onExit}>✕</button>
        <div class="bar"><i style={{ width: `${(index / turns.length) * 100}%` }} /></div>
      </header>
      {boss && (
        <div class="bossArea" style={{ '--shrink': 1 - (index / turns.length) * 0.5 }}>
          <Monster size={90} />
          <Creature species={species} stage={stage} size={90} />
        </div>
      )}
      {!boss && turn.kind === 'feed' && <div class="feeder"><Creature species={species} stage={stage} size={130} /></div>}
      {turn.kind === 'intro' ? (
        <Intro key={index} wordId={turn.wordId} onDone={() => { onIntro(turn.wordId); next(); }} />
      ) : turn.kind === 'memory' ? (
        <Memory key={index} wordIds={turn.wordIds} onTap={tap} onDone={next} />
      ) : (
        <Choice key={index} turn={turn} onTap={tap} onFirstTry={firstTry} onSolved={next} />
      )}
    </main>
  );
}
