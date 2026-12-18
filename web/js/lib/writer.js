// The writing box: shows a syllable's strokes, animates the stroke order, and checks each stroke the
// learner draws (mouse, trackpad, finger or pencil). Modes:
//   demo   – watch the strokes drawn in order, numbered
//   trace  – the character is shown faintly; write over it
//   recall – an empty box; write from memory (a hint appears after two misses on a stroke)

import { syllableStrokes, jamoStrokes, judge, toPath, length } from './strokes.js';
import { isSyllable } from './hangul.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, parent) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); parent?.appendChild(n); return n; };

export function strokesFor(ch) { return isSyllable(ch) ? syllableStrokes(ch) : jamoStrokes(ch); }

// A static drawing of a character (used in charts, cards and buttons).
export function strokeSVG(ch, { cls = 'strokes', highlight = -1, size } = {}) {
  const { strokes } = strokesFor(ch);
  return `<svg class="${cls}" viewBox="0 0 100 100" ${size ? `width="${size}" height="${size}"` : ''} aria-hidden="true">${strokes.map((s, i) => `<path class="${i === highlight ? 'hl' : ''}" d="${toPath(s)}"/>`).join('')}</svg>`;
}

export function createWriter(container, { char, mode = 'trace', leniency = 1, numbers = true, onStroke, onComplete, small = false } = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'writer' + (small ? ' small' : '');
  wrap.setAttribute('role', 'img');
  container.appendChild(wrap);
  const svg = el('svg', { viewBox: '0 0 100 100' }, wrap);
  const guide = el('g', { class: 'guide' }, svg);
  el('rect', { x: 3, y: 3, width: 94, height: 94, rx: 4 }, guide);
  el('line', { x1: 50, y1: 3, x2: 50, y2: 97 }, guide);
  el('line', { x1: 3, y1: 50, x2: 97, y2: 50 }, guide);
  const ghost = el('g', { class: 'ghost' }, svg);
  const done = el('g', { class: 'done' }, svg);
  const hint = el('g', { class: 'hint' }, svg);
  const marks = el('g', {}, svg);
  const inkLayer = el('g', {}, svg);

  let state, anims = [];
  const api = { el: wrap, setChar, setMode, animate, hint: showHint, reset, destroy, get stats() { return state && { ...state.stats }; } };

  function setChar(ch) {
    const data = strokesFor(ch);
    state = {
      ch, data, candidates: [data.strokes, ...data.alts], idx: 0, misses: 0,
      stats: { strokes: data.strokes.length, mistakes: 0, hints: 0, orderErrors: 0, done: false },
    };
    wrap.setAttribute('aria-label', `Writing box for ${ch}, ${data.strokes.length} strokes`);
    render();
  }
  function setMode(m) { mode = m; render(); }

  function clear(g) { while (g.firstChild) g.removeChild(g.firstChild); }
  function render() {
    stopAnims();
    clear(ghost); clear(done); clear(hint); clear(marks); clear(inkLayer);
    const { strokes } = state.data;
    if (mode === 'trace' || mode === 'demo-static') for (const s of strokes) el('path', { d: toPath(s) }, ghost);
    const cand = state.candidates[0];
    for (let i = 0; i < state.idx; i++) el('path', { d: toPath(cand[i]) }, done);
    if (mode === 'trace') drawNextMarker();
  }
  function drawNextMarker() {
    clear(marks);
    const s = state.candidates[0][state.idx];
    if (!s || mode !== 'trace') return;
    el('circle', { class: 'start-dot', cx: s[0][0], cy: s[0][1], r: 2.4 }, marks);
    if (numbers) {
      const t = el('text', { class: 'num', x: s[0][0] + 3, y: s[0][1] - 2.5 }, marks);
      t.textContent = String(state.idx + 1);
    }
  }

  function stopAnims() { for (const a of anims) a.cancel?.(); anims = []; }

  // Draw one stroke progressively; resolves when done.
  function drawStroke(g, pts, duration) {
    const p = el('path', { d: toPath(pts) }, g);
    const L = Math.max(1, length(pts));
    p.style.strokeDasharray = `${L} ${L}`;
    p.style.strokeDashoffset = `${L}`;
    const a = p.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration, easing: 'cubic-bezier(.4,.1,.3,1)', fill: 'forwards' });
    anims.push(a);
    return a.finished.then(() => p).catch(() => p);
  }

  // Stroke-order demonstration, numbered, then leaves the character drawn.
  async function animate({ speed = 1 } = {}) {
    stopAnims();
    clear(done); clear(hint); clear(marks); clear(inkLayer);
    const strokes = state.data.strokes;
    for (let i = 0; i < strokes.length; i++) {
      const s = strokes[i];
      if (numbers) { const t = el('text', { class: 'num', x: s[0][0] + 3, y: s[0][1] - 2.5 }, marks); t.textContent = String(i + 1); }
      await drawStroke(done, s, Math.min(900, 260 + length(s) * 7) / speed);
      await new Promise((r) => setTimeout(r, 120 / speed));
    }
    setTimeout(() => { if (mode !== 'demo') { clear(done); clear(marks); render(); } }, 900);
  }

  function showHint() {
    const s = state.candidates[0][state.idx];
    if (!s) return;
    state.stats.hints++;
    clear(hint);
    drawStroke(hint, s, Math.min(800, 250 + length(s) * 6)).then(() => setTimeout(() => clear(hint), 700));
  }

  function reset() { setChar(state.ch); }

  // ---- input
  let drawing = null;
  const toLocal = (e) => {
    const r = svg.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100];
  };
  function down(e) {
    if (mode === 'demo' || !state || state.stats.done) return;
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    svg.setPointerCapture(e.pointerId);
    drawing = { id: e.pointerId, pts: [toLocal(e)], path: el('path', { class: 'ink' }, inkLayer) };
  }
  function move(e) {
    if (!drawing || e.pointerId !== drawing.id) return;
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ev of evs) drawing.pts.push(toLocal(ev));
    drawing.path.setAttribute('d', toPath(drawing.pts));
  }
  function up(e) {
    if (!drawing || e.pointerId !== drawing.id) return;
    const { pts, path } = drawing;
    drawing = null;
    if (length(pts) < 1.5) { path.remove(); return; }
    check(pts, path);
  }

  function check(pts, path) {
    const i = state.idx;
    // keep every accepted stroke order that still fits
    const fits = state.candidates.filter((c) => c[i] && judge(pts, c, i, leniency).ok);
    if (fits.length) {
      state.candidates = fits;
      path.remove();
      el('path', { d: toPath(fits[0][i]) }, done);
      state.idx++;
      state.misses = 0;
      onStroke?.({ ok: true, index: i, total: fits[0].length });
      if (state.idx >= fits[0].length) {
        state.stats.done = true;
        clear(marks);
        onComplete?.({ ...state.stats });
      } else drawNextMarker();
      return;
    }
    const verdict = judge(pts, state.candidates[0], i, leniency);
    state.stats.mistakes++;
    state.misses++;
    if (verdict.reason === 'order') state.stats.orderErrors++;
    path.classList.add('bad');
    setTimeout(() => { path.style.opacity = '0'; setTimeout(() => path.remove(), 600); }, 250);
    onStroke?.({ ok: false, index: i, reason: verdict.reason, other: verdict.other, total: state.candidates[0].length });
    if (state.misses >= 2) showHint();
  }

  svg.addEventListener('pointerdown', down);
  svg.addEventListener('pointermove', move);
  svg.addEventListener('pointerup', up);
  svg.addEventListener('pointercancel', up);

  function destroy() { stopAnims(); wrap.remove(); }

  setChar(char);
  if (mode === 'demo') animate();
  return api;
}

export const REASON_TEXT = {
  direction: 'Right place, wrong direction. Horizontal strokes go left → right, vertical ones top → bottom, and ㅇ turns anticlockwise from the top.',
  position: 'That stroke is in the wrong place. Watch where the next stroke starts.',
  shape: 'The shape is off. Try again, a little slower.',
  short: 'Too short — draw the whole stroke.',
  long: 'Too long — that may be two strokes. Lift the pen between strokes.',
  order: (n) => `That is stroke ${n}. Keep the order: write the stroke marked next first.`,
};
