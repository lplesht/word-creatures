// Shared by the app and the GitHub Actions scripts.
export const CHILD_CODE_LENGTH = 4;
export const PARENT_CODE_LENGTH = 6;
export const MAX_NAME_BYTES = 30;

export function normalizeName(name) {
  return String(name).trim().replace(/\s+/g, ' ').normalize('NFC').toLowerCase();
}

/** A synthetic address: Firebase Auth needs one, and no real email is ever used. */
export function nameToEmail(name) {
  const bytes = new TextEncoder().encode(normalizeName(name));
  if (!bytes.length || bytes.length > MAX_NAME_BYTES) throw new Error('bad-name');
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `u-${hex}@word-creatures.invalid`;
}

/** The parent signs in with a code only; this is the fixed login name behind it. */
export const PARENT_LOGIN = 'parent';

/** Firebase passwords need 6 characters or more, so a short code gets a fixed prefix. It adds no security. */
export const passwordFor = (code) => `wc-${code}`;
