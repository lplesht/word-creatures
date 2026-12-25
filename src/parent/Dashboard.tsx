import { useEffect, useState } from 'preact/hooks';
import { isStruggling, MASTERED_BOX, summarize } from '../../shared/stats.mjs';
import { MAX_BOX } from '../engine/srs';
import { store } from '../store';
import type { Profile, Progress } from '../store/types';
import { Pic } from '../ui/Pic';
import { byId, openWords } from '../words';
import type { WordStat } from '../engine/srs';

type Level = 'hard' | 'learning' | 'known' | 'new';
const LEVELS: { level: Level; title: string }[] = [
  { level: 'known', title: 'יודעת טוב' },
  { level: 'learning', title: 'בלמידה' },
  { level: 'hard', title: 'מתקשה' },
  { level: 'new', title: 'עוד לא פגשה' },
];

export function levelOf(stat: WordStat | undefined): Level {
  if (!stat) return 'new';
  if (isStruggling(stat)) return 'hard';
  return stat.box >= MASTERED_BOX ? 'known' : 'learning';
}

/** Every word of the open weeks: how well she knows it, hardest first. */
function WordChart({ words }: { words: Record<string, WordStat> }) {
  const order: Record<Level, number> = { hard: 0, learning: 1, known: 2, new: 3 };
  const rows = openWords()
    .map((w) => ({ w, stat: words[w.id], level: levelOf(words[w.id]) }))
    .sort((a, b) => order[a.level] - order[b.level] || (a.stat?.box ?? 0) - (b.stat?.box ?? 0));
  const count = (l: Level) => rows.filter((r) => r.level === l).length;
  return (
    <>
      <div class="levels">
        {LEVELS.map(({ level, title }) => count(level) > 0 && (
          <i key={level} class={level} style={{ flexGrow: count(level) }}>{count(level)}</i>
        ))}
      </div>
      <p class="legend">
        {LEVELS.map(({ level, title }) => <span key={level}><i class={level} />{title} {count(level)}</span>)}
      </p>
      <ul class="wordBars">
        {rows.map(({ w, stat, level }) => (
          <li key={w.id}>
            <Pic name={w.id} />
            <span class="name"><bdi>{w.en}</bdi> · {w.he}</span>
            <span class="bar"><i class={level} style={{ width: `${((stat?.box ?? 0) / MAX_BOX) * 100}%` }} /></span>
            <small>{stat ? `✓${stat.correct} ✗${stat.wrong}` : ''}</small>
          </li>
        ))}
      </ul>
    </>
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
            <h4>המילים שלה</h4>
            <WordChart words={progress.words} />
          </section>
        );
      })}
    </main>
  );
}
