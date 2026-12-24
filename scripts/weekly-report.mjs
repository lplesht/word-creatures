// Emails the weekly summary. Logs are public: never print names, addresses or progress.
import { readdirSync, readFileSync } from 'node:fs';
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import nodemailer from 'nodemailer';
import { localDate } from '../shared/stats.mjs';
import { reportHtml } from './report.mjs';

const dir = new URL('../src/data/weeks/', import.meta.url);
const bank = readdirSync(dir).filter((f) => f.endsWith('.json')).sort()
  .flatMap((f) => JSON.parse(readFileSync(new URL(f, dir), 'utf8')));

try {
  initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
  const db = getFirestore();
  const snap = await db.collection('users').where('role', '==', 'child').get();
  const children = await Promise.all(snap.docs.map(async (doc) => {
    const [words, sessions] = await Promise.all([doc.ref.collection('words').get(), doc.ref.collection('sessions').get()]);
    return {
      firstName: doc.data().firstName,
      words: Object.fromEntries(words.docs.map((d) => [d.id, d.data()])),
      sessions: sessions.docs.map((d) => d.data()),
    };
  }));
  const mail = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD },
  });
  await mail.sendMail({
    from: process.env.GMAIL_USER,
    to: process.env.REPORT_TO,
    subject: 'חברים ומילים: סיכום שבועי',
    html: reportHtml(children, bank, localDate()),
  });
  console.log('Report sent.');
} catch (error) {
  console.error(`Report failed: ${error.code ?? error.constructor.name}`);
  process.exit(1);
}
