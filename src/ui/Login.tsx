import { flushSync } from 'preact/compat';
import { useEffect, useRef, useState } from 'preact/hooks';
import { CHILD_CODE_LENGTH, normalizeName, PARENT_CODE_LENGTH, PARENT_LOGIN } from '../../shared/family.mjs';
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
  const [mode, setMode] = useState<'pick' | 'name' | 'code' | 'parent'>(names.length ? 'pick' : 'name');
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const input = useRef<HTMLInputElement>(null);

  const go = (next: typeof mode, chosen = '') => {
    // Rendered at once, so that focus() still counts as part of the tap and iOS opens the keyboard.
    flushSync(() => {
      setMode(next);
      setName(chosen);
      setCode('');
      setError('');
    });
    if (next === 'name') input.current?.focus();
  };

  // Where the browser allows it. iOS only opens the keyboard after a tap, hence the tap handler below.
  useEffect(() => input.current?.focus(), []);

  function toCode(e: Event) {
    e.preventDefault();
    if (name.trim()) go('code', name.trim());
    else setError('קודם כותבים את השם');
  }

  async function submit() {
    unlockSpeech();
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
    <main
      class="screen login"
      onClick={(e) => {
        // A tap anywhere that is not a button opens the keyboard on the name screen.
        if (!(e.target as Element).closest('button, input')) input.current?.focus();
      }}
    >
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
            <button class="tile" onClick={() => go('name')}>
              <span class="mid">➕</span>
              שם אחר
            </button>
          </div>
        </>
      )}
      {mode === 'name' && (
        <form class="nameForm" onSubmit={toCode}>
          <label class="nameField">
            איך קוראים לך?
            <input id="name" ref={input} value={name} maxLength={15} autocomplete="off" enterkeyhint="next" onInput={(e) => setName(e.currentTarget.value)} />
          </label>
          <button class="big go" type="submit">המשך</button>
          <p class="error" role="alert">{error}</p>
        </form>
      )}
      {(mode === 'code' || mode === 'parent') && (
        <>
          <p class="prompt">{mode === 'parent' ? 'כניסת הורים' : `שלום ${name}! מה הקוד?`}</p>
          <Keypad
            code={code}
            min={mode === 'parent' ? PARENT_CODE_LENGTH : CHILD_CODE_LENGTH}
            max={mode === 'parent' ? 12 : CHILD_CODE_LENGTH}
            onChange={setCode}
            onSubmit={submit}
            busy={busy}
          />
          <p class="error" role="alert">{error}</p>
        </>
      )}
      {mode !== 'pick' && (names.length > 0 || mode !== 'name') && (
        <button class="link" onClick={() => go(names.length ? 'pick' : 'name')}>חזרה</button>
      )}
      <footer>
        <button class="link" onClick={() => say({ he: 'שלום! שומעים אותי?' }, { en: 'Hello! Apple, banana, cat.' })}>🔊 בדיקת קול</button>
        <button class="link" onClick={() => go('parent')}>להורים</button>
      </footer>
    </main>
  );
}
