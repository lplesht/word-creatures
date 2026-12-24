import { summarize } from '../shared/stats.mjs';

const escape = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** @param children {{ firstName: string, words: object, sessions: object[] }[]} */
export function reportHtml(children, bank, today) {
  const byId = new Map(bank.map((w) => [w.id, w]));
  const list = (ids) => ids.map((id) => byId.get(id)).filter(Boolean).map((w) => `${w.emoji} <bdi>${escape(w.en)}</bdi> (${escape(w.he)})`).join(', ') || 'אין';
  const sections = children.map((child) => {
    const s = summarize(child.words, child.sessions, today);
    return `<h3>${escape(child.firstName)}</h3>
<p>דקות משחק השבוע: <b>${s.minutesWeek}</b> · סבבים: <b>${s.roundsWeek}</b></p>
<p>מילים ידועות (${s.known.length}): ${list(s.known)}</p>
<p>בלמידה (${s.learning.length}): ${list(s.learning)}</p>
<p>מתקשה: ${list(s.struggling)}</p>`;
  });
  return `<div dir="rtl" style="font-family:Arial,sans-serif;text-align:right"><h2>סיכום שבועי</h2>${sections.join('') || '<p>עדיין אין נתונים</p>'}</div>`;
}
