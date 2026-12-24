// Creates or updates the family accounts from the FAMILY_USERS secret.
// The repository is public, so so are the workflow logs: never print names, codes or raw errors.
import { cert, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { CHILD_CODE_LENGTH, nameToEmail, PARENT_CODE_LENGTH, PARENT_LOGIN, passwordFor } from '../shared/family.mjs';

let index = 0;
try {
  const users = JSON.parse(process.env.FAMILY_USERS);
  initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
  for (const { name, code, role } of users) {
    index++;
    const parent = role === 'parent';
    if (!parent && role !== 'child') throw new Error('role must be child or parent');
    if (!parent && !name) throw new Error('child needs a name');
    const digits = parent ? `{${PARENT_CODE_LENGTH},12}` : `{${CHILD_CODE_LENGTH}}`;
    if (typeof code !== 'string' || !new RegExp(`^\\d${digits}$`).test(code)) {
      throw new Error('code must be a string: 4 digits for a child, 6-12 for a parent');
    }
    const email = nameToEmail(parent ? PARENT_LOGIN : name);
    const auth = getAuth();
    const existing = await auth.getUserByEmail(email).catch((e) => {
      if (e.code === 'auth/user-not-found') return null;
      throw e;
    });
    const user = existing
      ? await auth.updateUser(existing.uid, { password: passwordFor(code) })
      : await auth.createUser({ email, password: passwordFor(code) });
    await getFirestore().doc(`users/${user.uid}`).set({ firstName: parent ? 'הורה' : name.trim(), role });
  }
  console.log(`Done: ${index} account(s) ready.`);
} catch (error) {
  const safe = error.code ?? (/^(role|child|code)/.test(error.message) ? error.message : error.constructor.name);
  console.error(`Failed at entry ${index}: ${safe}`);
  process.exit(1);
}
