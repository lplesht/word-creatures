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

/** How much practice a word needs, 0 to 1: the share of misses among the last answers, where the newest count most. */
export function need(stat) {
  const recent = stat.recent ?? [];
  const misses = recent.reduce((sum, ok, i) => sum + (ok ? 0 : i + 1), 0);
  // The extra 1 keeps a single slip from counting as much as a habit.
  return misses / ((recent.length * (recent.length + 1)) / 2 + 1);
}

/** Such words come back more often in the game, and are listed for the parent. */
export const isStruggling = (stat) => need(stat) >= 0.4;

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
