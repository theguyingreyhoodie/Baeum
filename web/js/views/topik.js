// TOPIK I practice: questions in the exam's formats, by type with instant feedback, or as a timed
// mock test scored out of 200 like the real exam (Level 1 from 80, Level 2 from 140).
import { LISTENING, READING, L_TYPES, R_TYPES, questionById, shared } from '../data/topik.js';
import * as speech from '../lib/speech.js';
import { bindSay } from '../lib/widgets.js';
import { esc, head, shuffle, fmtDate, localDate, ICON, dialog } from '../lib/ui.js';

const NUMS = ['①', '②', '③', '④'];
const L_ORDER = Object.keys(L_TYPES), R_ORDER = Object.keys(R_TYPES);
const levelOf = (total) => (total >= 140 ? 'Level 2' : total >= 80 ? 'Level 1' : 'No level yet');

export default {
  render(root, params, app) {
    if (params[0] === 'mock') return runner(root, app, { mock: true });
    if (params[0] === 'practice') return runner(root, app, { mock: false });
    if (params[0] === 'type') return runner(root, app, { mock: false, section: params[1], type: params[2] });
    return overview(root, app);
  },
};

function stat(store, ids) {
  let right = 0, seen = 0;
  for (const id of ids) { const s = store.data.topik[id]; if (s) { seen++; if (s.lastRight) right++; } }
  return { right, seen };
}

function overview(root, app) {
  const store = app.store;
  const tests = store.data.tests;
  const last = tests[tests.length - 1];
  const typeRows = (section, TYPES, bank) => Object.entries(TYPES).map(([t, info]) => {
    const ids = bank.filter((q) => q.type === t).map((q) => q.id);
    const s = stat(store, ids);
    return `<a class="row" href="#/topik/type/${section}/${t}" style="min-height:54px"><span class="grow"><span class="row-title">${esc(info.en)}</span><span class="row-sub" style="display:block">Questions ${esc(info.n)} · ${ids.length} here</span></span>
      ${s.seen ? `<span class="small muted num">${s.right} of ${s.seen} right</span>` : '<span class="small muted">Not tried</span>'}</a>`;
  }).join('');
  root.innerHTML = `<div class="page">
    ${head('TOPIK I practice', `Listening: 30 questions in 40 minutes. Reading: 40 in 60. Level 1 starts at 80 of 200 points, Level 2 at 140.${last ? ` Your last mock: ${last.total} (${levelOf(last.total)}).` : ''}`,
      '<a class="btn" href="#/topik/practice">Practise six questions</a><a class="btn primary" href="#/topik/mock">Start a mock test</a>')}
    <div class="g12">
      <section class="panel s12"><div class="panel-head"><h2 class="section">Mock tests</h2><span class="meta">30 listening and 35 reading questions, scaled to 100 points each</span></div>
        ${tests.length ? `<div class="table-wrap" style="border:0;background:transparent;padding:0"><table class="data"><thead><tr><th>Date</th><th class="num">Listening</th><th class="num">Reading</th><th class="num">Total</th><th>Result</th></tr></thead><tbody>
          ${tests.slice().reverse().map((t) => `<tr><td>${esc(fmtDate(t.date))}</td><td class="num">${t.listening}<span class="muted"> /100</span></td><td class="num">${t.reading}<span class="muted"> /100</span></td><td class="num"><b>${t.total}</b><span class="muted"> /200</span></td><td><span class="pill ${t.total >= 140 ? 'pos' : t.total >= 80 ? 'accent' : ''}">${esc(levelOf(t.total))}</span></td></tr>`).join('')}
        </tbody></table></div>` : '<p class="empty">No mock test yet. Take the first one once Hangul is done: it shows where you stand and which question types cost you points.</p>'}</section>
      <section class="panel s6"><div class="panel-head"><h2 class="section">Listening · 듣기</h2><span class="meta">By question type</span></div><div class="rows">${typeRows('L', L_TYPES, LISTENING)}</div></section>
      <section class="panel s6"><div class="panel-head"><h2 class="section">Reading · 읽기</h2><span class="meta">By question type</span></div><div class="rows">${typeRows('R', R_TYPES, READING)}</div></section>
    </div></div>`;
}

// Group paired questions so they always travel together.
function groups(bank) {
  const out = [];
  const seen = new Set();
  for (const q of bank) {
    if (seen.has(q.id)) continue;
    if (q.group) { const g = bank.filter((x) => x.group === q.group); g.forEach((x) => seen.add(x.id)); out.push(g); }
    else { seen.add(q.id); out.push([q]); }
  }
  return out;
}
function pickMock() {
  const take = (bank, type, n) => shuffle(groups(bank.filter((q) => q.type === type))).slice(0, n).flat();
  const L = [...take(LISTENING, 'answer', 5), ...take(LISTENING, 'next', 3), ...take(LISTENING, 'where', 5), ...take(LISTENING, 'topic', 4), ...take(LISTENING, 'same', 6), ...take(LISTENING, 'main', 3), ...take(LISTENING, 'pair', 2)];
  const R = [...take(READING, 'topic', 5), ...take(READING, 'blank', 10), ...take(READING, 'notice', 4), ...take(READING, 'same', 4), ...take(READING, 'main', 3), ...take(READING, 'pair', 3), ...take(READING, 'order', 2), ...take(READING, 'insert', 1)];
  return { L, R };
}
function pickPractice(store, section, type) {
  let bank = [...(section !== 'R' ? LISTENING : []), ...(section !== 'L' ? READING : [])];
  if (type) bank = bank.filter((q) => q.type === type);
  const gs = groups(bank);
  const score = (g) => g.reduce((a, q) => { const s = store.data.topik[q.id]; return a + (!s ? 0 : s.lastRight ? 2 : 1); }, 0);
  return shuffle(gs).sort((a, b) => score(a) - score(b)).slice(0, type ? 8 : 5).flat().slice(0, type ? 10 : 6);
}

function questionHTML(q, { mock, chosen, revealed }) {
  const base = shared(q);
  const T = q.section === 'listening' ? L_TYPES[q.type] : R_TYPES[q.type];
  let material = '';
  if (q.section === 'listening') {
    material = `<div class="actions center">${mock ? '<span class="small muted" id="playing" aria-live="polite"></span>' : `<button class="btn" data-act="play">${ICON.play} Play</button>`}</div>
      ${revealed ? `<div class="panel script mt" lang="ko">${base.script.map(([who, t]) => `<p><b>${esc(who)}:</b>${esc(t)}</p>`).join('')}</div>` : ''}`;
  } else if (base.type === 'notice') {
    const t = base.text;
    material = `<div class="exam-card" lang="ko"><h3>${esc(t.title)}</h3>${t.rows ? `<dl>${t.rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : `<p>${esc(t.body)}</p>`}</div>`;
  } else if (base.type === 'order') {
    material = `<div class="exam-card" lang="ko">${base.text.map((l) => `<p>${esc(l)}</p>`).join('')}</div>`;
  } else {
    material = `<div class="exam-card passage" lang="ko">${esc(base.text)}</div>${q.insert ? `<p class="mt" lang="ko"><b>보기:</b> ${esc(q.insert)}</p>` : ''}`;
  }
  return `<p class="small muted" lang="ko">${esc(T.ko)}</p><p class="small muted">${esc(T.en)}</p>
    ${q.question ? `<p class="ko-sm" lang="ko" style="font-weight:600">${esc(q.question)}</p>` : ''}
    ${material}
    <div class="choices one" style="margin-top:4px">${q.options.map((o, k) => {
      const cls = revealed ? (k === q.answer ? 'right' : k === chosen ? 'wrong' : '') : '';
      return `<button class="choice ko ${cls}" data-k="${k}" aria-pressed="${chosen === k}" ${revealed ? 'disabled' : ''} style="${!revealed && chosen === k ? 'border-color:var(--text);outline:1px solid var(--text);outline-offset:-1px' : ''}"><span class="n">${NUMS[k]}</span><span lang="ko">${esc(o)}</span></button>`;
    }).join('')}</div>`;
}

function runner(root, app, { mock, section, type }) {
  const store = app.store;
  const offSay = bindSay(root);
  let qs, parts, part = 0, i = 0, answers = {}, timer = null, deadline = 0, played = new Set();
  if (mock) { const m = pickMock(); parts = [{ name: 'Listening', ko: '듣기', qs: m.L, minutes: 40 }, { name: 'Reading', ko: '읽기', qs: m.R, minutes: 52 }]; }
  else parts = [{ name: 'Practice', qs: pickPractice(store, section, type) }];
  qs = parts[0].qs;

  root.innerHTML = `<div class="page">${head(mock ? 'Mock test' : 'TOPIK practice', mock ? 'Each listening question plays twice, as in the exam. Answer as you go; you can move between questions within a part.' : 'Answer, then read why. Listening questions show their script after you answer.', `<span class="pill num" id="clock" ${mock ? '' : 'hidden'}></span><a class="btn ghost" href="#/topik">Leave</a>`)}<div id="body"></div></div>`;
  const body = root.querySelector('#body');

  function startPart() {
    qs = parts[part].qs; i = 0;
    if (mock) {
      deadline = Date.now() + parts[part].minutes * 60000;
      clearInterval(timer);
      timer = setInterval(tick, 1000); tick();
    }
    show();
  }
  function tick() {
    const left = Math.max(0, deadline - Date.now());
    const m = Math.floor(left / 60000), s = Math.floor((left % 60000) / 1000);
    const el = root.querySelector('#clock');
    if (el) el.textContent = `${parts[part].name} · ${m}:${String(s).padStart(2, '0')} left`;
    if (left <= 0) { clearInterval(timer); endPart(); }
  }

  function show() {
    speech.stop();
    const q = qs[i];
    const chosen = answers[q.id];
    const revealed = !mock && chosen != null;
    body.innerHTML = `<div class="g12">
      <div class="s9 stage">
        <div class="stage-top"><span>${esc(parts[part].name)}${parts[part].ko ? ` · <span lang="ko">${parts[part].ko}</span>` : ''}</span><span class="num">Question ${i + 1} of ${qs.length}</span></div>
        <div class="stack" style="gap:12px">${questionHTML(q, { mock, chosen, revealed })}</div>
        <div id="fb" aria-live="polite">${revealed ? explainHTML(q, chosen) : ''}</div>
        <div class="actions" style="justify-content:space-between">
          <button class="btn" data-act="prev" ${i === 0 ? 'disabled' : ''}>${ICON.prev} Previous</button>
          ${i + 1 < qs.length ? `<button class="btn ${!mock && chosen != null ? 'primary' : ''}" data-act="next">Next ${ICON.next}</button>` : `<button class="btn primary" data-act="end">${mock ? (part + 1 < parts.length ? `Finish ${parts[part].name.toLowerCase()}` : 'Finish and score') : 'Finish'}</button>`}
        </div>
      </div>
      <aside class="s3 panel top"><div class="panel-head"><h2 class="section">Questions</h2><span class="meta num">${Object.keys(answers).filter((id) => qs.some((x) => x.id === id)).length} answered</span></div>
        <div class="letters" style="grid-template-columns:repeat(auto-fill,minmax(38px,1fr))">${qs.map((x, k) => `<button class="letter" data-go="${k}" style="height:38px;${k === i ? 'border-color:var(--text);outline:1px solid var(--text);outline-offset:-1px' : ''}${answers[x.id] != null ? ';background:var(--active)' : ''}" aria-label="Question ${k + 1}${answers[x.id] != null ? ', answered' : ''}"><b style="font-size:14px;font-family:var(--font)" class="num">${k + 1}</b></button>`).join('')}</div></aside></div>`;
    body.querySelectorAll('[data-k]').forEach((b) => b.addEventListener('click', () => choose(q, +b.dataset.k)));
    body.querySelector('[data-act="prev"]').onclick = () => { i--; show(); };
    body.querySelector('[data-act="next"]')?.addEventListener('click', () => { i++; show(); });
    body.querySelector('[data-act="end"]')?.addEventListener('click', () => (mock ? confirmEnd() : finishPractice()));
    body.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => { i = +b.dataset.go; show(); }));
    body.querySelector('[data-act="play"]')?.addEventListener('click', () => playQ(q, 1));
    if (q.section === 'listening') {
      const base = shared(q);
      if (mock) {
        if (!played.has(base.id)) { played.add(base.id); playQ(q, 2); }
        else body.querySelector('#playing').textContent = 'Already played twice.';
      } else if (!revealed) playQ(q, 1);
    }
  }
  async function playQ(q, times) {
    const base = shared(q);
    const el = body.querySelector('#playing');
    if (el) el.innerHTML = '<span class="listening-dot" style="background:var(--accent)"></span> Playing…';
    const ok = await speech.speakScript(base.script, { times });
    if (ok && el && el.isConnected) el.textContent = times > 1 ? 'Played twice.' : '';
  }
  function choose(q, k) {
    if (!mock && answers[q.id] != null) return;
    answers[q.id] = k;
    if (!mock) {
      record(q, k === q.answer);
      store.bump(q.section === 'listening' ? 'listening' : 'reading');
      show();
    } else {
      body.querySelectorAll('[data-k]').forEach((b) => { const on = +b.dataset.k === k; b.setAttribute('aria-pressed', String(on)); b.style.borderColor = on ? 'var(--text)' : ''; b.style.outline = on ? '1px solid var(--text)' : ''; b.style.outlineOffset = '-1px'; });
      const cell = body.querySelector(`[data-go="${i}"]`); if (cell) cell.style.background = 'var(--active)';
    }
  }
  function record(q, ok) {
    const s = store.data.topik[q.id] || (store.data.topik[q.id] = { right: 0, wrong: 0 });
    ok ? s.right++ : s.wrong++;
    s.lastRight = ok; s.last = Date.now();
    if (!ok) store.mistake('topik', q.id, `${q.section === 'listening' ? 'Listening' : 'Reading'}: ${(q.section === 'listening' ? L_TYPES : R_TYPES)[q.type].en}`);
    store.save();
  }
  function explainHTML(q, chosen) {
    const ok = chosen === q.answer;
    return `<div class="feedback ${ok ? 'ok' : 'no'}">${ok ? 'Right.' : `The answer is ${NUMS[q.answer]}.`} ${esc(q.explain)}</div>`;
  }
  function confirmEnd() {
    const unanswered = qs.filter((q) => answers[q.id] == null).length;
    if (unanswered) {
      const d = dialog(`<p class="lead">${unanswered} ${unanswered === 1 ? 'question is' : 'questions are'} not answered. Finish ${esc(parts[part].name.toLowerCase())} anyway?</p><div class="actions end"><button class="btn" data-no>Keep going</button><button class="btn primary" data-yes>Finish</button></div>`);
      d.querySelector('[data-no]').onclick = () => d.close();
      d.querySelector('[data-yes]').onclick = () => { d.close(); endPart(); };
    } else endPart();
  }
  function endPart() {
    speech.stop();
    if (part + 1 < parts.length) {
      part++;
      body.innerHTML = `<div class="stage"><div class="stage-center" style="padding:28px 0;gap:14px"><p class="lead">Listening is done. Reading has ${parts[part].qs.length} questions and ${parts[part].minutes} minutes.</p><button class="btn primary" data-go-on>Start reading</button></div></div>`;
      clearInterval(timer);
      body.querySelector('[data-go-on]').onclick = startPart;
      return;
    }
    clearInterval(timer);
    results();
  }
  function results() {
    const [Lp, Rp] = parts;
    const correct = (p) => p.qs.filter((q) => answers[q.id] === q.answer).length;
    const lScore = Math.round((correct(Lp) / Lp.qs.length) * 100), rScore = Math.round((correct(Rp) / Rp.qs.length) * 100);
    const total = lScore + rScore;
    for (const p of parts) for (const q of p.qs) if (answers[q.id] != null) record(q, answers[q.id] === q.answer);
    store.data.tests.push({ date: localDate(), listening: lScore, reading: rScore, total, level: levelOf(total), n: [Lp.qs.length, Rp.qs.length] });
    store.save();
    app.complete('mock');
    root.querySelector('#clock').hidden = true;
    const byType = (p, TYPES) => Object.entries(TYPES).map(([t, info]) => {
      const list = p.qs.filter((q) => q.type === t);
      if (!list.length) return '';
      const ok = list.filter((q) => answers[q.id] === q.answer).length;
      return `<tr><td>${esc(info.en)}</td><td class="num">${ok}<span class="muted"> / ${list.length}</span></td></tr>`;
    }).join('');
    body.innerHTML = `<div class="g12">
      <div class="tile s3"><span class="tile-label">Total</span><span class="tile-value">${total}<span class="unit">/ 200</span></span><span class="tile-cap">${esc(levelOf(total))}${total < 140 ? ` · ${140 - total} points to Level 2` : ''}</span></div>
      <div class="tile s3"><span class="tile-label">Listening</span><span class="tile-value">${lScore}<span class="unit">/ 100</span></span><span class="tile-cap">${correct(Lp)} of ${Lp.qs.length} right</span></div>
      <div class="tile s3"><span class="tile-label">Reading</span><span class="tile-value">${rScore}<span class="unit">/ 100</span></span><span class="tile-cap">${correct(Rp)} of ${Rp.qs.length} right</span></div>
      <div class="tile s3"><span class="tile-label">Unanswered</span><span class="tile-value">${[...Lp.qs, ...Rp.qs].filter((q) => answers[q.id] == null).length}</span><span class="tile-cap">In the exam, always mark an answer</span></div>
      <section class="panel s6"><div class="panel-head"><h2 class="section">Listening by type</h2></div><table class="data"><tbody>${byType(Lp, L_TYPES)}</tbody></table></section>
      <section class="panel s6"><div class="panel-head"><h2 class="section">Reading by type</h2></div><table class="data"><tbody>${byType(Rp, R_TYPES)}</tbody></table></section>
      <section class="panel s12"><div class="panel-head"><h2 class="section">Review your answers</h2><span class="meta">Wrong ones first</span></div>
        <div class="rows">${[...Lp.qs, ...Rp.qs].sort((a, b) => (answers[a.id] === a.answer) - (answers[b.id] === b.answer)).map((q) => {
          const ok = answers[q.id] === q.answer;
          return `<button class="row" data-review="${q.id}"><span class="pill ${ok ? 'pos' : 'neg'}">${ok ? 'Right' : 'Wrong'}</span><span class="grow"><span class="row-title">${esc((q.section === 'listening' ? L_TYPES : R_TYPES)[q.type].en)}</span><span class="row-sub" style="display:block">You: ${answers[q.id] != null ? NUMS[answers[q.id]] : '—'} · Answer: ${NUMS[q.answer]} · ${esc(q.explain)}</span></span></button>`;
        }).join('')}</div></section></div>`;
    body.querySelectorAll('[data-review]').forEach((b) => b.addEventListener('click', () => {
      const q = questionById.get(b.dataset.review);
      const d = dialog(`<div class="stack" style="gap:12px">${questionHTML(q, { mock: false, chosen: answers[q.id], revealed: true })}${explainHTML(q, answers[q.id])}</div><div class="actions end">${q.section === 'listening' ? `<button class="btn" data-play>${ICON.play} Play</button>` : ''}<button class="btn" data-close>Close</button></div>`, { onClose: () => speech.stop() });
      d.querySelector('[data-close]').onclick = () => d.close();
      d.querySelector('[data-play]')?.addEventListener('click', () => speech.speakScript(shared(q).script));
    }));
  }
  function finishPractice() {
    const n = qs.length, ok = qs.filter((q) => answers[q.id] === q.answer).length;
    app.complete('topik');
    body.innerHTML = `<div class="stage"><div class="stage-center" style="padding:28px 0;gap:14px"><p class="ko-lg" lang="ko">수고했어요</p><p class="lead">${ok} of ${n} right.</p>
      <div class="actions center"><button class="btn primary" data-again>Six more</button><a class="btn" href="#/topik">All question types</a></div></div></div>`;
    body.querySelector('[data-again]').onclick = () => { parts = [{ name: 'Practice', qs: pickPractice(store, section, type) }]; answers = {}; startPart(); };
  }

  startPart();
  return () => { clearInterval(timer); offSay(); speech.stop(); };
}
