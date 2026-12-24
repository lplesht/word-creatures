import type { Species } from '../engine/world';
import type { WordStat } from '../engine/srs';

export interface Session {
  id: string;
  date: string;
  start: number;
  activeSec: number;
  turns: number;
  correct: number;
  done: boolean;
  boss: boolean;
  /** Extra coins for words remembered from earlier rounds. */
  bonus?: number;
}

export interface World {
  species?: Species;
  lastBossWeek?: string;
  /** Treasures and shop items in use, by id. */
  wearing?: string[];
  /** Things bought in the shop, by id. */
  bought?: string[];
}

export interface Profile {
  uid: string;
  firstName: string;
  role: 'child' | 'parent';
}

export interface Progress {
  words: Record<string, WordStat>;
  sessions: Session[];
  world: World;
}

export interface Store {
  demo: boolean;
  /** Restores a signed-in child after the app is reopened. */
  resume(): Promise<Profile | null>;
  signIn(name: string, code: string): Promise<Profile>;
  signOut(): Promise<void>;
  load(uid: string): Promise<Progress>;
  saveWord(uid: string, wordId: string, stat: WordStat): void;
  saveSession(uid: string, session: Session): void;
  saveWorld(uid: string, world: World): void;
  children(): Promise<Profile[]>;
}
