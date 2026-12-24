import { fashionById, type FashionSlot } from './fashion';

/** Things for the creature to wear, and for its world. Every finished round opens a chest with the next one. */
export type Slot = 'head' | 'face' | 'sky' | 'left' | 'right';
export interface Treasure { id: string; slot: Slot; he: string }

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
];

/** A fixed order per child, so sisters find different things. Something to wear always comes first. */
export function treasureOrder(uid: string): Treasure[] {
  let seed = 7;
  for (const c of uid) seed = (seed * 31 + c.charCodeAt(0)) % 2147483647;
  const rng = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const list = [...TREASURES];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  const first = list.findIndex((t) => t.slot === 'head');
  return [list[first], ...list.filter((_, i) => i !== first)];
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
