import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { shuffle } from '../engine/random';
import { burst } from '../fx/fx';
import { sfx } from '../fx/sfx';
import { Pic } from '../ui/Pic';
import { say, sayAfter } from '../ui/speech';
import { byId, spoken } from '../words';

interface Props {
  wordIds: string[];
  onPair(): void;
  onDone(from: Element | null): void;
  onTap(): void;
}

export function Memory({ wordIds, onPair, onDone, onTap }: Props) {
  const cards = useMemo(
    () => shuffle(wordIds.flatMap((id) => [{ id, face: 'pic' }, { id, face: 'sound' }]), Math.random),
    [wordIds],
  );
  const [open, setOpen] = useState<number[]>([]);
  const [found, setFound] = useState<string[]>([]);
  const grid = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  function flip(i: number) {
    const card = cards[i];
    if (open.length === 2 || open.includes(i) || found.includes(card.id)) return;
    onTap();
    sfx.flip();
    // A picture is silent, so matching takes knowing the word and not only comparing two sounds.
    if (card.face === 'sound') say({ en: byId.get(card.id)!.en });
    const next = [...open, i];
    setOpen(next);
    if (next.length < 2) return;
    const match = cards[next[0]].id === card.id;
    timer.current = window.setTimeout(() => {
      setOpen([]);
      if (!match) return;
      const all = [...found, card.id];
      setFound(all);
      sfx.good(all.length);
      const word = byId.get(card.id)!;
      sayAfter(300, { en: word.en }, { he: spoken(word) });
      onPair();
      next.forEach((n) => burst(grid.current?.children[n], { count: 22, power: 9 }));
      if (all.length === wordIds.length) timer.current = window.setTimeout(() => onDone(grid.current), 1700);
    }, match ? 600 : 1300);
  }

  return (
    <div class="turn">
      <div class={`memory n${cards.length}`} ref={grid}>
        {cards.map((c, i) => {
          const matched = found.includes(c.id);
          const shown = open.includes(i) || matched;
          const word = byId.get(c.id)!;
          return (
            <button key={`${c.id}-${c.face}`} data-pair={c.id} aria-label={shown ? word.en : 'קלף'} style={{ '--i': i }} class={`flip${shown ? ' shown' : ''}${matched ? ' right' : ''}`} onClick={() => flip(i)}>
              <span class="inner">
                <span class="back"><Pic name="ui/star" /></span>
                {/* The face is drawn only while it is up, so nothing can peek through. */}
                <span class="front">
                  {shown && (c.face === 'pic' ? <Pic name={word.id} /> : <><Pic name="ui/speaker" class="mini" /><span class="en small" dir="ltr">{word.en}</span></>)}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
