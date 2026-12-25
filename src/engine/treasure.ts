import type { Session } from '../store/types';
import { isOpen } from '../words';
import { fashionById, type FashionSlot } from './fashion';

/** Things for the creature to wear, and for its world. Every finished round opens a chest with the next one. */
export type Slot = 'head' | 'face' | 'sky' | 'left' | 'right';
/** `week`: the week whose Tuesday brings it (none: week 1). A head treasure also needs its place in HATS (Creature.tsx). */
export interface Treasure { id: string; slot: Slot; he: string; week?: number }

export const TREASURES: Treasure[] = [
  { id: 'ribbon', slot: 'head', he: 'פפיון' },
  { id: 'hat', slot: 'head', he: 'כובע קוסמים' },
  { id: 'crown', slot: 'head', he: 'כתר' },
  { id: 'cap', slot: 'head', he: 'כובע חכמים' },
  { id: 'blossom', slot: 'head', he: 'פרח לשיער' },
  { id: 'sunglasses', slot: 'face', he: 'משקפי שמש' },
  { id: 'glasses', slot: 'face', he: 'משקפיים' },
  { id: 'rainbow', slot: 'sky', he: 'קשת בענן' },
  { id: 'balloon', slot: 'sky', he: 'בלון' },
  { id: 'kite', slot: 'sky', he: 'עפיפון' },
  { id: 'rocket', slot: 'sky', he: 'חללית' },
  { id: 'mushroom', slot: 'left', he: 'פטרייה' },
  { id: 'sunflower', slot: 'left', he: 'חמנייה' },
  { id: 'castle', slot: 'left', he: 'ארמון' },
  { id: 'snowman', slot: 'left', he: 'איש שלג' },
  { id: 'tent', slot: 'left', he: 'אוהל' },
  { id: 'tulip', slot: 'right', he: 'פרח ורוד' },
  { id: 'teddy', slot: 'right', he: 'דובי' },
  { id: 'fountain', slot: 'right', he: 'מזרקה' },
  { id: 'wheel', slot: 'right', he: 'גלגל ענק' },
  { id: 'carousel', slot: 'right', he: 'סוס קרוסלה' },
  // New weeks go only at the end, so that the treasures every child already found stay hers.
  { id: 'goggles', slot: 'face', he: 'משקפי שחייה', week: 2 },
  { id: 'airplane', slot: 'sky', he: 'מטוס', week: 2 },
  { id: 'cactus', slot: 'left', he: 'קקטוס', week: 2 },
  { id: 'ufo', slot: 'sky', he: 'צלחת מעופפת', week: 3 },
  { id: 'coaster', slot: 'left', he: 'רכבת הרים', week: 3 },
  { id: 'lollipop', slot: 'right', he: 'סוכרייה על מקל', week: 3 },
];

/**
 * A fixed order per child, so sisters find different things. Something to wear always comes first.
 * Week 1 comes in the order it always had, and each later week's treasures follow in their own order.
 */
export function treasureOrder(uid: string): Treasure[] {
  let seed = 7;
  for (const c of uid) seed = (seed * 31 + c.charCodeAt(0)) % 2147483647;
  const rng = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const shuffle = (items: Treasure[]) => {
    const list = [...items];
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  };
  const list = shuffle(TREASURES.filter((t) => (t.week ?? 1) <= 1));
  const first = list.findIndex((t) => t.slot === 'head');
  const later = [...new Set(TREASURES.map((t) => t.week ?? 1))].filter((w) => w > 1).sort((a, b) => a - b);
  return [list[first], ...list.filter((_, i) => i !== first), ...later.flatMap((w) => shuffle(TREASURES.filter((t) => t.week === w)))];
}

/** The treasures open on a day. */
export const openTreasures = (today?: string) => TREASURES.filter((t) => isOpen(t.week, today));

/**
 * What she found, in the order she found it: every finished round opened a chest with the next treasure that was open on that day.
 * Worked out from the rounds, never stored, like the coins.
 */
export function treasuresFound(uid: string, sessions: Session[]): Treasure[] {
  const order = treasureOrder(uid);
  const found: Treasure[] = [];
  for (const s of sessions.filter((x) => x.done).sort((a, b) => a.start - b.start)) {
    const next = order.find((t) => !found.includes(t) && isOpen(t.week, s.date));
    if (next) found.push(next);
  }
  return found;
}

/** Treasures and things from the shop share the places on the creature. */
const slotOf = (id: string) => TREASURES.find((t) => t.id === id)?.slot ?? fashionById.get(id)?.slot;

/** One thing per place: putting something on takes off what was there. */
export function toggleTreasure(wearing: string[], id: string): string[] {
  if (wearing.includes(id)) return wearing.filter((x) => x !== id);
  const slot = slotOf(id);
  return [...wearing.filter((x) => slotOf(x) !== slot), id];
}

export const inSlot = (wearing: string[] | undefined, slot: Slot | FashionSlot) => wearing?.find((id) => slotOf(id) === slot);
