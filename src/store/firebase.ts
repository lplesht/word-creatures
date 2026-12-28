import { initializeApp, type FirebaseOptions } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword, signOut, type User } from 'firebase/auth';
import { collection, doc, getDoc, getDocs, initializeFirestore, persistentLocalCache, query, setDoc, where } from 'firebase/firestore';
import { nameToEmail, passwordFor } from '../../shared/family.mjs';
import type { WordStat } from '../engine/srs';
import type { Profile, Session, Store, WeeklyStart, World } from './types';

export function firebaseStore(config: FirebaseOptions): Store {
  const app = initializeApp(config);
  const auth = getAuth(app);
  const db = initializeFirestore(app, { localCache: persistentLocalCache(), ignoreUndefinedProperties: true });

  async function profileOf(user: User): Promise<Profile> {
    const snap = await getDoc(doc(db, 'users', user.uid));
    if (!snap.exists()) throw new Error('no-profile');
    return { uid: user.uid, ...(snap.data() as Omit<Profile, 'uid'>) };
  }
  // Writes are not awaited: offline they are queued and sent later.
  const save = (path: string[], data: object) => {
    setDoc(doc(db, path[0], ...path.slice(1)), data).catch((e) => console.error('save failed', e.code));
  };

  return {
    demo: false,
    async resume() {
      await auth.authStateReady();
      if (!auth.currentUser) return null;
      const profile = await profileOf(auth.currentUser);
      // A parent session is never kept on a child's phone.
      if (profile.role === 'parent') {
        await signOut(auth);
        return null;
      }
      return profile;
    },
    async signIn(name, code) {
      const { user } = await signInWithEmailAndPassword(auth, nameToEmail(name), passwordFor(code));
      return profileOf(user);
    },
    signOut: () => signOut(auth),
    async load(uid) {
      const [words, sessions, world, weekly, seen] = await Promise.all([
        getDocs(collection(db, 'users', uid, 'words')),
        getDocs(collection(db, 'users', uid, 'sessions')),
        getDoc(doc(db, 'users', uid, 'state', 'world')),
        // Offline on a phone that never read it, this fails; that must not stop the game from opening.
        getDoc(doc(db, 'users', uid, 'state', 'weekly')).then((d) => (d.data() as WeeklyStart | undefined), () => null),
        getDoc(doc(db, 'users', uid, 'state', 'seen')).then((d) => d.data()?.stage as number | undefined, () => null),
      ]);
      return {
        words: Object.fromEntries(words.docs.map((d) => [d.id, d.data() as WordStat])),
        sessions: sessions.docs.map((d) => d.data() as Session),
        world: (world.data() ?? {}) as World,
        weekly,
        seen,
      };
    },
    saveWord: (uid, id, stat) => save(['users', uid, 'words', id], stat),
    saveSession: (uid, s) => save(['users', uid, 'sessions', s.id], s),
    saveWorld: (uid, world) => save(['users', uid, 'state', 'world'], world),
    saveWeekly: (uid, weekly) => save(['users', uid, 'state', 'weekly'], weekly),
    saveSeen: (uid, stage) => save(['users', uid, 'state', 'seen'], { stage }),
    async children() {
      const snap = await getDocs(query(collection(db, 'users'), where('role', '==', 'child')));
      return snap.docs.map((d) => ({ uid: d.id, ...(d.data() as Omit<Profile, 'uid'>) }));
    },
  };
}
