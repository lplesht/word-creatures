import { CHILD_CODE_LENGTH, nameToEmail, normalizeName, PARENT_CODE_LENGTH, PARENT_LOGIN } from '../../shared/family.mjs';
import type { Profile, Progress, Store } from './types';

/** Demo mode, used until Firebase is configured. Progress stays on this device and codes are not checked. */
const read = <T>(key: string, fallback: T): T => JSON.parse(localStorage.getItem(`wc:${key}`) ?? 'null') ?? fallback;
const write = (key: string, value: unknown) => localStorage.setItem(`wc:${key}`, JSON.stringify(value));
const empty = (): Progress => ({ words: {}, sessions: [], world: {} });

export function localStore(): Store {
  const load = (uid: string) => read<Progress>(`progress:${uid}`, empty());
  const update = (uid: string, change: (p: Progress) => void) => {
    const p = load(uid);
    change(p);
    write(`progress:${uid}`, p);
  };
  return {
    demo: true,
    resume: async () => read<Profile | null>('current', null),
    async signIn(name, code) {
      const uid = nameToEmail(name).split('@')[0];
      const parent = normalizeName(name) === PARENT_LOGIN;
      if (code.length < (parent ? PARENT_CODE_LENGTH : CHILD_CODE_LENGTH)) throw new Error('bad-code');
      const profile: Profile = { uid, firstName: name.trim(), role: parent ? 'parent' : 'child' };
      if (!parent) {
        write('current', profile);
        write('children', [...read<Profile[]>('children', []).filter((c) => c.uid !== uid), profile]);
      }
      return profile;
    },
    signOut: async () => localStorage.removeItem('wc:current'),
    load: async (uid) => load(uid),
    saveWord: (uid, id, stat) => update(uid, (p) => void (p.words[id] = stat)),
    saveSession: (uid, s) => update(uid, (p) => void (p.sessions = [...p.sessions.filter((x) => x.id !== s.id), s])),
    saveWorld: (uid, world) => update(uid, (p) => void (p.world = world)),
    saveWeekly: (uid, weekly) => update(uid, (p) => void (p.weekly = weekly)),
    saveSeen: (uid, stage) => update(uid, (p) => void (p.seen = stage)),
    children: async () => read<Profile[]>('children', []),
  };
}
