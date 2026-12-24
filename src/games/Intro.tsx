import { useRef, useState } from 'preact/hooks';
import { burst } from '../fx/fx';
import { Pic } from '../ui/Pic';
import { say } from '../ui/speech';
import { byId, spoken } from '../words';

export function Intro({ wordId, again, onDone }: { wordId: string; again?: boolean; onDone(from: Element | null): void }) {
  const word = byId.get(wordId)!;
  const card = useRef<HTMLButtonElement>(null);
  const [bounce, setBounce] = useState(0);
  const [done, setDone] = useState(false);
  return (
    <div class="turn">
      <button ref={card} class={`introCard ${done ? 'leave' : ''}`} onClick={() => { setBounce(bounce + 1); say({ en: word.en }, { he: spoken(word) }); }}>
        <div class="rays" />
        <span class="ribbon">{again ? 'בואי ניזכר!' : 'מילה חדשה'}</span>
        <span key={bounce} class="jelly"><Pic name={word.id} class="huge" /></span>
        <span class="en" dir="ltr">{[...word.en].map((ch, i) => <i key={`${bounce}${i}`} style={{ '--i': i }}>{ch === ' ' ? '\u00a0' : ch}</i>)}</span>
        <span class="hebrew">{word.he}</span>
        <Pic name="ui/speaker" class="corner" />
      </button>
      <button class="big go" disabled={done} onClick={() => { setDone(true); burst(card.current, { count: 30 }); onDone(card.current); }}>אמרתי!</button>
    </div>
  );
}
