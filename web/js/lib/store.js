// Progress: kept in ./userdata/progress.json by the local server, mirrored in localStorage so the
// app still works if it is opened without the server. Saves are batched (one PUT per second at most).

import { localDate, addDays } from './ui.js';

const KEY = 'baeum.progress.v1';
const listeners = new Set();

export function defaults() {
  const today = localDate();
  return {
    v: 1,
    created: today,
    settings: {
      examDate: addDays(today, 90), startDate: today, target: 'Level 2', newPerDay: 0, goalMinutes: 45,
      voice: 'Yuna', maleVoice: '', wordVoice: 'both', voiceSeen: '', rate: 170, theme: 'system', romanization: true, rrSyllables: true, keyboard: true, leniency: 1, name: '',
      onboarded: false,
    },
    cards: {}, letters: {}, lessons: {}, grammar: {}, sentences: {}, writing: {}, speech: {}, pairs: {},
    numbers: { right: 0, wrong: 0 }, topik: {}, tests: [], days: {}, mistakes: [],
  };
}

function merge(base, data) {
  const out = { ...base, ...data };
  out.settings = { ...base.settings, ...(data.settings || {}) };
  for (const k of Object.keys(base)) if (out[k] === undefined) out[k] = base[k];
  return out;
}

export const store = {
  data: defaults(),
  online: false,
  lastSaved: null,
  error: null,
  _timer: null,
  _pending: false,

  async init() {
    let local = null;
    try { local = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { local = null; }
    try {
      const r = await fetch('/api/progress', { cache: 'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const { progress } = await r.json();
      this.online = true;
      if (progress) this.data = merge(defaults(), progress);
      else if (local) { this.data = merge(defaults(), local); this.save(true); }
      else this.data = defaults();
    } catch (e) {
      this.online = false;
      this.error = 'Server not reachable — progress is kept in this browser only.';
      this.data = local ? merge(defaults(), local) : defaults();
    }
    this.emit();
  },

  save(now = false) {
    try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch {}
    this._pending = true;
    clearTimeout(this._timer);
    this._timer = setTimeout(() => this.flush(), now ? 0 : 900);
    this.emit();
  },

  async flush() {
    if (!this._pending) return;
    this._pending = false;
    try {
      const r = await fetch('/api/progress', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(this.data), keepalive: true });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      this.online = true; this.error = null; this.lastSaved = Date.now();
    } catch (e) {
      this.online = false;
      this.error = 'Not saved to disk (server offline). Kept in this browser.';
    }
    this.emit();
  },

  // Today's record (created on first use).
  day(date = localDate()) {
    const d = this.data.days[date] || (this.data.days[date] = {});
    for (const k of ['minutes', 'reviews', 'learned', 'correct', 'wrong', 'writing', 'speaking', 'grammar', 'sentences', 'listening', 'reading', 'numbers']) d[k] ??= 0;
    d.tasks ??= {};
    return d;
  },
  bump(field, n = 1) { this.day()[field] += n; this.save(); },
  task(id) { this.day().tasks[id] = true; this.save(); },

  // A short log of recent mistakes, for the "weak spots" list.
  mistake(kind, key, detail) {
    this.data.mistakes.unshift({ kind, key, detail, at: Date.now() });
    if (this.data.mistakes.length > 300) this.data.mistakes.length = 300;
    this.save();
  },

  replace(data) { this.data = merge(defaults(), data); this.save(true); },
  reset() { this.data = defaults(); this.data.settings.onboarded = true; this.save(true); },

  on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  emit() { for (const fn of listeners) fn(this); },
};

window.addEventListener('pagehide', () => store.flush());
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') store.flush(); });
