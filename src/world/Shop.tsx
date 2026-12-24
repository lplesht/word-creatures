import { useEffect, useRef, useState } from 'preact/hooks';
import { DRESSING, FASHION, fashionById, SHELVES, type Shelf } from '../engine/fashion';
import { toggleTreasure } from '../engine/treasure';
import type { Species } from '../engine/world';
import { burst, hearts, party } from '../fx/fx';
import { sfx } from '../fx/sfx';
import { Pic } from '../ui/Pic';
import { say, sayAfter } from '../ui/speech';
import { Creature, type Mood } from './Creature';
import { FashionIcon } from './Fashion';
import { Scene } from './Scene';

interface Props {
  coins: number;
  bought: string[];
  wearing: string[];
  species: Species;
  stage: number;
  onBuy(id: string): void;
  onToggle(id: string): void;
  onBack(): void;
}

/** How long putting something on takes. The same as --dress in style.css. */
const DRESS_MS = 2600;
/** When something touches the creature, so that it can be heard. */
const TOUCHES = [550, 900, 1450, 1800];

/** Everything can be tried on for free. Buying keeps it for good. */
export function Shop({ coins, bought, wearing, species, stage, onBuy, onToggle, onBack }: Props) {
  const [shelf, setShelf] = useState<Shelf>('clothes');
  const [trying, setTrying] = useState<string | null>(null);
  const [mood, setMood] = useState<Mood>('idle');
  const [dressing, setDressing] = useState<string>();
  const calm = useRef(0);
  const timers = useRef<number[]>([]);
  const mirror = useRef<HTMLDivElement>(null);
  useEffect(() => {
    say({ he: 'ברוכים הבאים לחנות! לחצי על משהו כדי למדוד' });
    return () => {
      clearTimeout(calm.current);
      stopDressing();
    };
  }, []);

  function stopDressing() {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setDressing(undefined);
  }

  /** The creature puts the thing on in its own way, and only then everyone cheers. */
  function dress(id: string, bigParty: boolean) {
    const { slot } = fashionById.get(id)!;
    stopDressing();
    clearTimeout(calm.current);
    // Eyes closed for the eye shadow.
    setMood(slot === 'eyes' ? 'happy' : 'idle');
    setDressing(id);
    say({ he: DRESSING[slot] });
    const later = (ms: number, run: () => void) => timers.current.push(window.setTimeout(run, ms));
    if (slot === 'outfit' || slot === 'back') later(500, sfx.rise);
    else TOUCHES.forEach((ms) => later(ms, sfx.flip));
    later(DRESS_MS, () => {
      setDressing(undefined);
      cheer(2600);
      if (slot === 'lips' || slot === 'cheeks') hearts(mirror.current);
      burst(mirror.current, { count: bigParty ? 60 : 24, power: 15 });
      if (!bigParty) return sfx.good(2);
      sfx.win();
      party();
      sayAfter(500, { he: 'איזה יופי!' });
    });
  }

  const item = trying ? fashionById.get(trying)! : null;
  const owned = !!item && bought.includes(item.id);
  const on = !!item && wearing.includes(item.id);
  const missing = item && !owned ? item.price - coins : 0;
  const shown = item && !on ? toggleTreasure(wearing, item.id) : wearing;

  function cheer(ms = 1300) {
    setMood('happy');
    clearTimeout(calm.current);
    calm.current = window.setTimeout(() => setMood('idle'), ms);
  }

  function pick(id: string) {
    const f = fashionById.get(id)!;
    stopDressing();
    setTrying(id);
    sfx.flip();
    sayAfter(120, { he: f.he });
    if (!wearing.includes(id)) {
      cheer(900);
      hearts(mirror.current);
    }
  }

  function act(e: { currentTarget: Element }) {
    if (!item) return;
    if (owned) {
      onToggle(item.id);
      if (on) return setTrying(null);
      return dress(item.id, false);
    }
    if (missing > 0) {
      sfx.flip();
      return say({ he: `עוד ${missing} מטבעות וזה שלך! בואי נשחק` });
    }
    onBuy(item.id);
    sfx.star();
    burst(e.currentTarget, { count: 40, power: 13, shapes: ['star'], colors: ['#ffe14d', '#ffb627', '#ff8ad1'] });
    dress(item.id, true);
  }

  return (
    <main class="screen shop">
      <Scene species={species} />
      <header>
        <button class="icon" aria-label="חזרה" onClick={onBack}><b class="arrow" /></button>
        <h1 class="title small">החנות</h1>
        <div class="pill"><Pic name="ui/coin" /> <b key={coins} class="bump" dir="ltr">{coins}</b></div>
      </header>
      <div class="mirror" ref={mirror}>
        <div class="rays" />
        <Creature species={species} stage={stage} size={206} mood={mood} wearing={shown} dressing={dressing} />
      </div>
      <div class="tabs" role="tablist">
        {SHELVES.map(([id, he]) => (
          <button key={id} role="tab" aria-selected={shelf === id} class={shelf === id ? 'on' : ''} onClick={() => { sfx.tap(); setShelf(id); say({ he }); }}>{he}</button>
        ))}
      </div>
      <div class="book shelf" key={shelf}>
        {FASHION.filter((f) => f.shelf === shelf).map((f, i) => {
          const mine = bought.includes(f.id);
          return (
            <button
              key={f.id}
              data-item={f.id}
              aria-label={f.he}
              class={`sticker${trying === f.id ? ' trying' : ''}${wearing.includes(f.id) ? ' on' : ''}`}
              style={{ '--i': i }}
              onClick={() => pick(f.id)}
            >
              <FashionIcon item={f.id} />
              {mine ? <b class="mine">שלי</b> : <b class={`price${f.price <= coins ? ' can' : ''}`} dir="ltr"><Pic name="ui/coin" />{f.price}</b>}
            </button>
          );
        })}
      </div>
      <button class={`big buy ${missing > 0 ? 'later' : 'go'}`} disabled={!item || !!dressing} onClick={act}>
        {dressing && item ? DRESSING[item.slot] : !item ? 'לחצי על משהו כדי למדוד'
          : owned ? (on ? 'להוריד' : 'ללבוש')
            : missing > 0 ? <>עוד {missing} <Pic name="ui/coin" /> וזה שלי!</>
              : <>לקנות ב-{item.price} <Pic name="ui/coin" /></>}
      </button>
    </main>
  );
}
