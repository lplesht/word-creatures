import { useRef, useState } from 'preact/hooks';
import type { Species } from '../engine/world';
import { burst, party } from '../fx/fx';
import { sfx } from '../fx/sfx';
import { Pic } from '../ui/Pic';
import { say, sayAfter } from '../ui/speech';
import { Scene } from './Scene';

export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
export const FIND = 'מצאי את האות!';
export const PRAISE = ['איזה יופי!', 'יש! מצאת!', 'מעולה!', 'וואו, אלופה!', 'בדיוק!', 'נכון מאוד!', 'איזה כיף!'];
export const DONE = 'כל הכבוד! הָיִית נהדרת!';
export const GAME_LETTERS = 5;

/** Five different letters for one game, the ones she hasn't opened yet first. */
export function pickLetters(opened: Set<string>, rng = Math.random) {
  const shuffled = [...ALPHABET].sort(() => rng() - 0.5);
  return [...shuffled.filter((L) => !opened.has(L)), ...shuffled.filter((L) => opened.has(L))].slice(0, GAME_LETTERS);
}

/**
 * The English letters, always open. A tap turns the card to show the small letter and says it.
 * The game says a letter and she finds it: a right card jumps and sparkles, a wrong one only makes a sound.
 */
export function Letters({ species, onBack }: { species: Species; onBack(): void }) {
  const [opened, setOpened] = useState<Set<string>>(new Set());
  const [game, setGame] = useState<{ letters: string[]; at: number } | null>(null);
  const [found, setFound] = useState<string | null>(null);
  const [cheer, setCheer] = useState('');
  const busy = useRef(false);
  const lastPraise = useRef('');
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
    if (L !== target) return sfx.oops();
    busy.current = true;
    sfx.good(game.at + 1);
    burst(el, { count: 24, power: 10, shapes: ['star', 'dot'] });
    setFound(L);
    setOpened((s) => new Set(s).add(L));
    // A different cheer each time, never the same one twice in a row.
    const cheer = PRAISE.filter((p) => p !== lastPraise.current)[Math.floor(Math.random() * (PRAISE.length - 1))];
    lastPraise.current = cheer;
    setCheer(cheer);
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
        setGame(null);
      } else {
        setGame({ ...game, at });
        ask(game.letters[at]);
      }
    }, 1600);
  }

  return (
    <main class="screen">
      <Scene species={species} />
      <header>
        <button class="icon" aria-label="חזרה" onClick={onBack}><b class="arrow" /></button>
        <h1 class="title small">האותיות</h1>
        <div class="pill"><b dir="ltr">{game ? `${game.at + 1}/${game.letters.length}` : `${opened.size}/${ALPHABET.length}`}</b></div>
      </header>
      {game ? (
        <div class="abcAsk">
          <button class="speaker" aria-label="להשמיע שוב" onClick={() => { sfx.tap(); ask(target!, true); }}><Pic name="ui/speaker" /></button>
          <span>{FIND}</span>
        </div>
      ) : (
        <button class="big go abcPlay" onClick={start}>משחק: מצאי את האות!</button>
      )}
      {cheer && <div key={found ?? ''} class="praise" aria-hidden="true">{cheer}</div>}
      <div class="book abcBook" dir="ltr">
        {ALPHABET.map((L, i) => (
          <button
            key={L}
            class={`abcCard${!game && opened.has(L) ? ' open' : ''}${found === L ? ' found' : ''}`}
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
