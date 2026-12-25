import { useEffect, useState } from 'preact/hooks';
import { openTreasures, type Treasure } from '../engine/treasure';
import type { Species } from '../engine/world';
import { burst } from '../fx/fx';
import { sfx } from '../fx/sfx';
import { Pic } from '../ui/Pic';
import { say } from '../ui/speech';
import { Creature, type Mood } from './Creature';
import { Decor } from './Home';
import { Scene } from './Scene';

interface Props {
  owned: Treasure[];
  wearing: string[];
  species: Species;
  stage: number;
  onToggle(id: string): void;
  onBack(): void;
}

export function Treasures({ owned, wearing, species, stage, onToggle, onBack }: Props) {
  const [mood, setMood] = useState<Mood>('idle');
  const total = openTreasures().length;
  // All found: the next ones come with the new words on Tuesday.
  const note = owned.length >= total ? 'אוצרות חדשים יגיעו ביום שלישי הקרוב!' : 'בסוף כל משחק מחכה תיבת אוצר!';
  useEffect(() => say({ he: owned.length && owned.length < total ? 'האוצרות שלך!' : note }), []);
  return (
    <main class="screen">
      <Scene species={species} />
      <header>
        <button class="icon" aria-label="חזרה" onClick={onBack}><b class="arrow" /></button>
        <h1 class="title small">האוצרות שלי</h1>
        <div class="pill"><b dir="ltr">{owned.length}/{total}</b></div>
      </header>
      <div class="stage short">
        <Decor wearing={wearing} />
        <Creature species={species} stage={stage} size={180} mood={mood} wearing={wearing} />
      </div>
      <div class="book album">
        {owned.map((t, i) => (
          <button
            key={t.id}
            class={`sticker${wearing.includes(t.id) ? ' on' : ''}`}
            style={{ '--i': i, '--tilt': '0deg' }}
            aria-label={t.he}
            aria-pressed={wearing.includes(t.id)}
            onClick={(e) => {
              if (wearing.includes(t.id)) sfx.flip();
              else {
                sfx.good(1);
                say({ he: t.he });
                burst(e.currentTarget, { count: 18, power: 8 });
                setMood('happy');
                setTimeout(() => setMood('idle'), 1100);
              }
              onToggle(t.id);
            }}
          >
            <Pic name={`treasure/${t.id}`} />
          </button>
        ))}
        {Array.from({ length: Math.max(0, Math.min(total, Math.ceil((owned.length + 1) / 3) * 3) - owned.length) }, (_, i) => (
          <div key={`m${i}`} class="sticker missing" style={{ '--i': owned.length + i }}><Pic name="ui/gift" /></div>
        ))}
      </div>
      <p class="note">{note}</p>
    </main>
  );
}
