import { useState } from 'preact/hooks';
import { normalizeName, PARENT_LOGIN } from '../../shared/family.mjs';
import { store } from '../store';
import type { Profile } from '../store/types';
import { Keypad } from './Keypad';
import { say, unlockSpeech } from './speech';

const KEY = 'wc:profiles';
const remembered = (): string[] => JSON.parse(localStorage.getItem(KEY) ?? '[]');

function message(error: unknown): string {
  const code = (error as { code?: string }).code ?? (error as Error).message;
  if (code === 'auth/network-request-failed' || code === 'unavailable') return 'אין אינטרנט כרגע';
  if (code === 'auth/too-many-requests') return 'יותר מדי ניסיונות. נחכה קצת';
  return 'השם או הקוד לא מתאימים. ננסי שוב';
}

export function Login({ onLogin }: { onLogin(p: Profile): void }) {
  const [names, setNames] = useState(remembered);
  const [mode, setMode] = useState<'pick' | 'new' | 'code' | 'parent'>(names.length ? 'pick' : 'new');
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const go = (next: typeof mode, chosen = '') => {
    setMode(next);
    setName(chosen);
    setCode('');
    setError('');
  };

  async function submit() {
    unlockSpeech();
    if (mode !== 'parent' && !name.trim()) return setError('קודם כותבים את השם');
    setBusy(true);
    try {
      const profile = await store.signIn(mode === 'parent' ? PARENT_LOGIN : name, code);
      if (profile.role === 'child') {
        const all = [...names.filter((n) => normalizeName(n) !== normalizeName(profile.firstName)), profile.firstName];
        localStorage.setItem(KEY, JSON.stringify(all));
        setNames(all);
      }
      onLogin(profile);
    } catch (e) {
      setError(message(e));
      setCode('');
      setBusy(false);
    }
  }

  return (
    <main class="screen login">
      <h1>חברים ומילים</h1>
      {store.demo && <p class="demo">מצב הדגמה: ההתקדמות נשמרת רק במכשיר הזה</p>}
      {mode === 'pick' && (
        <>
          <p class="prompt">מי משחקת?</p>
          <div class="tiles">
            {names.map((n) => (
              <button key={n} class="tile" onClick={() => go('code', n)}>
                <span class="mid">🌈</span>
                {n}
              </button>
            ))}
            <button class="tile" onClick={() => go('new')}>
              <span class="mid">➕</span>
              שם אחר
            </button>
          </div>
        </>
      )}
      {mode !== 'pick' && (
        <>
          {mode === 'new' && (
            <label class="nameField">
              איך קוראים לך?
              <input id="name" value={name} maxLength={15} autocomplete="off" onInput={(e) => setName(e.currentTarget.value)} />
            </label>
          )}
          {mode === 'code' && <p class="prompt">שלום {name}! מה הקוד?</p>}
          {mode === 'parent' && <p class="prompt">כניסת הורים</p>}
          <Keypad code={code} onChange={setCode} onSubmit={submit} busy={busy} />
          <p class="error" role="alert">{error}</p>
          {names.length > 0 && <button class="link" onClick={() => go('pick')}>חזרה</button>}
        </>
      )}
      <footer>
        <button class="link" onClick={() => say({ he: 'שלום! שומעים אותי?' }, { en: 'Hello! Apple, banana, cat.' })}>🔊 בדיקת קול</button>
        <button class="link" onClick={() => go('parent')}>להורים</button>
      </footer>
    </main>
  );
}
