interface Props {
  code: string;
  min: number;
  max: number;
  busy: boolean;
  onChange(c: string): void;
  onSubmit(): void;
}

export function Keypad({ code, min, max, busy, onChange, onSubmit }: Props) {
  const press = (d: string) => code.length < max && onChange(code + d);
  return (
    <div class="keypad" dir="ltr">
      <div class="dots" aria-label="קוד">{Array.from({ length: Math.max(min, code.length) }, (_, i) => <i key={i} class={i < code.length ? 'on' : ''} />)}</div>
      {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
        <button key={d} onClick={() => press(d)}>{d}</button>
      ))}
      <button onClick={() => onChange(code.slice(0, -1))} aria-label="מחיקה">⌫</button>
      <button onClick={() => press('0')}>0</button>
      <button class="ok" aria-label="כניסה" disabled={busy || code.length < min} onClick={onSubmit}>✓</button>
    </div>
  );
}
