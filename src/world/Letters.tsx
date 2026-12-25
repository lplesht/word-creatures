import { useState } from 'preact/hooks';
import type { Species } from '../engine/world';
import { burst } from '../fx/fx';
import { sfx } from '../fx/sfx';
import { Pic } from '../ui/Pic';
import { say } from '../ui/speech';
import { openWords } from '../words';
import { Scene } from './Scene';

export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

/** The English letters, always open: a tap turns the card to show the small letter, says the letter and a word that starts with it. */
export function Letters({ species, onBack }: { species: Species; onBack(): void }) {
  const [open, setOpen] = useState<Set<string>>(new Set());
  const words = openWords();
  return (
    <main class="screen">
      <Scene species={species} />
      <header>
        <button class="icon" aria-label="חזרה" onClick={onBack}><b class="arrow" /></button>
        <h1 class="title small">האותיות</h1>
        <div class="pill"><b dir="ltr">{open.size}/{ALPHABET.length}</b></div>
      </header>
      <div class="book letters" dir="ltr">
        {ALPHABET.map((L, i) => {
          const example = words.find((w) => w.en.startsWith(L.toLowerCase()));
          return (
            <button
              key={L}
              class={`letter${open.has(L) ? ' open' : ''}`}
              style={{ '--i': i, '--hue': `${(i * 47) % 360}` }}
              aria-label={L}
              onClick={(e) => {
                sfx.star();
                burst(e.currentTarget, { count: 12, power: 7, shapes: ['star'] });
                setOpen((s) => new Set(s).add(L));
                say({ en: L }, ...(example ? [{ en: example.en }] : []));
              }}
            >
              <span class="big">{L}</span>
              <span class="small">{L.toLowerCase()}</span>
              {example && <Pic name={example.id} />}
            </button>
          );
        })}
      </div>
    </main>
  );
}
