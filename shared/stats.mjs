// Progress summaries, shared by the parent dashboard and the weekly email.
export const MASTERED_BOX = 4;

export function localDate(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function addDays(date, n) {
  const d = new Date(`${date}T12:00:00`);
  d.setDate(d.getDate() + n);
  return localDate(d);
}

export function isStruggling(stat) {
  const recent = stat.recent ?? [];
  if (recent.length < 3) return false;
  return recent.filter(Boolean).length / recent.length < 0.6;
}

/** @param words {Record<string, any>} @param sessions {any[]} */
export function summarize(words, sessions, today = localDate()) {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const date = addDays(today, -i);
    const seconds = sessions.filter((s) => s.date === date).reduce((n, s) => n + s.activeSec, 0);
    days.push({ date, minutes: Math.round(seconds / 60) });
  }
  const weekSessions = sessions.filter((s) => s.date > addDays(today, -7) && s.date <= today);
  const entries = Object.entries(words);
  return {
    days,
    minutesToday: days[6].minutes,
    minutesWeek: Math.round(weekSessions.reduce((n, s) => n + s.activeSec, 0) / 60),
    roundsWeek: weekSessions.filter((s) => s.done).length,
    known: entries.filter(([, s]) => s.box >= MASTERED_BOX).map(([id]) => id),
    learning: entries.filter(([, s]) => s.box < MASTERED_BOX).map(([id]) => id),
    struggling: entries.filter(([, s]) => isStruggling(s)).map(([id]) => id),
  };
}
