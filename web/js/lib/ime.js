// A 2-beolsik (두벌식) Korean keyboard: the standard layout printed on Korean keyboards, typed on a
// QWERTY keyboard or on the on-screen keys. It composes blocks as macOS does: a final consonant
// moves to the next block when a vowel follows (닭 + ㅏ → 달가), and Backspace takes back one
// letter at a time while a block is being composed.

import { compose, decompose, CLUSTERS, VOWEL_PARTS } from './hangul.js';

export const KEYMAP = {
  q: 'ㅂ', w: 'ㅈ', e: 'ㄷ', r: 'ㄱ', t: 'ㅅ', y: 'ㅛ', u: 'ㅕ', i: 'ㅑ', o: 'ㅐ', p: 'ㅔ',
  a: 'ㅁ', s: 'ㄴ', d: 'ㅇ', f: 'ㄹ', g: 'ㅎ', h: 'ㅗ', j: 'ㅓ', k: 'ㅏ', l: 'ㅣ',
  z: 'ㅋ', x: 'ㅌ', c: 'ㅊ', v: 'ㅍ', b: 'ㅠ', n: 'ㅜ', m: 'ㅡ',
  Q: 'ㅃ', W: 'ㅉ', E: 'ㄸ', R: 'ㄲ', T: 'ㅆ', O: 'ㅒ', P: 'ㅖ',
};
export const KEY_ROWS = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
];

const VOWEL_KEYS = new Set(['ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅛ', 'ㅜ', 'ㅠ', 'ㅡ', 'ㅣ']);
const NOT_FINAL = new Set(['ㄸ', 'ㅃ', 'ㅉ']);
const COMBINE_V = {};
for (const [v, [a, b]] of Object.entries(VOWEL_PARTS)) COMBINE_V[a + b] = v;
const COMBINE_T = {};
for (const [t, [a, b]] of Object.entries(CLUSTERS)) COMBINE_T[a + b] = t;

export const keyToJamo = (key) => KEYMAP[key] || KEYMAP[key.toLowerCase()] || null;

export class Composer {
  constructor() { this.cur = null; }
  get composing() { return !!this.cur; }
  text() {
    const c = this.cur;
    if (!c) return '';
    if (c.l && c.v) return compose(c.l, c.v, c.t || '');
    return c.l || c.v || '';
  }
  // Feed one letter; returns the text that is now final, and the block still being composed.
  input(j) {
    const isV = VOWEL_KEYS.has(j);
    const c = this.cur;
    let commit = '';
    const fresh = () => { commit = this.text(); this.cur = { keys: [j], l: isV ? '' : j, v: isV ? j : '', t: '' }; };
    if (!c) { this.cur = { keys: [j], l: isV ? '' : j, v: isV ? j : '', t: '' }; return { commit, composing: this.text() }; }
    if (isV) {
      if (c.l && !c.v) { c.v = j; c.keys.push(j); }
      else if (c.v && !c.t) {
        const v = COMBINE_V[c.v + j];
        if (v) { c.v = v; c.keys.push(j); } else fresh();
      } else if (c.l && c.v && c.t) {
        // the final (or the second half of a cluster) starts the next block
        const parts = CLUSTERS[c.t];
        const moved = parts ? parts[1] : c.t;
        c.t = parts ? parts[0] : '';
        c.keys.pop();
        commit = this.text();
        this.cur = { keys: [moved, j], l: moved, v: j, t: '' };
      } else fresh();
    } else {
      if (c.l && c.v && !c.t && !NOT_FINAL.has(j)) { c.t = j; c.keys.push(j); }
      else if (c.l && c.v && c.t && COMBINE_T[c.t + j]) { c.t = COMBINE_T[c.t + j]; c.keys.push(j); }
      else fresh();
    }
    return { commit, composing: this.text() };
  }
  // Take back one letter of the block being composed. Returns false when nothing is composing.
  backspace() {
    if (!this.cur) return false;
    const keys = this.cur.keys.slice(0, -1);
    this.cur = null;
    if (!keys.length) return true;
    const replay = new Composer();
    for (const k of keys) replay.input(k);
    this.cur = replay.cur;
    return true;
  }
  flush() { const t = this.text(); this.cur = null; return t; }
}

// Type a whole key sequence (for tests and for the on-screen keyboard's demo): "dkssud" → 안녕
export function typeKeys(keys) {
  const comp = new Composer();
  let out = '';
  for (const k of keys) {
    if (k === '\b') {
      if (!comp.backspace()) out = out.slice(0, -1);
      continue;
    }
    const j = keyToJamo(k);
    if (!j) { out += comp.flush() + k; continue; }
    out += comp.input(j).commit;
  }
  return out + comp.flush();
}

// Attach the keyboard to an <input> or <textarea>. mode() says whether Korean is on.
// The system's own Korean input (if the person has one) is left alone: it sends Hangul or "Process".
export function attachIME(el, { mode = () => true, onToggle } = {}) {
  const comp = new Composer();
  let start = 0, len = 0;
  const commitAll = () => { comp.flush(); len = 0; };
  const write = (commit, composing) => {
    const v = el.value;
    const before = v.slice(0, start), after = v.slice(start + len);
    el.value = before + commit + composing + after;
    start = before.length + commit.length;
    len = composing.length;
    const caret = start + len;
    el.setSelectionRange(caret, caret);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  };
  const feed = (j) => {
    if (!comp.composing) {
      const s = el.selectionStart ?? el.value.length, e = el.selectionEnd ?? s;
      if (e > s) el.value = el.value.slice(0, s) + el.value.slice(e);
      start = s; len = 0;
    }
    const { commit, composing } = comp.input(j);
    write(commit, composing);
  };
  const onKey = (ev) => {
    if (ev.isComposing || ev.key === 'Process') return;
    if (ev.key === ' ' && ev.shiftKey) { ev.preventDefault(); commitAll(); onToggle?.(); return; }
    if (!mode()) return;
    if (ev.metaKey || ev.ctrlKey || ev.altKey) { commitAll(); return; }
    if (ev.key === 'Backspace' && comp.composing) {
      ev.preventDefault();
      comp.backspace();
      write('', comp.text());
      return;
    }
    const j = ev.key.length === 1 ? keyToJamo(ev.key) : null;
    if (j) { ev.preventDefault(); feed(j); return; }
    commitAll();
  };
  el.addEventListener('keydown', onKey);
  el.addEventListener('mousedown', commitAll);
  el.addEventListener('blur', commitAll);
  return {
    press(j) { if (j === '\b') { if (comp.composing) { comp.backspace(); write('', comp.text()); } else { const s = el.selectionStart; if (s > 0) { el.value = el.value.slice(0, s - 1) + el.value.slice(el.selectionEnd); el.setSelectionRange(s - 1, s - 1); el.dispatchEvent(new Event('input', { bubbles: true })); } } return; }
      if (j === ' ') { commitAll(); const s = el.selectionStart; el.value = el.value.slice(0, s) + ' ' + el.value.slice(el.selectionEnd); el.setSelectionRange(s + 1, s + 1); el.dispatchEvent(new Event('input', { bubbles: true })); return; }
      feed(j); },
    commit: commitAll,
    detach() { el.removeEventListener('keydown', onKey); el.removeEventListener('mousedown', commitAll); el.removeEventListener('blur', commitAll); },
  };
}

// For a jamo the person should type, the key that makes it ("ㅎ" → "g", "ㄲ" → "Shift + r").
export function keyFor(j) {
  for (const [k, v] of Object.entries(KEYMAP)) if (v === j) return k === k.toUpperCase() && k !== k.toLowerCase() ? 'Shift + ' + k.toLowerCase() : k;
  return null;
}

export { decompose };
