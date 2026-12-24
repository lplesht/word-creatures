import { useEffect, useState } from 'preact/hooks';
import { summarize } from '../../shared/stats.mjs';
import { store } from '../store';
import type { Profile, Progress } from '../store/types';
import { Pic } from '../ui/Pic';
import { byId } from '../words';

function List({ title, ids }: { title: string; ids: string[] }) {
  return (
    <details>
      <summary>{title}: <b>{ids.length}</b></summary>
      <ul class="wordList">
        {ids.map((id) => {
          const w = byId.get(id);
          return w && <li key={id}><Pic name={w.id} /> <bdi>{w.en}</bdi> · {w.he}</li>;
        })}
      </ul>
    </details>
  );
}

export function Dashboard({ onExit }: { onExit(): void }) {
  const [rows, setRows] = useState<{ child: Profile; progress: Progress }[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    store
      .children()
      .then((children) => Promise.all(children.map(async (child) => ({ child, progress: await store.load(child.uid) }))))
      .then(setRows, () => setError(true));
  }, []);

  return (
    <main class="screen parent">
      <header>
        <button class="icon" aria-label="יציאה" onClick={onExit}><b class="arrow" /></button>
        <h2>לוח הורים</h2>
      </header>
      {error && <p class="error">לא הצלחנו לטעון את הנתונים</p>}
      {!rows && !error && <p>טוען...</p>}
      {rows?.length === 0 && <p>עדיין אין נתונים</p>}
      {rows?.map(({ child, progress }) => {
        const s = summarize(progress.words, progress.sessions);
        const max = Math.max(10, ...s.days.map((d) => d.minutes));
        return (
          <section key={child.uid}>
            <h3>{child.firstName}</h3>
            <p>היום: <b>{s.minutesToday}</b> דק׳ · 7 ימים: <b>{s.minutesWeek}</b> דק׳ · סבבים: <b>{s.roundsWeek}</b></p>
            <div class="chart" dir="ltr">
              {s.days.map((d) => (
                <div key={d.date}>
                  <span>{d.minutes || ''}</span>
                  <i style={{ height: `${(d.minutes / max) * 60}px` }} />
                  <small>{d.date.slice(8)}/{d.date.slice(5, 7)}</small>
                </div>
              ))}
            </div>
            <List title="מילים ידועות" ids={s.known} />
            <List title="בלמידה" ids={s.learning} />
            <List title="מתקשה" ids={s.struggling} />
          </section>
        );
      })}
    </main>
  );
}
