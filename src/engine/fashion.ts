import type { Session, World } from '../store/types';
import { isOpen } from '../words';

/** The shop. Items are bought with coins and kept for good. The drawings are in src/world/Fashion.tsx. */
export type FashionSlot = 'outfit' | 'back' | 'shoes' | 'neck' | 'bag' | 'head' | 'nails' | 'cheeks' | 'eyes' | 'lips' | 'stickers';
export type Shelf = 'clothes' | 'extras' | 'nails' | 'makeup';
/** `week`: the week whose Tuesday brings it to the shop (none: week 1). */
export interface Fashion { id: string; slot: FashionSlot; shelf: Shelf; he: string; price: number; week?: number }

export const SHELVES: [Shelf, string][] = [['clothes', 'בגדים'], ['extras', 'תכשיטים'], ['nails', 'לק'], ['makeup', 'איפור']];

/** The cheapest thing on every shelf but clothes can be bought after the very first round (about 16 coins). */
export const FASHION: Fashion[] = [
  { id: 'tutu', slot: 'outfit', shelf: 'clothes', he: 'חצאית טוטו', price: 40 },
  { id: 'jacket', slot: 'outfit', shelf: 'clothes', he: 'ז׳קט כוכבים', price: 55 },
  { id: 'rainbowdress', slot: 'outfit', shelf: 'clothes', he: 'שמלת קשת', price: 80 },
  { id: 'princess', slot: 'outfit', shelf: 'clothes', he: 'שמלת נסיכה', price: 120 },
  { id: 'cape', slot: 'back', shelf: 'clothes', he: 'גלימה נוצצת', price: 70 },
  { id: 'fairywings', slot: 'back', shelf: 'clothes', he: 'כנפי פיה', price: 95 },
  { id: 'heartband', slot: 'head', shelf: 'extras', he: 'קשת לבבות', price: 15 },
  { id: 'pearls', slot: 'neck', shelf: 'extras', he: 'שרשרת פנינים', price: 22 },
  { id: 'heartbag', slot: 'bag', shelf: 'extras', he: 'תיק לב', price: 30 },
  { id: 'glittershoes', slot: 'shoes', shelf: 'extras', he: 'נעלי נצנצים', price: 38 },
  { id: 'flowercrown', slot: 'head', shelf: 'extras', he: 'זר פרחים', price: 45 },
  { id: 'gemnecklace', slot: 'neck', shelf: 'extras', he: 'שרשרת יהלום', price: 50 },
  { id: 'tiara', slot: 'head', shelf: 'extras', he: 'נזר נסיכה', price: 75 },
  { id: 'nailspink', slot: 'nails', shelf: 'nails', he: 'לק ורוד', price: 10 },
  { id: 'nailspurple', slot: 'nails', shelf: 'nails', he: 'לק סגול', price: 16 },
  { id: 'nailsrainbow', slot: 'nails', shelf: 'nails', he: 'לק קשת בענן', price: 32 },
  { id: 'nailsglitter', slot: 'nails', shelf: 'nails', he: 'לק נצנצים', price: 45 },
  { id: 'blush', slot: 'cheeks', shelf: 'makeup', he: 'סומק לבבות', price: 12 },
  { id: 'gloss', slot: 'lips', shelf: 'makeup', he: 'גלוס ורוד', price: 14 },
  { id: 'starstickers', slot: 'stickers', shelf: 'makeup', he: 'כוכבים לפנים', price: 20 },
  { id: 'eyeshadow', slot: 'eyes', shelf: 'makeup', he: 'צללית נוצצת', price: 34 },
  { id: 'butterfly', slot: 'stickers', shelf: 'makeup', he: 'פרפר לפנים', price: 48 },
  { id: 'nailsblue', slot: 'nails', shelf: 'nails', he: 'לק תכלת', price: 18, week: 2 },
  { id: 'starband', slot: 'head', shelf: 'extras', he: 'קשת כוכבים', price: 28, week: 2 },
  { id: 'starbag', slot: 'bag', shelf: 'extras', he: 'תיק כוכב', price: 36, week: 2 },
  { id: 'nailsgold', slot: 'nails', shelf: 'nails', he: 'לק זהב', price: 22, week: 3 },
  { id: 'heartnecklace', slot: 'neck', shelf: 'extras', he: 'שרשרת לב', price: 30, week: 3 },
  { id: 'rainbowshoes', slot: 'shoes', shelf: 'extras', he: 'נעלי קשת', price: 42, week: 3 },
];

/** What is on the shelves on a day. Bought things stay hers whatever the day. */
export const openFashion = (today?: string) => FASHION.filter((f) => isOpen(f.week, today));

/** What is said while each kind of thing is put on. */
export const DRESSING: Record<FashionSlot, string> = {
  outfit: 'מתלבשים!', back: 'פורשים כנפיים!', shoes: 'נועלים נעליים!', neck: 'עונדים שרשרת!', bag: 'לוקחים תיק!', head: 'שמים על הראש!',
  nails: 'מורחים לק!', cheeks: 'מתאפרים!', eyes: 'מתאפרים!', lips: 'מורחים גלוס!', stickers: 'מקשטים את הפנים!',
};

export const fashionById = new Map(FASHION.map((f) => [f.id, f]));

/** Extra coins for a first-try answer on a word from an earlier round. */
export const MEMORY_BONUS = 2;

/** Coins are never stored: a coin for every finished turn, plus bonuses, less what was bought. */
export function coins(sessions: Session[], world: World): number {
  const earned = sessions.reduce((n, s) => n + s.turns + (s.bonus ?? 0), 0);
  const spent = (world.bought ?? []).reduce((n, id) => n + (fashionById.get(id)?.price ?? 0), 0);
  return Math.max(0, earned - spent);
}

/** Buys an item and puts it on. Returns the world unchanged if there are not enough coins or it is already owned. */
export function buy(world: World, sessions: Session[], id: string, wear: (wearing: string[], id: string) => string[]): World {
  const item = fashionById.get(id);
  const owned = world.bought ?? [];
  if (!item || owned.includes(id) || coins(sessions, world) < item.price) return world;
  return { ...world, bought: [...owned, id], wearing: wear((world.wearing ?? []).filter((x) => x !== id), id) };
}
