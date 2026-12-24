// Creates or updates the family accounts from the FAMILY_USERS secret.
// The repository is public, so so are the workflow logs: never print names, codes or raw errors.
import { cert, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { MIN_CODE_LENGTH, nameToEmail, PARENT_LOGIN } from '../shared/family.mjs';

let index = 0;
try {
  const users = JSON.parse(process.env.FAMILY_USERS);
  initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
  for (const { name, code, role } of users) {
    index++;
    const parent = role === 'parent';
    if (!parent && role !== 'child') throw new Error('role must be child or parent');
    if (!parent && !name) throw new Error('child needs a name');
    if (!new RegExp(`^\\d{${MIN_CODE_LENGTH},12}$`).test(code)) throw new Error('code must be 6-12 digits, written as a string');
    const email = nameToEmail(parent ? PARENT_LOGIN : name);
    const auth = getAuth();
    const existing = await auth.getUserByEmail(email).catch((e) => {
      if (e.code === 'auth/user-not-found') return null;
      throw e;
    });
    const user = existing
      ? await auth.updateUser(existing.uid, { password: code })
      : await auth.createUser({ email, password: code });
    await getFirestore().doc(`users/${user.uid}`).set({ firstName: parent ? 'הורה' : name.trim(), role });
  }
  console.log(`Done: ${index} account(s) ready.`);
} catch (error) {
  const safe = error.code ?? (/^(role|child|code)/.test(error.message) ? error.message : error.constructor.name);
  console.error(`Failed at entry ${index}: ${safe}`);
  process.exit(1);
}
