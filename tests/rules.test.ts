import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, doc, getDoc, getDocs, query, setDoc, where } from 'firebase/firestore';
import { afterAll, beforeAll, describe, it } from 'vitest';

let env: RulesTestEnvironment;
const as = (uid: string) => env.authenticatedContext(uid).firestore();

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-word-creatures',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  });
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'users/a'), { role: 'child' });
    await setDoc(doc(db, 'users/b'), { role: 'child' });
    await setDoc(doc(db, 'users/p'), { role: 'parent' });
  });
});
afterAll(() => env.cleanup());

describe('firestore rules', () => {
  it('lets a child read and write only her own progress', async () => {
    await assertSucceeds(setDoc(doc(as('a'), 'users/a/words/dog'), { box: 1 }));
    await assertSucceeds(setDoc(doc(as('a'), 'users/a/state/world'), { species: 'fluff' }));
    await assertSucceeds(getDoc(doc(as('a'), 'users/a')));
    await assertFails(getDoc(doc(as('a'), 'users/b')));
    await assertFails(getDocs(collection(as('a'), 'users/b/words')));
    await assertFails(setDoc(doc(as('a'), 'users/b/words/dog'), { box: 5 }));
  });
  it('never lets the app change a profile or role', async () => {
    await assertFails(setDoc(doc(as('a'), 'users/a'), { role: 'parent' }));
    await assertFails(setDoc(doc(as('stranger'), 'users/stranger'), { role: 'parent' }));
  });
  it('lets the parent read everything but not write progress', async () => {
    await assertSucceeds(getDocs(query(collection(as('p'), 'users'), where('role', '==', 'child'))));
    await assertSucceeds(getDocs(collection(as('p'), 'users/a/words')));
    await assertFails(setDoc(doc(as('p'), 'users/a/words/dog'), { box: 5 }));
  });
  it('keeps strangers and signed-out visitors out', async () => {
    await assertFails(setDoc(doc(as('stranger'), 'users/stranger/words/dog'), { box: 1 }));
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'users/a')));
  });
});
