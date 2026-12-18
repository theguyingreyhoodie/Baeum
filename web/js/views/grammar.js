// Grammar: the TOPIK I patterns, each with its explanation, a live conjugation table, examples and
// a drill that mixes set questions with conjugations generated from the word list.
import { GRAMMAR, GROUPS, grammarById } from '../data/grammar.js';
import { VOCAB } from '../data/vocab.js';
import { conjugate, accepted, ENDINGS, classify, vowelHarmonyNote } from '../lib/conjugate.js';
import { sayBtn, sayWord, bindSay, pronLine } from '../lib/widgets.js';
import { koField } from '../lib/keyboard.js';
import * as speech from '../lib/speech.js';
import { esc, head, shuffle, sample, normKo } from '../lib/ui.js';

const SAMPLE = { v: ['가다', '먹다', '하다', '듣다', '살다', '마시다'], a: ['크다', '작다', '덥다', '좋다', '다르다', '바쁘다'] };

export default {
  render(root, params, app) {
    if (params[0] && grammarById.has(params[0])) return detail(root, grammarById.get(params[0]), app, params[1] === 'drill');
    return list(root, app);
  },
};

function list(root, app) {
  const g = app.store.data.grammar;
  const practised = GRAMMAR.filter((x) => g[x.id]?.sessions).length;
  root.innerHTML = `<div class="page">
    ${head('Grammar', `${GRAMMAR.length} TOPIK I patterns · ${practised} practised. Work down the list: it follows the order textbooks teach.`)}
    <div class="g12">${GROUPS.map((grp) => {
      const items = GRAMMAR.filter((x) => x.group === grp);
      return `<section class="panel s6"><div class="panel-head"><h2 class="section">${esc(grp)}</h2><span class="meta num">${items.filter((x) => g[x.id]?.sessions).length} of ${items.length}</span></div>
        <div class="rows">${items.map((x) => {
          const s = g[x.id];
          const acc = s && s.total ? Math.round((s.right / s.total) * 100) : null;
          return `<a class="row" href="#/grammar/${x.id}" style="min-height:54px"><span class="grow"><span class="row-title" lang="ko">${esc(x.ko)}</span><span class="row-sub" style="display:block">${esc(x.en)}</span></span>
            ${acc == null ? '' : `<span class="pill ${acc >= 80 ? 'pos' : acc < 60 ? 'neg' : ''} num">${acc}%</span>`}</a>`;
        }).join('')}</div></section>`;
    }).join('')}</div></div>`;
}

function table(g) {
  if (!g.ending || !ENDINGS[g.ending]) return '';
  const e = ENDINGS[g.ending];
  // six examples, one row: five verbs and an adjective when the ending takes both
  const words = e.verb && e.adj ? [...SAMPLE.v.slice(0, 5), '덥다'] : e.verb ? SAMPLE.v : SAMPLE.a;
  const cells = words.map((w) => {
    const pos = SAMPLE.a.includes(w) ? 'a' : 'v';
    let out = '';
    try { out = conjugate(w, g.ending, pos); } catch { out = '—'; }
    const said = pronLine(out, { rr: false });
    return `<div class="row" style="flex-direction:column;align-items:flex-start;gap:2px;min-height:84px" title="${esc(vowelHarmonyNote(w, pos))}"><span class="small muted" lang="ko">${esc(w)}</span><span class="ko-sm" lang="ko" style="font-weight:600">${esc(out)}</span><span class="small">${said || '&nbsp;'}</span></div>`;
  }).join('');
  return `<section class="panel s12"><div class="panel-head"><h2 class="section">How it attaches</h2><span class="meta" lang="ko">${esc(e.label)} · hover a word for why</span></div>
    <div class="six">${cells}</div></section>`;
}

function detail(root, g, app, startDrill) {
  const s = app.store.data.grammar[g.id];
  root.innerHTML = `<div class="page">
    ${head(`<span lang="ko">${esc(g.ko)}</span>`, `${esc(g.en)} · ${esc(g.group)}${s?.total ? ` · ${s.right} of ${s.total} right so far` : ''}`, `<a class="btn ghost" href="#/grammar">All grammar</a><button class="btn primary" data-act="drill">Practise</button>`)}
    <div id="body"><div class="g12">
      <section class="panel s12"><div class="g12" style="align-items:start">
        <div class="s7"><div class="panel-head"><h2 class="section">What it does</h2></div>
          <p class="prose">${esc(g.summary)}</p>
          ${g.points?.length ? `<ul class="prose" style="padding-left:18px;margin:12px 0 0">${g.points.map((p) => `<li style="margin-top:6px">${esc(p)}</li>`).join('')}</ul>` : ''}</div>
        <div class="s5"><div class="panel-head"><h2 class="section">Form</h2></div>
          <div class="rows">${g.form.map(([when, form, ex]) => `<div class="row" style="min-height:52px"><span class="grow"><span class="row-sub" style="display:block;margin:0">${esc(when)}</span><span class="row-title" lang="ko">${esc(form)}</span></span>${ex ? `<span class="ko-sm muted" lang="ko" style="text-align:right">${esc(ex)}</span>` : ''}</div>`).join('')}</div></div>
      </div></section>
      <section class="panel s12"><div class="panel-head"><h2 class="section">Examples</h2><span class="meta">Listen, then say them aloud</span></div>
        <div class="rows">${g.examples.map(([ko, en]) => `<div class="row">${sayWord(ko, { ghost: true })}<span class="grow"><span class="ko-sm" lang="ko" style="display:block">${esc(ko)}</span><span class="row-sub" style="display:block">${esc(en)}${pronLine(ko, { rr: false }) ? ' · ' + pronLine(ko, { rr: false }) : ''}</span></span></div>`).join('')}</div></section>
      ${table(g)}
    </div></div></div>`;
  const offSay = bindSay(root);
  let cleanupDrill = null;
  const go = () => { cleanupDrill = drill(root.querySelector('#body'), g, app); };
  root.querySelector('[data-act="drill"]').onclick = go;
  if (startDrill) go();
  return () => { offSay(); cleanupDrill?.(); speech.stop(); };
}

// Build the drill: the point's own items plus generated conjugations.
function buildItems(g, store) {
  const items = g.drill.map((d) => (d.c ? { type: 'choice', q: d.c[0], opts: d.c[1], a: d.c[2], en: d.c[3] } : { type: 'conj', q: d.k[0], word: d.k[1], ending: d.k[2], en: d.k[3], pos: d.k[4] || 'v' }));
  if (g.gen && g.ending) {
    const e = ENDINGS[g.ending];
    const met = (w) => !!store.data.cards[w.id];
    let pool = VOCAB.filter((w) => (w.pos === 'v' || w.pos === 'a') && !w.ko.includes(' '));
    if (g.gen.pos === 'irr') pool = pool.filter((w) => !['regular', 'hada'].includes(classify(w.ko, w.pos, w.irr)));
    else pool = pool.filter((w) => (w.pos === 'v' ? e.verb : e.adj));
    pool = pool.filter((w) => !['있다', '없다', '계시다', '드시다'].includes(w.ko) || g.gen.pos === 'a');
    const known = pool.filter(met);
    const chosen = sample(known.length >= g.gen.count ? known : pool.filter((w) => w.level === 1 || met(w)), g.gen.count);
    for (const w of chosen) items.push({ type: 'conj', q: null, word: w.ko, ending: g.ending, en: w.en, pos: w.pos, irr: w.irr });
  }
  return shuffle(items).slice(0, 10);
}

function drill(body, g, app) {
  const store = app.store;
  const items = buildItems(g, store);
  let i = 0, right = 0, field = null;
  const rec = store.data.grammar[g.id] || (store.data.grammar[g.id] = { sessions: 0, right: 0, total: 0, last: 0 });

  function show() {
    field?.destroy(); field = null;
    const it = items[i];
    if (!it) return finish();
    const e = it.type === 'conj' ? ENDINGS[it.ending] : null;
    const prompt = it.type === 'choice'
      ? `<p class="ko-md" lang="ko">${esc(it.q).replace('＿', '<span style="border-bottom:2px solid var(--text);padding:0 18px"></span>')}</p><p class="muted">${esc(it.en)}</p>`
      : it.q
        ? `<p class="ko-md" lang="ko">${esc(it.q).replace('＿', `<span style="border-bottom:2px solid var(--text);padding:0 18px"></span>`)}</p><p class="muted">${esc(it.en)}</p><p class="small">Use <b lang="ko">${esc(it.word)}</b> with <b lang="ko">${esc(e.label)}</b></p>`
        : `<p class="ko-lg" lang="ko">${esc(it.word)} <span class="muted">+</span> ${esc(e.label)}</p><p class="muted">${esc(it.en)} · ${esc(e.en)}</p>`;
    body.innerHTML = `<div class="stage">
      <div class="stage-top"><span lang="ko">${esc(g.ko)}</span><span class="num">${i + 1} of ${items.length}</span></div>
      <div class="stage-center">${prompt}</div>
      ${it.type === 'choice' ? `<div class="choices ${it.opts.length === 3 ? 'one' : ''}" style="${it.opts.length === 3 ? 'grid-template-columns:repeat(3,1fr)' : ''}">${it.opts.map((o, k) => `<button class="choice ko" data-k="${k}"><span class="n">${k + 1}</span><span lang="ko">${esc(o)}</span></button>`).join('')}</div>` : '<div id="f"></div><div class="actions"><button class="btn primary" data-act="check">Check</button><button class="btn ghost" data-act="skip">Show the answer</button></div>'}
      <div id="fb" aria-live="polite"></div></div>`;
    if (it.type === 'choice') {
      body.querySelectorAll('[data-k]').forEach((b) => b.addEventListener('click', () => {
        const ok = +b.dataset.k === it.a;
        body.querySelectorAll('[data-k]').forEach((x) => { x.disabled = true; if (+x.dataset.k === it.a) x.classList.add('right'); });
        if (!ok) b.classList.add('wrong');
        const full = it.q.replace('＿', it.opts[it.a]);
        feedback(ok, full, ok ? '' : `The answer is <span class="ko-ans" lang="ko">${esc(it.opts[it.a])}</span>.`);
      }));
    } else {
      field = koField(body.querySelector('#f'), { onEnter: check, showKeyboard: store.data.settings.keyboard });
      field.focus();
      body.querySelector('[data-act="check"]').onclick = check;
      body.querySelector('[data-act="skip"]').onclick = () => check(true);
    }
    function check(giveUp = false) {
      const answers = accepted(it.word, it.ending, it.pos, it.irr);
      const v = giveUp === true ? '' : field.value;
      if (!v.trim() && giveUp !== true) { field.focus(); return; }
      const ok = answers.some((a) => normKo(a) === normKo(v));
      field.disable();
      const full = it.q ? it.q.replace('＿', answers[0]) : answers[0];
      feedback(ok, full, ok ? (normKo(answers[0]) !== normKo(v) ? `Also right. The usual form is <span class="ko-ans" lang="ko">${esc(answers[0])}</span>.` : '') : `${v ? `You wrote <span lang="ko">${esc(v)}</span>. ` : ''}The answer is <span class="ko-ans" lang="ko">${esc(answers[0])}</span>. <span class="small">${esc(vowelHarmonyNote(it.word, it.pos, it.irr))}</span>`);
    }
  }
  function feedback(ok, full, extra) {
    rec.total++; if (ok) { rec.right++; right++; }
    store.bump('grammar');
    if (!ok) store.mistake('grammar', g.id, `${g.ko}: ${full}`);
    store.save();
    body.querySelector('#fb').innerHTML = `<div class="feedback ${ok ? 'ok' : 'no'}">${ok ? 'Right. ' : ''}${extra}<div class="actions mt">${sayWord(full)}<span class="ko-sm" lang="ko">${esc(full)}</span><span class="small">${pronLine(full, { rr: false })}</span></div></div>
      <div class="actions end mt"><button class="btn primary" data-n>Next</button></div>`;
    speech.speak(full);
    const n = body.querySelector('[data-n]');
    n.onclick = () => { i++; show(); };
    n.focus();
  }
  function finish() {
    rec.sessions++; rec.last = Date.now();
    store.save();
    app.complete('grammar');
    body.innerHTML = `<div class="stage"><div class="stage-center" style="padding:28px 0;gap:14px"><p class="ko-lg" lang="ko">${right >= items.length * 0.8 ? '아주 좋아요' : '괜찮아요'}</p>
      <p class="lead">${right} of ${items.length} right on <span lang="ko">${esc(g.ko)}</span>.</p>
      <div class="actions center"><button class="btn primary" data-again>Practise again</button><a class="btn" href="#/grammar">All grammar</a><a class="btn" href="#/sentences">Build sentences</a></div></div></div>`;
    body.querySelector('[data-again]').onclick = () => { const c = drill(body, g, app); };
  }
  show();
  return () => { field?.destroy(); };
}
