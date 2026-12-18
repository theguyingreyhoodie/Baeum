// Baeum — app shell: routing, the sidebar, onboarding, the study timer.

import { store } from './lib/store.js';
import * as speech from './lib/speech.js';
import { dueCount } from './lib/srs.js';
import { toast, dialog, esc, localDate, addDays, fmtDate, daysBetween } from './lib/ui.js';

import today from './views/today.js';
import hangul from './views/hangul.js';
import write from './views/write.js';
import speak from './views/speak.js';
import words from './views/words.js';
import grammar from './views/grammar.js';
import sentences from './views/sentences.js';
import numbers from './views/numbers.js';
import topik from './views/topik.js';
import progress from './views/progress.js';
import settings from './views/settings.js';

const ROUTES = { today, hangul, write, speak, words, grammar, sentences, numbers, topik, progress, settings };
const TITLES = { today: 'Today', hangul: 'Hangul', write: 'Writing', speak: 'Pronunciation', words: 'Words', grammar: 'Grammar', sentences: 'Sentences', numbers: 'Numbers', topik: 'TOPIK practice', progress: 'Progress', settings: 'Settings' };

const view = document.getElementById('view');
const sidebar = document.getElementById('sidebar');
const menuBtn = document.getElementById('menu-btn');
let cleanup = null;

export const app = {
  store,
  go(hash) { if (location.hash === hash) route(); else location.hash = hash; },
  toast,
  complete(taskId) { store.task(taskId); },
  refreshNav,
  applyTheme: () => applyTheme(),
};

// Appearance: Settings' theme ('system' follows the Mac) as html[data-theme], also kept in
// localStorage so index.html can set it before the first paint. Only Progress draws its colours in
// script (the charts), so only it is drawn again; every other screen follows through the CSS tokens,
// and a drill in progress is never reset by the Mac switching to dark at sunset.
const darkQuery = matchMedia('(prefers-color-scheme: dark)');
function applyTheme() {
  const choice = store.data.settings.theme || 'system';
  const theme = choice === 'dark' || (choice !== 'light' && darkQuery.matches) ? 'dark' : 'light';
  try { localStorage.setItem('baeum.theme', choice); } catch {}
  if (document.documentElement.dataset.theme === theme) return;
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#131412' : '#ffffff');
  if (view.firstChild && parse().name === 'progress') route();
}

function parse() {
  const raw = location.hash.replace(/^#\/?/, '') || 'today';
  const [name, ...rest] = raw.split('/').map((p) => decodeURIComponent(p));
  return { name: ROUTES[name] ? name : 'today', rest };
}

function route() {
  try { cleanup?.(); } catch (e) { console.error(e); }
  cleanup = null;
  speech.stop();
  const { name, rest } = parse();
  for (const a of document.querySelectorAll('[data-route]')) {
    if (a.dataset.route === name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  document.getElementById('topbar-title').textContent = TITLES[name];
  document.title = `${TITLES[name]} · Baeum`;
  closeMenu();
  // Each screen gets a fresh container, so listeners a screen adds to it go away with it.
  const host = document.createElement('div');
  view.replaceChildren(host);
  try {
    cleanup = ROUTES[name].render(host, rest, app) || null;
  } catch (e) {
    console.error(e);
    host.innerHTML = `<div class="page"><div class="feedback no">This screen hit an error: ${esc(e.message)}. Your progress is safe. <a href="#/today">Back to Today</a></div></div>`;
  }
  view.focus({ preventScroll: true });
  window.scrollTo(0, 0);
  refreshNav();
}

function refreshNav() {
  const n = dueCount(store.data.cards);
  const badge = document.getElementById('due-count');
  badge.textContent = n > 0 ? String(n) : '';
  badge.setAttribute('aria-label', n > 0 ? `${n} words due` : '');
  const s = store.data.settings;
  const left = daysBetween(localDate(), s.examDate);
  document.getElementById('scope').textContent = `TOPIK I · ${left >= 0 ? `${left} days left` : 'exam passed'}`;
  const sync = document.getElementById('sync');
  sync.textContent = store.online ? (store.lastSaved ? 'Saved to disk' : 'Connected · saves to disk') : 'Offline · saved in this browser';
}

function openMenu() { sidebar.classList.add('open'); menuBtn.setAttribute('aria-expanded', 'true'); }
function closeMenu() { sidebar.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); }
menuBtn.addEventListener('click', () => (sidebar.classList.contains('open') ? closeMenu() : openMenu()));

// Minutes studied: a minute counts when the page is visible and you did something in it.
let lastInput = Date.now();
for (const ev of ['pointerdown', 'keydown', 'touchstart']) addEventListener(ev, () => { lastInput = Date.now(); }, { passive: true });
setInterval(() => {
  if (document.visibilityState === 'visible' && Date.now() - lastInput < 75000) { store.bump('minutes', 1); }
}, 60000);

function onboarding() {
  const s = store.data.settings;
  const d = dialog(`
    <h2 class="title" style="font-size:24px">Welcome to Baeum <span lang="ko">배움</span></h2>
    <p class="muted">Baeum plans your preparation for TOPIK I backwards from your exam date: Hangul and sounds first, then words and grammar every day, then mock tests in the last three weeks.</p>
    <div class="field"><label for="ob-date">When is your exam?</label><input class="input" type="date" id="ob-date" value="${esc(s.examDate)}" min="${addDays(localDate(), 7)}"><span class="help">Check the date on topik.go.kr. You can change it later in Settings.</span></div>
    <div class="field"><label for="ob-target">Your target</label><select class="input" id="ob-target"><option ${s.target === 'Level 1' ? 'selected' : ''}>Level 1</option><option ${s.target !== 'Level 1' ? 'selected' : ''}>Level 2</option></select><span class="help">Level 1 needs 80 of 200 points, Level 2 needs 140.</span></div>
    <div class="field"><label for="ob-goal">Minutes a day</label><input class="input" type="number" id="ob-goal" min="15" max="240" step="5" value="${s.goalMinutes}"></div>
    <div class="actions end"><button class="btn primary" id="ob-go">Start studying</button></div>`, { onClose: () => { if (!store.data.settings.onboarded) { store.data.settings.onboarded = true; store.save(); route(); } } });
  d.querySelector('#ob-go').addEventListener('click', () => {
    const date = d.querySelector('#ob-date').value;
    if (date) store.data.settings.examDate = date;
    store.data.settings.target = d.querySelector('#ob-target').value;
    store.data.settings.goalMinutes = Math.max(15, +d.querySelector('#ob-goal').value || 45);
    store.data.settings.startDate = localDate();
    store.data.settings.onboarded = true;
    store.save(true);
    d.close();
    toast(`Plan set: ${daysBetween(localDate(), store.data.settings.examDate)} days to ${fmtDate(store.data.settings.examDate)}`);
    route();
  });
}

// Voices. The server names the woman (Yuna Premium) and the man (Siri Voice 1; none means Yuna,
// lowered). They are set on first run and again whenever that pair changes, such as when a voice is
// downloaded; choices made in Settings in between are kept.
async function pickVoices(tries = 0) {
  try {
    const { ready, voices, roles } = await (await fetch('/api/voices')).json();
    if (!ready) { if (tries < 30) setTimeout(() => pickVoices(tries + 1), 2000); return; }
    if (!roles?.woman) return;
    const s = store.data.settings, pair = `${roles.woman}|${roles.man || 'lowered'}`;
    if (s.voiceSeen === pair) return;
    s.voice = roles.woman;
    s.maleVoice = roles.man || 'lowered';
    s.voiceSeen = pair;
    store.save();
    const label = (name) => voices.find((v) => v.name === name)?.label || name;
    toast(roles.man ? `Voices: ${label(roles.woman)} and ${label(roles.man)}` : `Voice: ${label(roles.woman)}`);
  } catch {}
}

async function boot() {
  await store.init();
  applyTheme();
  darkQuery.addEventListener('change', applyTheme);
  speech.useSettings(() => store.data.settings);
  store.on(() => refreshNav());
  addEventListener('hashchange', route);
  route();
  if (!store.data.settings.onboarded) onboarding();
  pickVoices();
  if (store.error) toast(store.error, 4000);
}
boot();
