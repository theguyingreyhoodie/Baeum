// Small DOM helpers shared by every screen.

export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function shuffle(arr, rnd = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const sample = (arr, n) => shuffle(arr).slice(0, n);

export function localDate(d = new Date()) {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
export function parseDate(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
export function daysBetween(a, b) { return Math.round((parseDate(b) - parseDate(a)) / 86400000); }
export function addDays(s, n) { const d = parseDate(s); d.setDate(d.getDate() + n); return localDate(d); }
export const fmtNum = (n) => new Intl.NumberFormat('en-GB').format(n);
export function fmtDate(s, opts = { day: 'numeric', month: 'short', year: 'numeric' }) { return parseDate(s).toLocaleDateString('en-GB', opts); }
export function relDue(ms) {
  const diff = ms - Date.now();
  if (diff <= 0) return 'Due now';
  const min = Math.round(diff / 60000);
  if (min < 60) return `In ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `In ${h} h`;
  const d = Math.round(h / 24);
  return d === 1 ? 'Tomorrow' : `In ${d} days`;
}

// Icons: one outline set, 16px, 1.6 stroke.
const P = (d) => `<svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const ICON = {
  play: P('<path d="M5 3.5v9l7-4.5z" fill="currentColor" stroke="none"/>'),
  slow: P('<path d="M2.5 11.5c1.5 0 2-1 3-1s1.6 1 3 1 2-1 3-1 1.5 1 2 1"/><path d="M8 4v4l2 1.5"/>'),
  mic: P('<rect x="5.5" y="2" width="5" height="8" rx="2.5"/><path d="M3.5 8a4.5 4.5 0 0 0 9 0M8 12.5V14"/>'),
  stop: P('<rect x="4" y="4" width="8" height="8" rx="1.5" fill="currentColor" stroke="none"/>'),
  redo: P('<path d="M3 8a5 5 0 1 0 1.5-3.6M3 3v3h3"/>'),
  check: P('<path d="M3 8.5l3 3 7-7"/>'),
  x: P('<path d="M4 4l8 8M12 4l-8 8"/>'),
  next: P('<path d="M6 3.5L10.5 8 6 12.5"/>'),
  prev: P('<path d="M10 3.5L5.5 8 10 12.5"/>'),
  eye: P('<path d="M1.5 8s2.5-4.5 6.5-4.5S14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z"/><circle cx="8" cy="8" r="1.8"/>'),
  pen: P('<path d="M10.5 2.5l3 3-8 8H2.5v-3z"/>'),
  ear: P('<path d="M2 8h1.5M5 5v6M8 3v10M11 5.5v5M14 8h-0.5"/>'),
  keyboard: P('<rect x="1.5" y="4" width="13" height="8.5" rx="1.5"/><path d="M4 7h.01M6.5 7h.01M9 7h.01M11.5 7h.01M5 10h6"/>'),
};

// A colour token's value in the current theme (for canvases and charts, which take plain colours).
export const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

export function toast(msg, ms = 2200) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('show'), ms);
}

// A modal dialog built from HTML; returns the <dialog>. Closes on Escape and on the backdrop.
export function dialog(htmlContent, { onClose } = {}) {
  const d = document.createElement('dialog');
  d.innerHTML = `<div class="dialog-body">${htmlContent}</div>`;
  document.body.appendChild(d);
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  d.addEventListener('close', () => { onClose?.(); d.remove(); });
  d.showModal();
  return d;
}

// Head of a screen: h1, a grey line, actions on the right.
export function head(title, line, actions = '') {
  return `<div class="head"><div><h1 class="title">${title}</h1>${line ? `<p class="subtitle">${line}</p>` : ''}</div>${actions ? `<div class="head-actions">${actions}</div>` : ''}</div>`;
}

export function seg(name, options, value) {
  return `<div class="seg" role="group" aria-label="${esc(name)}">${options.map(([v, label]) => `<button type="button" data-seg="${esc(name)}" data-value="${esc(v)}" aria-pressed="${v === value}">${esc(label)}</button>`).join('')}</div>`;
}

// Normalise typed Korean for comparison: no spaces or punctuation.
export const normKo = (s) => String(s).normalize('NFC').replace(/[\s.,!?·~'"“”‘’]/g, '');
