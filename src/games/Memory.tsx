import { useMemo, useState } from 'preact/hooks';
import { shuffle } from '../engine/random';
import { say } from '../ui/speech';
import { byId } from '../words';

export function Memory({ wordIds, onDone, onTap }: { wordIds: string[]; onDone(): void; onTap(): void }) {
  const cards = useMemo(
    () => shuffle(wordIds.flatMap((id) => [{ id, face: 'pic' }, { id, face: 'sound' }]), Math.random),
    [wordIds],
  );
  const [open, setOpen] = useState<number[]>([]);
  const [found, setFound] = useState<string[]>([]);

  function flip(i: number) {
    const card = cards[i];
    if (open.length === 2 || open.includes(i) || found.includes(card.id)) return;
    onTap();
    say({ en: byId.get(card.id)!.en });
    const next = [...open, i];
    setOpen(next);
    if (next.length < 2) return;
    const match = cards[next[0]].id === card.id;
    setTimeout(() => {
      setOpen([]);
      if (!match) return;
      const all = [...found, card.id];
      setFound(all);
      if (all.length === wordIds.length) setTimeout(onDone, 900);
    }, match ? 700 : 1400);
  }

  return (
    <div class="turn">
      <p class="prompt">מצאי את הזוגות: תמונה וקול</p>
      <div class="memory">
        {cards.map((c, i) => {
          const shown = open.includes(i) || found.includes(c.id);
          const word = byId.get(c.id)!;
          return (
            <button key={`${c.id}-${c.face}`} data-pair={c.id} class={`card flip${shown ? ' shown' : ''}${found.includes(c.id) ? ' right' : ''}`} onClick={() => flip(i)}>
              {!shown ? <span class="mid">⭐</span> : c.face === 'pic' ? <span class="emoji">{word.emoji}</span> : (
                <>
                  <span class="mid">🔊</span>
                  <span class="en small" dir="ltr">{word.en}</span>
                </>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
