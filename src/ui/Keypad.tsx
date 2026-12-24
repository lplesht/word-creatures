import { MIN_CODE_LENGTH } from '../../shared/family.mjs';

export function Keypad({ code, onChange, onSubmit, busy }: { code: string; onChange(c: string): void; onSubmit(): void; busy: boolean }) {
  const press = (d: string) => code.length < 12 && onChange(code + d);
  return (
    <div class="keypad" dir="ltr">
      <div class="dots" aria-label="קוד">{code ? '●'.repeat(code.length) : '○'.repeat(MIN_CODE_LENGTH)}</div>
      {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
        <button key={d} onClick={() => press(d)}>{d}</button>
      ))}
      <button onClick={() => onChange(code.slice(0, -1))} aria-label="מחיקה">⌫</button>
      <button onClick={() => press('0')}>0</button>
      <button class="ok" aria-label="כניסה" disabled={busy || code.length < MIN_CODE_LENGTH} onClick={onSubmit}>✓</button>
    </div>
  );
}
