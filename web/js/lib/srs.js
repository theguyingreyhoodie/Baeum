// Spaced repetition (an SM-2 variant with short learning steps). A card is one word.
// States: learn (new, stepping through minutes), review (days), relearn (after a lapse).

import { VOCAB } from '../data/vocab.js';

const MIN = 60 * 1000, DAY = 24 * 60 * MIN;
const LEARN_STEPS = [1 * MIN, 10 * MIN];
const RELEARN_STEP = 10 * MIN;
const MAX_IVL = 180;

const fuzz = (d) => (d < 3 ? d : Math.round(d * (0.95 + Math.random() * 0.1)));
const endOfDayish = (now) => now; // reviews are due from the same time of day

export function newCard(now = Date.now()) {
  return { s: 'learn', step: 0, due: now, ivl: 0, ease: 2.5, reps: 0, lapses: 0, seen: now, last: null };
}

// grade: 1 again, 2 hard, 3 good, 4 easy. Returns a new card object.
export function schedule(card, grade, now = Date.now()) {
  const c = { ...card, reps: card.reps + 1, last: now };
  if (c.s === 'learn' || c.s === 'relearn') {
    if (grade === 1) { c.step = 0; c.due = now + (c.s === 'learn' ? LEARN_STEPS[0] : RELEARN_STEP); return c; }
    if (grade === 4) { c.s = 'review'; c.ivl = c.ivl ? Math.max(c.ivl, 2) : 4; c.due = endOfDayish(now) + c.ivl * DAY; return c; }
    if (grade === 2) { c.due = now + (c.s === 'learn' ? LEARN_STEPS[Math.min(c.step, LEARN_STEPS.length - 1)] * 1.5 : RELEARN_STEP); return c; }
    // good
    if (c.s === 'learn' && c.step < LEARN_STEPS.length - 1) { c.step += 1; c.due = now + LEARN_STEPS[c.step]; return c; }
    c.s = 'review';
    c.ivl = c.ivl ? Math.max(1, c.ivl) : 1;
    c.due = endOfDayish(now) + c.ivl * DAY;
    return c;
  }
  // review
  if (grade === 1) {
    c.lapses += 1; c.ease = Math.max(1.3, c.ease - 0.2); c.s = 'relearn'; c.step = 0;
    c.ivl = Math.max(1, Math.round(c.ivl * 0.5)); c.due = now + RELEARN_STEP; return c;
  }
  if (grade === 2) { c.ease = Math.max(1.3, c.ease - 0.15); c.ivl = Math.min(MAX_IVL, Math.max(c.ivl + 1, Math.round(c.ivl * 1.2))); }
  else if (grade === 3) { c.ivl = Math.min(MAX_IVL, fuzz(Math.max(c.ivl + 1, Math.round(c.ivl * c.ease)))); }
  else { c.ease += 0.15; c.ivl = Math.min(MAX_IVL, fuzz(Math.max(c.ivl + 2, Math.round(c.ivl * c.ease * 1.3)))); }
  c.due = endOfDayish(now) + c.ivl * DAY;
  return c;
}

// What each button would do, for its label.
export function preview(card, now = Date.now()) {
  return [1, 2, 3, 4].map((g) => {
    const n = schedule(card, g, now);
    const ms = n.due - now;
    if (ms < 60 * MIN) return `${Math.max(1, Math.round(ms / MIN))} min`;
    if (ms < DAY) return `${Math.round(ms / (60 * MIN))} h`;
    const d = Math.round(ms / DAY);
    return d < 31 ? `${d} d` : `${(d / 30).toFixed(1)} mo`;
  });
}

export const isKnown = (c) => c && c.s === 'review' && c.ivl >= 7;
export const isLearning = (c) => c && !isKnown(c);

export function dueList(cards, now = Date.now()) {
  return Object.entries(cards).filter(([, c]) => c.due <= now).sort((a, b) => a[1].due - b[1].due).map(([id]) => id);
}
export function dueCount(cards, now = Date.now()) {
  let n = 0;
  for (const id in cards) if (cards[id].due <= now) n++;
  return n;
}
// Due by the end of today, for planning.
export function dueToday(cards, now = Date.now()) {
  const end = new Date(now); end.setHours(23, 59, 59, 999);
  let n = 0;
  for (const id in cards) if (cards[id].due <= end.getTime()) n++;
  return n;
}

// New words in teaching order: level 1 first, topics interleaved so one session mixes themes.
let _order = null;
export function teachingOrder() {
  if (_order) return _order;
  const out = [];
  for (const level of [1, 2, 3]) {
    const byTopic = new Map();
    for (const w of VOCAB.filter((x) => x.level === level)) {
      if (!byTopic.has(w.topic)) byTopic.set(w.topic, []);
      byTopic.get(w.topic).push(w);
    }
    const lists = [...byTopic.values()];
    let added = true;
    while (added) {
      added = false;
      for (const l of lists) {
        // two at a time from each topic keeps related words together
        for (let k = 0; k < 2 && l.length; k++) { out.push(l.shift()); added = true; }
      }
    }
  }
  _order = out;
  return out;
}

export function nextNew(cards, n) {
  const out = [];
  for (const w of teachingOrder()) {
    if (!cards[w.id]) out.push(w);
    if (out.length >= n) break;
  }
  return out;
}

export function counts(cards) {
  let known = 0, learning = 0;
  for (const id in cards) { if (isKnown(cards[id])) known++; else learning++; }
  return { known, learning, unseen: VOCAB.length - known - learning, total: VOCAB.length };
}
