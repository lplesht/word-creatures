import type { WordStat } from '../engine/srs';
import { say, unlockSpeech } from '../ui/speech';
import { WORDS } from '../words';

/** A sticker is earned once a word reaches box 2, and sparkles once it is mastered. */
export const hasSticker = (s?: WordStat) => !!s && s.peak >= 2;

export function Album({ stats, onBack }: { stats: Record<string, WordStat>; onBack(): void }) {
  return (
    <main class="screen">
      <header>
        <button class="icon" aria-label="חזרה" onClick={onBack}>➜</button>
        <h2>אלבום המדבקות</h2>
      </header>
      <div class="album">
        {WORDS.map((w) =>
          hasSticker(stats[w.id]) ? (
            <button key={w.id} class={`sticker${stats[w.id].peak >= 4 ? ' shiny' : ''}`} onClick={() => { unlockSpeech(); say({ en: w.en }, { he: w.he }); }}>
              <span class="emoji">{w.emoji}</span>
              <span class="en small" dir="ltr">{w.en}</span>
            </button>
          ) : (
            <div key={w.id} class="sticker missing">❔</div>
          ),
        )}
      </div>
    </main>
  );
}
