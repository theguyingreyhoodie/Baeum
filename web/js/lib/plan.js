// The study plan: three phases between the start date and the exam, and today's task list.
//   1. Hangul and sounds — until the twelve Hangul lessons are done (at most three weeks)
//   2. Words and grammar — the bulk: new words every day, a grammar point, sentences, practice questions
//   3. Mock tests and review — the last three weeks: no new words, timed mock tests, weak spots

import { LESSONS } from '../data/lessons.js';
import { GRAMMAR } from '../data/grammar.js';
import { VOCAB } from '../data/vocab.js';
import { dueToday, dueCount, counts } from './srs.js';
import { localDate, daysBetween } from './ui.js';

export const PHASES = [
  { n: 1, name: 'Hangul and sounds' },
  { n: 2, name: 'Words and grammar' },
  { n: 3, name: 'Mock tests and review' },
];

export function lessonsDone(data) { return LESSONS.filter((l) => data.lessons[l.id]?.done).length; }

export function phaseOf(data, date = localDate()) {
  const s = data.settings;
  const left = daysBetween(date, s.examDate);
  if (left <= 21) return PHASES[2];
  if (lessonsDone(data) < LESSONS.length && daysBetween(s.startDate, date) < 21) return PHASES[0];
  return PHASES[1];
}

// The day each phase starts, for the runway: phase 2 starts when Hangul is done (or day 21),
// phase 3 three weeks before the exam.
export function phaseBounds(data) {
  const s = data.settings;
  const total = Math.max(1, daysBetween(s.startDate, s.examDate));
  const p3 = Math.max(0, total - 21);
  let p2 = Math.min(21, p3);
  if (lessonsDone(data) === LESSONS.length) {
    const doneDay = Object.values(data.lessons).map((l) => l.doneOn).filter(Boolean).sort().pop();
    if (doneDay) p2 = Math.min(p3, Math.max(0, daysBetween(s.startDate, doneDay) + 1));
  }
  return { total, p2, p3 };
}

export function newWordsPerDay(data, date = localDate()) {
  if (data.settings.newPerDay > 0) return data.settings.newPerDay;
  const phase = phaseOf(data, date);
  if (phase.n === 3) return 0;
  if (phase.n === 1) return 8;
  const { unseen } = counts(data.cards);
  const left = daysBetween(date, data.settings.examDate) - 21;
  if (left <= 0 || unseen === 0) return 0;
  return Math.max(10, Math.min(30, Math.ceil(unseen / left)));
}

// Words learned so far against the plan's straight line to "every word by phase 3".
export function pace(data, date = localDate()) {
  const { p3 } = phaseBounds(data);
  const elapsed = Math.max(0, daysBetween(data.settings.startDate, date));
  const target = Math.min(VOCAB.length, Math.round((VOCAB.length * Math.min(elapsed, p3)) / Math.max(1, p3)));
  const seen = Object.keys(data.cards).length;
  return { seen, target, diff: seen - target };
}

export function nextGrammar(data) {
  return GRAMMAR.find((g) => !(data.grammar[g.id]?.sessions > 0)) || GRAMMAR.reduce((a, g) => ((data.grammar[g.id]?.last || 0) < (data.grammar[a.id]?.last || 0) ? g : a), GRAMMAR[0]);
}

export function todayPlan(data, date = localDate()) {
  const day = data.days[date] || { tasks: {} };
  const done = (id) => !!day.tasks?.[id];
  const phase = phaseOf(data, date);
  const tasks = [];
  const lesson = LESSONS.find((l) => !data.lessons[l.id]?.done);
  if (lesson) tasks.push({ id: 'lesson', title: `Hangul lesson ${lesson.id}: ${lesson.title}`, detail: lesson.letters.length ? lesson.letters.join(' ') : lesson.ko, minutes: 15, route: `#/hangul/lesson/${lesson.id}` });

  const due = dueCount(data.cards), later = dueToday(data.cards) - due;
  if (due > 0) tasks.push({ id: 'review', title: `Review ${due} ${due === 1 ? 'word' : 'words'} due now`, detail: later > 0 ? `${later} more come due later today` : 'Words come back just before you would forget them', minutes: Math.max(2, Math.ceil(due / 5)), route: '#/words/review' });
  else if (later > 0 && !done('review')) tasks.push({ id: 'review', title: 'Reviews', detail: `${later} ${later === 1 ? 'word comes' : 'words come'} due later today`, minutes: Math.max(1, Math.ceil(later / 5)), route: '#/words' });
  else if (done('review')) tasks.push({ id: 'review', title: 'Reviews', detail: 'Nothing else is due today', minutes: 0, route: '#/words' });

  const n = newWordsPerDay(data, date);
  if (n > 0) tasks.push({ id: 'learn', title: `Learn ${n} new words`, detail: `${counts(data.cards).unseen} of ${VOCAB.length} still to meet`, minutes: Math.ceil(n * 0.7), route: '#/words/learn' });

  if (phase.n >= 2 || lessonsDone(data) >= 8) {
    const g = nextGrammar(data);
    tasks.push({ id: 'grammar', title: `Grammar: ${g.ko}`, detail: g.en, minutes: 10, route: `#/grammar/${g.id}` });
  }
  tasks.push({ id: 'speak', title: 'Pronunciation: say five phrases', detail: 'Listen, say it, get each block checked', minutes: 6, route: '#/speak' });
  tasks.push({ id: 'write', title: phase.n === 1 ? 'Writing: ten letters' : 'Writing: dictation', detail: phase.n === 1 ? 'Stroke order, checked stroke by stroke' : 'Hear a word, write it', minutes: 8, route: phase.n === 1 ? '#/write/letters' : '#/write/dictation' });
  if (phase.n >= 2) {
    tasks.push({ id: 'sentences', title: 'Build five sentences', detail: 'Word order, particles, endings', minutes: 8, route: '#/sentences' });
    tasks.push({ id: 'topik', title: 'TOPIK: practise six questions', detail: 'Listening and reading in exam format', minutes: 10, route: '#/topik/practice' });
  }
  if (phase.n === 3) tasks.push({ id: 'mock', title: 'Mock test', detail: 'A timed listening and reading test', minutes: 100, route: '#/topik/mock' });
  if (phase.n >= 2) tasks.push({ id: 'numbers', title: 'Numbers: prices, times, dates', detail: 'They are in most listening questions', minutes: 6, route: '#/numbers' });

  // reviews count as done only while nothing is due right now
  for (const t of tasks) t.done = done(t.id) && !(t.id === 'review' && due > 0);
  return { phase, tasks, due, newWords: n };
}

export function streak(data, date = localDate()) {
  const active = (d) => { const x = data.days[d]; return x && (x.minutes >= 5 || x.reviews > 0 || Object.keys(x.tasks || {}).length > 0); };
  let n = 0;
  let d = new Date();
  if (!active(localDate(d))) d.setDate(d.getDate() - 1);
  while (active(localDate(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
