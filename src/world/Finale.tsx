import { useEffect, useRef, useState } from 'preact/hooks';
import type { Treasure } from '../engine/treasure';
import type { Species } from '../engine/world';
import { burst, party } from '../fx/fx';
import { partyMusic, sfx } from '../fx/sfx';
import { Pic } from '../ui/Pic';
import { say } from '../ui/speech';
import { byId } from '../words';
import { Creature, Monster } from './Creature';
import { NEW_WORDS } from './Home';
import { Scene } from './Scene';

/** `learned`: every word open so far is learned, so new words come on Tuesday. */
export interface Prize { boss: boolean; from: number; to: number; stickers: string[]; stars: number; bonus: number; treasure?: Treasure; growth: [from: number, to: number]; learned: boolean }
interface Props extends Prize { species: Species; wearing?: string[]; onHome(): void; onAgain(): void; onGrown(stage: number): void }

/** Runs a script of delayed steps, and drops what is left when the screen closes. */
function useTimeline(steps: [ms: number, run: () => void][], deps: unknown[]) {
  useEffect(() => {
    const timers = steps.map(([ms, run]) => setTimeout(run, ms));
    return () => timers.forEach(clearTimeout);
  }, deps);
}

interface GrowingProps { species: Species; from: number; to: number; wearing?: string[]; onNext(): void }

/** How long the old and the new shape take turns before the new one stays. */
const REVEAL = 5200;

/** Outside a round it waits for a tap (`surprise`): an iPhone plays no sound before one. */
function Growing({ surprise = false, ...props }: GrowingProps & { surprise?: boolean }) {
  const [waiting, setWaiting] = useState(surprise);
  if (!waiting) return <Party {...props} />;
  const go = () => setWaiting(false);
  return (
    <>
      <h1 class="title">יש לי הפתעה!</h1>
      <button class="growing surprise" aria-label="לגלות את ההפתעה" onClick={go}>
        <Creature species={props.species} stage={props.from} size={240} mood="happy" wearing={props.wearing} />
      </button>
      <button class="big go next" onClick={go}>מה ההפתעה?</button>
    </>
  );
}

function Party({ species, from, to, wearing, onNext }: GrowingProps) {
  const [phase, setPhase] = useState<'before' | 'shake' | 'morph' | 'after'>('before');
  const spot = useRef<HTMLDivElement>(null);
  const stopMusic = useRef(() => {});
  const hatching = from === 0;
  const boom = (count: number) => burst(spot.current, { count, power: 17 });
  useTimeline(
    [
      [300, () => say({ he: hatching ? 'משהו זז בביצה!' : 'משהו קורה!' })],
      [1100, () => { setPhase('shake'); sfx.crack(); }],
      [1700, () => { sfx.crack(); burst(spot.current, { count: 14, power: 7 }); }],
      [2700, () => { setPhase('morph'); sfx.rise(); burst(spot.current, { count: 20, power: 9, shapes: ['star'] }); }],
      [3950, () => { sfx.rise(); burst(spot.current, { count: 30, power: 12, shapes: ['star'] }); }],
      [REVEAL, () => { setPhase('after'); sfx.win(); boom(90); party(); }],
      [REVEAL + 300, () => say({ he: hatching ? 'מזל טוב! מישהו יצא מהביצה!' : 'וואו! תראי איך גדלנו!' })],
      [REVEAL + 900, () => { stopMusic.current = partyMusic(); }],
      // The party goes on for as long as the music, or until she taps.
      ...[3, 7, 11, 15, 19, 23, 27].map((s, i): [number, () => void] => [REVEAL + s * 1000, () => (i % 2 ? party() : boom(50))]),
    ],
    [],
  );
  useEffect(() => () => stopMusic.current(), []);
  const grown = phase === 'after';
  return (
    <>
      {grown && (
        <div class="partyDeck" aria-hidden="true">
          <div class="bunting">{Array.from({ length: 9 }, (_, i) => <i key={i} style={{ '--i': i }} />)}</div>
          {Array.from({ length: 7 }, (_, i) => <span key={i} class="balloon" style={{ '--i': i }} />)}
        </div>
      )}
      <h1 class="title" key={phase}>{grown ? (hatching ? 'נעים להכיר!' : 'גדלנו!') : hatching ? 'הביצה זזה...' : 'משהו קורה...'}</h1>
      <div ref={spot} class={`growing ${phase}`}>
        <div class="rays" />
        {grown ? (
          <div class="dancer"><Creature key="new" species={species} stage={to} size={290} mood="happy" wearing={wearing} /></div>
        ) : (
          <>
            <Creature key="old" species={species} stage={from} size={240} wearing={wearing} cracked={hatching && phase !== 'before'} />
            {phase === 'morph' && <div class="shape"><Creature key="shape" species={species} stage={to} size={270} wearing={wearing} /></div>}
          </>
        )}
        {grown && <div class="flash" />}
      </div>
      {/* From what she was to what she is now. */}
      <div class={`journey ${grown ? '' : 'hidden'}`} aria-hidden="true">
        {grown && Array.from({ length: to - from + 1 }, (_, i) => from + i).map((stage, i) => (
          <span key={stage} class={stage === to ? 'now' : ''} style={{ '--i': i }}><Creature species={species} stage={stage} size={stage === to ? 84 : 60} mood="happy" /></span>
        ))}
      </div>
      <button class={`big go next ${grown ? '' : 'hidden'}`} disabled={!grown} onClick={onNext}>יש!</button>
    </>
  );
}

function Chest({ treasure, onNext }: { treasure: Treasure; onNext(): void }) {
  const [state, setState] = useState<'closed' | 'shaking' | 'open'>('closed');
  const box = useRef<HTMLButtonElement>(null);
  const timer = useRef(0);
  useTimeline([[350, () => say({ he: 'תיבת אוצר! לחצי ונראה מה בפנים!' })]], []);
  useEffect(() => () => clearTimeout(timer.current), []);
  function open() {
    if (state !== 'closed') return;
    setState('shaking');
    sfx.rise();
    timer.current = window.setTimeout(() => {
      setState('open');
      sfx.win();
      burst(box.current, { count: 80, power: 17 });
      say({ he: 'קיבלת אוצר חדש!' }, { he: treasure.he });
    }, 950);
  }
  return (
    <>
      <h1 class="title" key={state}>{state === 'open' ? `${treasure.he}!` : 'תיבת אוצר!'}</h1>
      <button ref={box} class={`chest ${state}`} aria-label="לפתוח את התיבה" onClick={open}>
        <div class="rays" />
        {state === 'open' && <Pic name={`treasure/${treasure.id}`} class="prize" />}
        <svg viewBox="0 0 240 200" width="250" aria-hidden="true">
          <defs>
            <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d98a45" /><stop offset="1" stop-color="#8c4a20" /></linearGradient>
            <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe98a" /><stop offset="1" stop-color="#f2a11f" /></linearGradient>
          </defs>
          <path d="M34 92h172v14H34z" fill="#3a1b14" />
          <g class="lid">
            <path d="M24 98V72c0-34 26-52 58-52h76c32 0 58 18 58 52v26z" fill="url(#wood)" />
            <path d="M44 44q20-16 46-16h60" stroke="#fff" stroke-width="7" opacity=".3" fill="none" stroke-linecap="round" />
            <path d="M52 98V32l22-10v76zM188 98V32l-22-10v76zM20 86h200v14H20z" fill="url(#gold)" />
          </g>
          <path d="M26 104h188v66q0 20-20 20H46q-20 0-20-20z" fill="url(#wood)" />
          <path d="M30 128h180M30 154h180" stroke="#6f3817" stroke-width="3" opacity=".5" />
          <path d="M52 104h22v86H52zM166 104h22v86h-22zM22 102h196v13H22z" fill="url(#gold)" />
          <g class="lock"><rect x="100" y="92" width="40" height="44" rx="10" fill="url(#gold)" stroke="#c97b12" stroke-width="3" /><circle cx="120" cy="109" r="6" fill="#6f3817" /><path d="M117 110h6l3 15h-12z" fill="#6f3817" /></g>
        </svg>
      </button>
      <button class={`big go next ${state === 'open' ? '' : 'hidden'}`} disabled={state !== 'open'} onClick={onNext}>זה שלי!</button>
    </>
  );
}

function Summary({ boss, stars: turns, bonus, stickers, species, to, wearing, growth, learned, onHome, onAgain }: Props) {
  const stars = turns + bonus;
  // The count takes about as long however many there are.
  const pace = Math.min(90, 1500 / stars);
  const [count, setCount] = useState(0);
  const [full, setFull] = useState(growth[0]);
  const steps: [number, () => void][] = [[200, () => { party(); sfx.win(); }], [500, () => say({ he: boss ? 'ניצחנו! המפלצת רוצה להיות חברה שלנו' : 'כל הכבוד! היית נהדרת!' })]];
  steps.push([1000, () => setFull(growth[1])]);
  if (learned) steps.push([2600, () => say({ he: NEW_WORDS })]);
  for (let i = 1; i <= stars; i++) steps.push([400 + i * pace, () => { setCount(i); sfx.tap(); }]);
  stickers.forEach((_, i) => steps.push([700 + stars * pace + i * 260, () => sfx.star()]));
  useTimeline(steps, []);
  return (
    <>
      <h1 class="title">{boss ? 'המפלצת הפכה לחברה!' : 'כל הכבוד!'}</h1>
      <div class="podium">
        <div class="rays" />
        {boss && <Monster size={150} friend />}
        <Creature species={species} stage={to} size={boss ? 170 : 220} mood="happy" wearing={wearing} />
      </div>
      <div class="pill big stars"><Pic name="ui/coin" /> <b dir="ltr">{count}</b></div>
      {bonus > 0 && <p class="note">{bonus} מהם על מילים שזכרת!</p>}
      {learned ? (
        <div class="growthBox done"><span>{NEW_WORDS}</span></div>
      ) : growth[1] < 1 && (
        <div class="growthBox">
          <span>לומדים וגדלים!</span>
          <div class="meterRow">
            <div class="meter"><i style={{ '--full': Math.max(0.05, full) }} /></div>
            <b class="percent" dir="ltr">{Math.floor(full * 100)}%</b>
          </div>
        </div>
      )}
      {stickers.length > 0 && (
        <div class="book newStickers">
          <p>מדבקות חדשות!</p>
          <div>{stickers.map((id, i) => <span key={id} style={{ animationDelay: `${0.7 + (stars * pace) / 1000 + i * 0.26}s` }}><Pic name={id} /><b class="en small" dir="ltr">{byId.get(id)!.en}</b></span>)}</div>
        </div>
      )}
      <button class="big go" onClick={onHome}>חזרה הביתה</button>
      <button class="big again" onClick={onAgain}>עוד משחק!</button>
    </>
  );
}

/** She grew since the last round, as when a new day lowers the bar: the party on its own, before the home screen. */
export const GrowthParty = (props: GrowingProps) => (
  <main class="screen end">
    <Scene species={props.species} />
    <Growing {...props} surprise />
  </main>
);

export function Finale(props: Props) {
  const steps = [props.to > props.from && 'grow', props.treasure && 'chest', 'summary'].filter(Boolean);
  const [step, setStep] = useState(0);
  const next = () => { sfx.tap(); setStep(step + 1); };
  // The new treasure is a surprise until its chest is opened.
  const before = props.wearing?.filter((id) => id !== props.treasure?.id);
  return (
    <main class="screen end">
      <Scene species={props.species} />
      {steps[step] === 'grow' ? (
        <Growing species={props.species} from={props.from} to={props.to} wearing={before} onNext={() => { props.onGrown(props.to); next(); }} />
      ) : steps[step] === 'chest' ? (
        <Chest treasure={props.treasure!} onNext={next} />
      ) : (
        <Summary {...props} />
      )}
    </main>
  );
}
