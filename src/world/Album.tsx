import type { WordStat } from '../engine/srs';
import type { Species } from '../engine/world';
import { burst } from '../fx/fx';
import { sfx } from '../fx/sfx';
import { Pic } from '../ui/Pic';
import { say } from '../ui/speech';
import { openWords, spoken } from '../words';
import { Scene } from './Scene';

/** A sticker is earned once a word reaches box 2, and sparkles once it is mastered. */
export const hasSticker = (s?: WordStat) => !!s && s.peak >= 2;

export function Album({ stats, species, onBack }: { stats: Record<string, WordStat>; species: Species; onBack(): void }) {
  // Stickers of words that are not open yet stay hidden until their Tuesday.
  const words = openWords();
  const count = words.filter((w) => hasSticker(stats[w.id])).length;
  return (
    <main class="screen">
      <Scene species={species} />
      <header>
        <button class="icon" aria-label="חזרה" onClick={onBack}><b class="arrow" /></button>
        <h1 class="title small">המדבקות שלי</h1>
        <div class="pill"><b dir="ltr">{count}/{words.length}</b></div>
      </header>
      <div class="book album">
        {words.map((w, i) =>
          hasSticker(stats[w.id]) ? (
            <button
              key={w.id}
              class={`sticker${stats[w.id].peak >= 4 ? ' shiny' : ''}`}
              style={{ '--i': i, '--tilt': `${((i * 7) % 9) - 4}deg` }}
              onClick={(e) => { sfx.star(); burst(e.currentTarget, { count: 16, power: 8, shapes: ['star'] }); say({ en: w.en }, { he: spoken(w) }); }}
            >
              <Pic name={w.id} />
              <span class="en small" dir="ltr">{w.en}</span>
            </button>
          ) : (
            <div key={w.id} class="sticker missing" style={{ '--i': i }}><Pic name={w.id} /></div>
          ),
        )}
      </div>
    </main>
  );
}
