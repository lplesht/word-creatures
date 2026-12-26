import { useRef, useState } from 'preact/hooks';
import type { Species } from '../engine/world';
import { burst, hearts, party } from '../fx/fx';
import { sfx } from '../fx/sfx';
import { Pic } from '../ui/Pic';
import { say, sayAfter } from '../ui/speech';
import { Creature } from './Creature';
import { Scene } from './Scene';

export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
export const FIND = 'מצאי את האות!';
export const PRAISE = ['איזה יופי!', 'יש! מצאת!', 'מעולה!', 'וואו, אלופה!', 'בדיוק!', 'נכון מאוד!', 'איזה כיף!'];
export const DONE = 'כל הכבוד! הָיִית נהדרת!';
export const GAME_LETTERS = 5;
/** How the creature cheers for a found letter: a different move each time. */
export const MOVES = ['spin', 'flip', 'bounce', 'wiggle', 'grow', 'dance'] as const;

/** Five different letters for one game, the ones she hasn't opened yet first. */
export function pickLetters(opened: Set<string>, rng = Math.random) {
  const shuffled = [...ALPHABET].sort(() => rng() - 0.5);
  return [...shuffled.filter((L) => !opened.has(L)), ...shuffled.filter((L) => opened.has(L))].slice(0, GAME_LETTERS);
}

/**
 * The English letters, always open. A tap turns the card to show the small letter and says it.
 * The game says a letter and she finds it: a right card jumps and sparkles, a wrong one only makes a sound.
 */
export function Letters({ species, stage, wearing, onBack }: { species: Species; stage: number; wearing: string[]; onBack(): void }) {
  const [opened, setOpened] = useState<Set<string>>(new Set());
  const [game, setGame] = useState<{ letters: string[]; at: number } | null>(null);
  const [found, setFound] = useState<string | null>(null);
  const [cheer, setCheer] = useState('');
  const busy = useRef(false);
  const lastPraise = useRef('');
  const [move, setMove] = useState<{ name: string; n: number }>({ name: '', n: 0 });
  const buddy = useRef<HTMLDivElement>(null);
  const [happy, setHappy] = useState(false);
  const happyTimer = useRef(0);
  const [miss, setMiss] = useState<{ L: string; n: number } | null>(null);
  const missTimer = useRef(0);
  /** A wrong letter: only a sound, a shake of that card and a puzzled face, no words. */
  function oops(L: string) {
    sfx.oops();
    setMiss((m) => ({ L, n: (m?.n ?? 0) + 1 }));
    clearTimeout(missTimer.current);
    missTimer.current = window.setTimeout(() => setMiss(null), 900);
  }
  /** The creature jumps with a new move each time, never the same one twice in a row. */
  function celebrate() {
    setMove((m) => {
      const name = MOVES.filter((x) => x !== m.name)[Math.floor(Math.random() * (MOVES.length - 1))];
      return { name, n: m.n + 1 };
    });
    setMiss(null);
    setHappy(true);
    clearTimeout(happyTimer.current);
    happyTimer.current = window.setTimeout(() => setHappy(false), 1800);
    if (Math.random() < 0.5) hearts(buddy.current);
    else burst(buddy.current, { count: 18, power: 9, shapes: ['star'] });
  }
  const target = game ? game.letters[game.at] : null;

  const ask = (L: string, first = false) => (first ? say({ he: FIND }, { en: L }) : sayAfter(500, { en: L }));

  function start() {
    sfx.tap();
    const letters = pickLetters(opened);
    setGame({ letters, at: 0 });
    ask(letters[0], true);
  }

  function tap(L: string, el: HTMLElement) {
    if (!game) {
      sfx.flip();
      burst(el, { count: 12, power: 7, shapes: ['star'] });
      setOpened((s) => new Set(s).add(L));
      say({ en: L });
      return;
    }
    if (busy.current) return;
    if (L !== target) return oops(L);
    busy.current = true;
    sfx.good(game.at + 1);
    burst(el, { count: 24, power: 10, shapes: ['star', 'dot'] });
    setFound(L);
    setOpened((s) => new Set(s).add(L));
    // A different cheer each time, never the same one twice in a row.
    const cheer = PRAISE.filter((p) => p !== lastPraise.current)[Math.floor(Math.random() * (PRAISE.length - 1))];
    lastPraise.current = cheer;
    setCheer(cheer);
    celebrate();
    say({ en: L }, { he: cheer });
    setTimeout(() => {
      busy.current = false;
      setFound(null);
      setCheer('');
      const at = game.at + 1;
      if (at === game.letters.length) {
        sfx.win();
        party();
        say({ he: DONE });
        celebrate();
        setGame(null);
      } else {
        setGame({ ...game, at });
        ask(game.letters[at]);
      }
    }, 1600);
  }

  return (
    <main class="screen abcScreen">
      <Scene species={species} />
      <header>
        <button class="icon" aria-label="חזרה" onClick={onBack}><b class="arrow" /></button>
        <h1 class="title small">האותיות</h1>
        <div class="pill"><b dir="ltr">{game ? `${game.at + 1}/${game.letters.length}` : `${opened.size}/${ALPHABET.length}`}</b></div>
      </header>
      <div class="buddyRow abcBuddy">
        <div ref={buddy} key={move.n} class={`buddy abcMove ${move.name}`} onClick={() => { sfx.giggle(); celebrate(); }}>
          <Creature species={species} stage={stage} size={96} mood={miss ? 'oops' : happy ? 'happy' : 'idle'} wearing={wearing} />
        </div>
        {game ? (
          <div class="abcAsk">
            <span>{FIND}</span>
            <button class="speaker" aria-label="להשמיע שוב" onClick={() => { sfx.tap(); ask(target!, true); }}><Pic name="ui/speaker" /></button>
          </div>
        ) : (
          <button class="big go abcPlay" onClick={start}>משחק: מצאי את האות!</button>
        )}
      </div>
      {cheer && <div key={found ?? ''} class="praise" aria-hidden="true">{cheer}</div>}
      <div class="book abcBook" dir="ltr">
        {ALPHABET.map((L, i) => (
          <button
            key={L}
            class={`abcCard${!game && opened.has(L) ? ' open' : ''}${found === L ? ' found' : ''}${miss?.L === L ? ' miss' : ''}`}
            style={{ '--i': i, '--hue': `${(i * 47) % 360}` }}
            aria-label={L}
            onClick={(e) => tap(L, e.currentTarget)}
          >
            <span class="cap">{L}</span>
            <span class="low">{L.toLowerCase()}</span>
          </button>
        ))}
      </div>
    </main>
  );
}
