// Words: the TOPIK I list, spaced-repetition reviews and new words.
import { VOCAB, TOPICS, POS, byId } from '../data/vocab.js';
import { SENTENCES } from '../data/sentences.js';
import { GRAMMAR } from '../data/grammar.js';
import { newCard, schedule, preview, dueList, isKnown, nextNew, counts } from '../lib/srs.js';
import { newWordsPerDay } from '../lib/plan.js';
import { conjugate } from '../lib/conjugate.js';
import { sayBtn, sayWord, bindSay, pronLine } from '../lib/widgets.js';
import { koField } from '../lib/keyboard.js';
import * as speech from '../lib/speech.js';
import { esc, head, seg, shuffle, sample, relDue, fmtNum, normKo, dialog, ICON } from '../lib/ui.js';

const MIN = 60000;

export default {
  render(root, params, app) {
    if (params[0] === 'review') return session(root, app, 'review');
    if (params[0] === 'learn') return session(root, app, 'learn');
    return list(root, app, params);
  },
};

// Sentences and examples that use a word (matched on its stem).
function examplesFor(w) {
  const stem = w.pos === 'v' || w.pos === 'a' ? w.ko.replace(/다$/, '').replace(/하$/, '') : w.ko;
  if (stem.length < 1 || w.pos === 'x') return [];
  const pool = [...SENTENCES.map((s) => [s.ko, s.en]), ...GRAMMAR.flatMap((g) => g.examples)];
  const re = stem.length === 1 ? new RegExp(`(^|\\s)${stem}`) : null;
  return pool.filter(([ko]) => (re ? re.test(ko) : ko.includes(stem))).slice(0, 2);
}

function forms(w) {
  if ((w.pos !== 'v' && w.pos !== 'a') || w.ko.includes(' ')) return '';
  try {
    return `${conjugate(w.ko, 'present', w.pos, w.irr)} · ${conjugate(w.ko, 'past', w.pos, w.irr)} · ${conjugate(w.ko, 'mod-now', w.pos, w.irr)}`;
  } catch { return ''; }
}

export function wordCard(w, { full = true } = {}) {
  const ex = full ? examplesFor(w) : [];
  const f = forms(w);
  return `<div class="stack" style="gap:10px;align-items:center;text-align:center">
    <div class="actions center">${sayWord(w.ko, { big: true })}<span class="ko-xl" lang="ko" style="font-size:64px">${esc(w.ko)}</span></div>
    <p class="ko-sm">${pronLine(w.ko)}</p>
    <p class="prompt-en">${esc(w.en)}</p>
    <p class="small muted">${esc(POS[w.pos] || w.pos)} · ${esc(TOPICS[w.topic]?.en || '')}${w.irr ? ` · ${esc(w.irr)} irregular` : ''}</p>
    ${f ? `<p class="ko-sm" lang="ko">${esc(f)}</p>` : ''}
    ${ex.length ? `<div class="stack" style="gap:6px;margin-top:6px">${ex.map(([ko, en]) => `<p><span class="ko-sm" lang="ko">${esc(ko)}</span> ${sayWord(ko, { ghost: true })}<br><span class="small muted">${esc(en)}</span></p>`).join('')}</div>` : ''}
  </div>`;
}

// ------------------------------------------------------------------ list
function list(root, app, params) {
  const store = app.store;
  const cards = store.data.cards;
  const c = counts(cards);
  const due = dueList(cards).length;
  const n = newWordsPerDay(store.data);
  let topic = 'all', status = 'all', q = '', shown = 60;
  root.innerHTML = `<div class="page">
    ${head('Words', `${fmtNum(VOCAB.length)} TOPIK I words · ${c.known} known · ${c.learning} learning · ${c.unseen} not met yet`,
      `<a class="btn ${due ? 'primary' : ''}" href="#/words/review">${due ? `Review ${due} due` : 'Nothing due'}</a><a class="btn ${due ? '' : 'primary'}" href="#/words/learn">Learn ${n || 10} new</a>`)}
    <div class="actions" style="margin-bottom:16px">
      <label class="sr" for="wq">Search</label><input id="wq" class="input" placeholder="Search Korean or English" style="width:260px">
      <label class="sr" for="wt">Topic</label><select id="wt" class="input"><option value="all">All topics</option>${Object.entries(TOPICS).map(([k, t]) => `<option value="${k}">${esc(t.en)}</option>`).join('')}</select>
      ${seg('status', [['all', 'All'], ['new', 'Not met'], ['learning', 'Learning'], ['known', 'Known']], 'all')}
    </div>
    <div class="table-wrap"><table class="data"><thead><tr><th>Korean</th><th>Meaning</th><th class="hide-sm">Topic</th><th>Status</th><th class="num hide-sm">Next review</th></tr></thead><tbody id="tb"></tbody></table>
    <div class="actions center" style="padding:12px"><button class="btn small" id="more">Show more</button><span class="small muted" id="cnt"></span></div></div></div>`;
  const tb = root.querySelector('#tb');
  function rows() {
    const ql = q.trim().toLowerCase();
    const res = VOCAB.filter((w) => {
      if (topic !== 'all' && w.topic !== topic) return false;
      const card = cards[w.id];
      if (status === 'new' && card) return false;
      if (status === 'learning' && !(card && !isKnown(card))) return false;
      if (status === 'known' && !isKnown(card)) return false;
      if (ql && !w.ko.includes(ql) && !w.en.toLowerCase().includes(ql)) return false;
      return true;
    });
    tb.innerHTML = res.slice(0, shown).map((w) => {
      const card = cards[w.id];
      const st = !card ? '<span class="pill">Not met</span>' : isKnown(card) ? '<span class="pill pos">Known</span>' : '<span class="pill accent">Learning</span>';
      return `<tr class="click" data-id="${esc(w.id)}" tabindex="0"><td class="ko-cell" lang="ko">${esc(w.ko)}</td><td>${esc(w.en)}</td><td class="hide-sm muted">${esc(TOPICS[w.topic]?.en || '')}</td><td>${st}</td><td class="num hide-sm muted">${card ? esc(relDue(card.due)) : '—'}</td></tr>`;
    }).join('') || '<tr><td colspan="5" class="muted">No words match.</td></tr>';
    root.querySelector('#cnt').textContent = `Showing ${Math.min(shown, res.length)} of ${res.length}`;
    root.querySelector('#more').hidden = res.length <= shown;
  }
  rows();
  root.querySelector('#wq').addEventListener('input', (e) => { q = e.target.value; shown = 60; rows(); });
  root.querySelector('#wt').addEventListener('change', (e) => { topic = e.target.value; shown = 60; rows(); });
  root.querySelector('.seg').addEventListener('click', (e) => { const b = e.target.closest('[data-seg]'); if (!b) return; status = b.dataset.value; root.querySelectorAll('.seg button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); shown = 60; rows(); });
  root.querySelector('#more').addEventListener('click', () => { shown += 120; rows(); });
  const open = (id) => {
    const w = byId.get(id);
    const d = dialog(`${wordCard(w)}<div class="actions end"><button class="btn" data-close>Close</button></div>`);
    const off = bindSay(d);
    d.querySelector('[data-close]').onclick = () => { off(); d.close(); };
    speech.speak(w.ko);
  };
  tb.addEventListener('click', (e) => { const tr = e.target.closest('tr[data-id]'); if (tr) open(tr.dataset.id); });
  tb.addEventListener('keydown', (e) => { const tr = e.target.closest('tr[data-id]'); if (tr && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(tr.dataset.id); } });
}

// ------------------------------------------------------------------ review / learn session
function session(root, app, kind) {
  const store = app.store;
  const offSay = bindSay(root);
  let queue = [], i = 0, done = 0, right = 0, field = null, keyHandler = null;
  const learnAhead = Date.now() + 20 * MIN;

  if (kind === 'review') {
    queue = Object.entries(store.data.cards).filter(([, c]) => c.due <= Date.now() || ((c.s === 'learn' || c.s === 'relearn') && c.due <= learnAhead)).sort((a, b) => a[1].due - b[1].due).map(([id]) => id).filter((id) => byId.has(id));
  } else {
    queue = nextNew(store.data.cards, newWordsPerDay(store.data) || 10).map((w) => w.id);
  }

  root.innerHTML = `<div class="page">${head(kind === 'review' ? 'Review' : 'New words', kind === 'review' ? 'Say the meaning to yourself, then check. Be honest with the buttons: they decide when you see the word again.' : 'Meet each word, hear it, then check you remember its meaning.', '<a class="btn ghost" href="#/words">All words</a>')}<div id="body"></div></div>`;
  const body = root.querySelector('#body');

  function mode(card) {
    if (!card || card.s !== 'review' || card.ivl < 3) return 'recognise';
    return card.reps % 2 ? 'listen' : 'recall';
  }
  function bar() { return `<div class="bar" style="margin-bottom:16px" role="progressbar" aria-valuenow="${i}" aria-valuemax="${queue.length}" aria-label="Session progress"><i style="width:${queue.length ? Math.round((i / queue.length) * 100) : 0}%"></i></div>`; }

  function next() {
    field?.destroy(); field = null;
    if (i >= queue.length) return finish();
    const w = byId.get(queue[i]);
    if (kind === 'learn') return learnCard(w);
    const card = store.data.cards[w.id];
    const m = mode(card);
    body.innerHTML = `${bar()}<div class="stage" style="min-height:420px">
      <div class="stage-top"><span>${m === 'recall' ? 'Write it in Korean' : m === 'listen' ? 'What does it mean? Listen' : 'What does it mean?'}</span><span class="num">${i + 1} of ${queue.length}</span></div>
      <div class="stage-center" id="front">
        ${m === 'recognise' ? `<div class="actions center">${sayWord(w.ko)}<span class="ko-xl" lang="ko">${esc(w.ko)}</span></div>` : ''}
        ${m === 'listen' ? `<div class="actions center">${sayWord(w.ko, { big: true, label: 'Play again' })}</div><p class="small muted">Listen first. The word appears when you turn the card.</p>` : ''}
        ${m === 'recall' ? `<p class="prompt-en">${esc(w.en)}</p><p class="small muted">${esc(POS[w.pos] || '')}</p><div id="f" style="width:min(520px,100%)"></div>` : ''}
      </div>
      <div id="back"></div>
      <div class="actions center" id="acts">${m === 'recall' ? '<button class="btn primary" data-act="check">Check</button><button class="btn ghost" data-act="show">I don\'t know</button>' : '<button class="btn primary" data-act="show">Show the answer <kbd>Space</kbd></button>'}</div>
    </div>`;
    if (m !== 'recall') speech.speak(w.ko);
    if (m === 'recall') {
      field = koField(body.querySelector('#f'), { onEnter: () => reveal(w, card, true), showKeyboard: store.data.settings.keyboard });
      field.focus();
      body.querySelector('[data-act="check"]').onclick = () => reveal(w, card, true);
    }
    body.querySelector('[data-act="show"]').onclick = () => reveal(w, card, false);
    keyHandler = (e) => {
      if (e.target.closest('input')) return;
      if (e.code === 'Space' && body.querySelector('[data-act="show"]')) { e.preventDefault(); body.querySelector('[data-act="show"]').click(); }
      if (/^Digit[1-4]$/.test(e.code)) body.querySelector(`[data-grade="${e.code.slice(-1)}"]`)?.click();
    };
  }

  function reveal(w, card, typed) {
    let verdict = '';
    let suggest = 3;
    if (typed && field) {
      const ans = field.value;
      const ok = normKo(ans) === normKo(w.ko);
      verdict = ok ? `<div class="feedback ok">Right: <span class="ko-ans" lang="ko">${esc(w.ko)}</span></div>` : `<div class="feedback no">You wrote <span class="ko-ans" lang="ko">${esc(ans || '—')}</span>; it is <span class="ko-ans" lang="ko">${esc(w.ko)}</span>.</div>`;
      suggest = ok ? 3 : 1;
      field.disable();
    }
    body.querySelector('#front').innerHTML = '';
    body.querySelector('#back').innerHTML = `${verdict}${wordCard(w)}`;
    speech.speak(w.ko);
    const labels = preview(card);
    body.querySelector('#acts').innerHTML = [['1', 'Again'], ['2', 'Hard'], ['3', 'Good'], ['4', 'Easy']].map(([g, l]) => `<button class="btn ${+g === suggest ? 'primary' : ''}" data-grade="${g}">${l} <span class="small" style="opacity:.7">${labels[+g - 1]}</span></button>`).join('') + '<span class="kbd-hint">Keys 1–4</span>';
    body.querySelectorAll('[data-grade]').forEach((b) => b.addEventListener('click', () => grade(w, card, +b.dataset.grade)));
    body.querySelector(`[data-grade="${suggest}"]`).focus();
  }

  function grade(w, card, g) {
    store.data.cards[w.id] = schedule(card, g);
    store.bump('reviews');
    if (g >= 3) { right++; store.bump('correct'); } else { store.bump('wrong'); store.mistake('word', w.ko, `${w.ko} — ${w.en}`); }
    // a card that is still learning comes back later in this session
    const c2 = store.data.cards[w.id];
    if ((c2.s === 'learn' || c2.s === 'relearn') && c2.due <= Date.now() + 20 * MIN && queue.filter((x) => x === w.id).length < 3) queue.push(w.id);
    done++; i++;
    store.save();
    app.refreshNav();
    next();
  }

  // New word: show it whole, then a quick meaning check.
  function learnCard(w) {
    body.innerHTML = `${bar()}<div class="stage" style="min-height:420px"><div class="stage-top"><span>New word</span><span class="num">${i + 1} of ${queue.length}</span></div>
      ${wordCard(w)}<div class="actions center"><button class="btn primary" data-act="got">Got it, check me <kbd>Space</kbd></button></div></div>`;
    speech.speak(w.ko);
    body.querySelector('[data-act="got"]').onclick = () => quiz(w);
    keyHandler = (e) => { if (e.code === 'Space' && body.querySelector('[data-act="got"]')) { e.preventDefault(); quiz(w); } };
  }
  function quiz(w) {
    const pool = VOCAB.filter((x) => x.id !== w.id && x.topic === w.topic && x.en !== w.en);
    const opts = shuffle([w, ...sample(pool.length >= 3 ? pool : VOCAB.filter((x) => x.id !== w.id), 3)]);
    body.innerHTML = `${bar()}<div class="stage"><div class="stage-top"><span>What does it mean?</span><span class="num">${i + 1} of ${queue.length}</span></div>
      <div class="stage-center"><div class="actions center">${sayWord(w.ko)}<span class="ko-lg" lang="ko">${esc(w.ko)}</span></div></div>
      <div class="choices">${opts.map((o, k) => `<button class="choice" data-id="${esc(o.id)}"><span class="n">${k + 1}</span>${esc(o.en)}</button>`).join('')}</div><div id="fb"></div></div>`;
    keyHandler = (e) => { if (/^Digit[1-4]$/.test(e.code)) body.querySelectorAll('[data-id]')[+e.code.slice(-1) - 1]?.click(); };
    body.querySelectorAll('[data-id]').forEach((b) => b.addEventListener('click', () => {
      const ok = b.dataset.id === w.id;
      body.querySelectorAll('[data-id]').forEach((x) => { x.disabled = true; if (x.dataset.id === w.id) x.classList.add('right'); });
      if (!ok) b.classList.add('wrong');
      store.data.cards[w.id] = schedule(newCard(), ok ? 3 : 1);
      store.bump('learned');
      if (ok) right++;
      done++;
      store.save();
      body.querySelector('#fb').innerHTML = `<div class="actions end"><button class="btn primary" data-n>Next <kbd>Enter</kbd></button></div>`;
      const n = body.querySelector('[data-n]');
      n.onclick = () => { i++; next(); };
      n.focus();
    }));
  }

  function finish() {
    if (kind === 'learn' && done) app.complete('learn');
    if (kind === 'review' && done) app.complete('review');
    const stillDue = dueList(store.data.cards).length;
    body.innerHTML = `<div class="stage"><div class="stage-center" style="padding:28px 0;gap:14px">
      <p class="ko-lg" lang="ko">${done ? '잘했어요' : '할 게 없어요'}</p>
      <p class="lead">${done ? `${done} ${kind === 'learn' ? 'new words met' : 'reviews'}, ${right} right first time.` : kind === 'review' ? 'Nothing is due right now. New words come back for review a few minutes after you learn them.' : 'There are no new words left. Every word in the list has been met.'}</p>
      <div class="actions center">${stillDue ? `<a class="btn primary" href="#/words/review">Review ${stillDue} more</a>` : ''}${kind === 'learn' ? '<a class="btn" href="#/words/learn">Learn more</a>' : ''}<a class="btn" href="#/today">Today</a></div></div></div>`;
  }

  const onKey = (e) => keyHandler?.(e);
  document.addEventListener('keydown', onKey);
  next();
  return () => { document.removeEventListener('keydown', onKey); offSay(); field?.destroy(); speech.stop(); };
}
