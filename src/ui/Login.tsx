import { flushSync } from 'preact/compat';
import { useEffect, useRef, useState } from 'preact/hooks';
import { CHILD_CODE_LENGTH, normalizeName, PARENT_CODE_LENGTH, PARENT_LOGIN } from '../../shared/family.mjs';
import { SPECIES } from '../engine/world';
import { store } from '../store';
import type { Profile } from '../store/types';
import { Creature } from '../world/Creature';
import { Scene } from '../world/Scene';
import { Keypad } from './Keypad';
import { say, unlockSpeech } from './speech';

const KEY = 'wc:profiles';
const remembered = (): string[] => JSON.parse(localStorage.getItem(KEY) ?? '[]');

function message(error: unknown): string {
  const code = (error as { code?: string }).code ?? (error as Error).message;
  if (code === 'auth/network-request-failed' || code === 'unavailable') return 'אין אינטרנט כרגע';
  if (code === 'auth/too-many-requests') return 'יותר מדי ניסיונות. נחכה קצת';
  return 'השם או הקוד לא מתאימים. נסי שוב';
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
    if (next === 'name') say({ he: 'איך קוראים לך?' });
    if (next === 'code') say({ he: 'שלום! מה הקוד הסודי?' });
  };

  // Where the browser allows it. iOS only opens the keyboard after a tap, hence the tap handler below.
  useEffect(() => {
    input.current?.focus();
    say({ he: mode === 'pick' ? 'מי משחקת?' : 'איך קוראים לך?' });
  }, []);

  function toCode(e: Event) {
    e.preventDefault();
    if (name.trim()) go('code', name.trim());
    else {
      setError('קודם כותבים את השם');
      say({ he: 'קודם כותבים את השם' });
    }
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
      say({ he: message(e) });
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
      <Scene species={mode === 'parent' ? 'owl' : 'moss'} />
      <h1 class="title logo">חברים ומילים</h1>
      {(mode === 'pick' || mode === 'name') && (
        <div class="parade">
          <Creature species="bubble" stage={2} size={104} />
          <Creature species="fluff" stage={3} size={146} mood="happy" />
          <Creature species="drake" stage={2} size={104} />
        </div>
      )}
      {store.demo && <p class="demo">מצב הדגמה: ההתקדמות נשמרת רק במכשיר הזה</p>}
      {mode === 'pick' && (
        <>
          <p class="prompt">מי משחקת?</p>
          <div class="tiles">
            {names.map((n, i) => (
              <button key={n} class="tile" onClick={() => go('code', n)}>
                <Creature species={SPECIES[(i * 3) % SPECIES.length]} stage={0} size={62} />
                {n}
              </button>
            ))}
            <button class="tile" onClick={() => go('name')}>
              <b class="plus" />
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
          <p class="prompt">{mode === 'parent' ? 'כניסת הורים' : `שלום ${name}! מה הקוד הסודי?`}</p>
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
        <button class="link" onClick={() => say({ he: 'שלום! שומעים אותי?' }, { en: 'apple' }, { en: 'banana' }, { en: 'cat' })}>בדיקת קול</button>
        <button class="link" onClick={() => go('parent')}>להורים</button>
      </footer>
    </main>
  );
}
