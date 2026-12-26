import { useEffect, useRef, useState } from 'preact/hooks';
import { coins, openFashion } from '../engine/fashion';
import { inSlot } from '../engine/treasure';
import { allLearned, BOSS_AFTER_ROUNDS, bossState, growth, SPECIES, stageOf, type Species } from '../engine/world';
import { burst, hearts } from '../fx/fx';
import { restoreSound, sfx } from '../fx/sfx';
import type { Profile, Progress } from '../store/types';
import { artUrl, Pic } from '../ui/Pic';
import { resetSpeech, say } from '../ui/speech';
import { WORDS, type Word } from '../words';
import { Creature, Monster, type Mood } from './Creature';
import { Scene } from './Scene';

export function EggChoice({ onPick }: { onPick(s: Species): void }) {
  const [chosen, setChosen] = useState<Species | null>(null);
  const grid = useRef<HTMLDivElement>(null);
  useEffect(() => say({ he: 'מי מחכה לך בביצה? בחרי ביצה!' }), []);
  return (
    <main class="screen eggChoice">
      <Scene key={chosen ?? 'moss'} species={chosen ?? 'moss'} />
      <h1 class="title">מי מחכה לך בביצה?</h1>
      <div class="eggs" ref={grid}>
        {SPECIES.map((s, i) => (
          <button
            key={s}
            class={`eggSpot ${chosen === s ? 'chosen' : ''}`}
            style={{ '--i': i }}
            data-egg={s}
            aria-label={`ביצה ${i + 1}`}
            onClick={(e) => { sfx.giggle(); hearts(e.currentTarget); setChosen(s); }}
          >
            <Creature species={s} stage={0} size={104} />
          </button>
        ))}
      </div>
      <button
        class="big go"
        disabled={!chosen}
        onClick={() => { sfx.win(); burst(grid.current, { count: 60, power: 15 }); say({ he: 'בואי נשחק ונראה מי בביצה!' }); setTimeout(() => onPick(chosen!), 500); }}
      >
        {chosen ? 'זאת הביצה שלי!' : 'לחצי על ביצה'}
      </button>
    </main>
  );
}

/** The treasures that stand around the creature. */
export function Decor({ wearing }: { wearing?: string[] }) {
  return (
    <>
      {(['sky', 'left', 'right'] as const).map((slot) => {
        const id = inSlot(wearing, slot);
        return id && <img key={slot} class={`decor ${slot}`} src={artUrl(`treasure/${id}`)} alt="" draggable={false} />;
      })}
    </>
  );
}

/** Said when all the words open so far are learned. */
/** The line above the growth meter: a little more cheering the fuller it is. */
export const GROW_CHEERS = ['כל מילה נכונה ממלאת את הקו!', 'עוד קצת והדמות גדלה!', 'כמעט! עוד ממש קצת והדמות גדלה!'];
export const cheerFor = (full: number) => GROW_CHEERS[full < 0.35 ? 0 : full < 0.8 ? 1 : 2];

export const NEW_WORDS = 'כל המילים של השבוע נלמדו! מילים חדשות יגיעו ביום שלישי הקרוב!';

interface Props {
  profile: Profile;
  progress: Progress;
  onPlay(): void;
  onBoss(): void;
  onAlbum(): void;
  onTreasures(): void;
  onLetters(): void;
  onShop(): void;
  onSwitch(): void;
  /** Demo only: opens the shop at once, with coins to spend. */
  onDemoCoins?(): void;
}

export function Home({ profile, progress, onPlay, onBoss, onAlbum, onTreasures, onLetters, onShop, onSwitch, onDemoCoins }: Props) {
  const stage = stageOf(progress);
  const money = coins(progress.sessions, progress.world);
  const canBuy = openFashion().some((f) => f.price <= money && !progress.world.bought?.includes(f.id));
  const boss = bossState(progress.sessions, progress.world.lastBossWeek);
  const species = progress.world.species!;
  const known = WORDS.filter((w) => progress.words[w.id]);
  const [mood, setMood] = useState<Mood>('idle');
  const [word, setWord] = useState<Word | null>(null);
  const calm = useRef(0);
  // When every word of the week is learned she can go on playing, and new words come on Tuesday.
  const full = growth(progress.words);
  const percent = Math.floor(full * 100);
  const growing = stage === 0 ? 'עוד משחק אחד והביצה נפתחת!' : allLearned(progress.words) ? NEW_WORDS : cheerFor(full);

  /** Every tap on the creature is a little English lesson. */
  function pet(e: { currentTarget: Element }) {
    hearts(e.currentTarget);
    sfx.giggle();
    setMood('happy');
    const others = known.filter((w) => w !== word);
    const next = others[Math.floor(Math.random() * others.length)] ?? null;
    if (next) {
      setWord(next);
      say({ en: next.en });
    }
    clearTimeout(calm.current);
    calm.current = window.setTimeout(() => { setMood('idle'); setWord(null); }, 2200);
  }

  return (
    <main class="screen home">
      <Scene species={species} />
      <header>
        <div class="pill name">{profile.firstName}</div>
        <button class="icon soundFix" aria-label="להחזיר את הצליל" onClick={() => { resetSpeech(); restoreSound(); }}><Pic name="ui/speaker" /></button>
        <div class="pill stars"><Pic name="ui/coin" /> <b dir="ltr">{money}</b></div>
      </header>

      <div class="stage">
        <Decor wearing={progress.world.wearing} />
        {word && <div key={word.id} class="says"><Pic name={word.id} /><span class="en" dir="ltr">{word.en}</span></div>}
        <button class="creatureTap" aria-label="ללטף" onClick={pet}>
          <Creature species={species} stage={stage} size={262} mood={mood} wearing={progress.world.wearing} />
        </button>
      </div>

      <button class="growthBox" onClick={() => { sfx.tap(); say({ he: growing }); }}>
        <span>{growing}</span>
        <div class="meterRow">
          <div class="meter"><i style={{ '--full': stage === 0 ? 0.08 : Math.max(0.05, full) }} /></div>
          {stage > 0 && <b class="percent" dir="ltr">{percent}%</b>}
        </div>
      </button>

      <button class="big go play" onClick={onPlay}>משחקים!</button>
      {boss.ready ? (
        <button class="big boss" onClick={onBoss}><Monster size={58} /> מפלצת הבלבולים כאן!</button>
      ) : (
        !boss.beaten && (
          <button class="bossSoon" onClick={() => { sfx.tap(); say({ he: boss.roundsLeft === 1 ? 'עוד משחק אחד והמפלצת מגיעה!' : boss.roundsLeft === 2 ? 'עוד שני משחקים והמפלצת מגיעה!' : 'עוד שלושה משחקים והמפלצת מגיעה!' }); }}>
            <Monster size={40} />
            {Array.from({ length: BOSS_AFTER_ROUNDS }, (_, i) => <i key={i} class={i < BOSS_AFTER_ROUNDS - boss.roundsLeft ? 'on' : ''} />)}
            <span>עד המפלצת</span>
          </button>
        )
      )}
      <nav>
        <button class={`chunk shopDoor${stage === 0 ? ' closed' : canBuy ? ' ready' : ''}`} onClick={() => (stage === 0 ? say({ he: 'עוד משחק אחד והחנות נפתחת!' }) : onShop())}><Pic name="ui/shop" />חנות{stage > 0 && canBuy && <i class="dot" />}</button>
        <button class="chunk" onClick={onAlbum}><Pic name="ui/album" />מדבקות</button>
        <button class="chunk" onClick={onTreasures}><Pic name="ui/gift" />אוצרות</button>
        <button class="chunk letterDoor" onClick={onLetters}><Pic name="ui/abc" />אותיות</button>
      </nav>
      {onDemoCoins && <button class="demoCoins" onClick={onDemoCoins}>הדגמה: 300 מטבעות וישר לחנות</button>}
      <button class="link" onClick={onSwitch}>החלפת שחקנית</button>
    </main>
  );
}
