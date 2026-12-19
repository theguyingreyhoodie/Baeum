// Hangul: twelve lessons from the six basic vowels to the sound-change rules, a chart of every letter,
// and a page per letter with its stroke order.
import { LESSONS, RULE_WORDS } from '../data/lessons.js';
import { LETTERS, compose, decompose, sampleSyllable, VOWEL_SET } from '../lib/hangul.js';
import { createWriter, strokeSVG, REASON_TEXT } from '../lib/writer.js';
import { sayBtn, sayWord, bindSay, pronLine, ruleChips } from '../lib/widgets.js';
import * as speech from '../lib/speech.js';
import { esc, head, shuffle, sample, localDate, ICON, toast } from '../lib/ui.js';
import { RULES } from '../lib/pronounce.js';

const CONS = ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅅ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ', 'ㄲ', 'ㄸ', 'ㅃ', 'ㅆ', 'ㅉ'];
const VOWS = ['ㅏ', 'ㅑ', 'ㅓ', 'ㅕ', 'ㅗ', 'ㅛ', 'ㅜ', 'ㅠ', 'ㅡ', 'ㅣ', 'ㅐ', 'ㅒ', 'ㅔ', 'ㅖ', 'ㅘ', 'ㅙ', 'ㅚ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅢ'];
const SERIES = { 'ㄱ': ['ㄱ', 'ㅋ', 'ㄲ'], 'ㄷ': ['ㄷ', 'ㅌ', 'ㄸ'], 'ㅂ': ['ㅂ', 'ㅍ', 'ㅃ'], 'ㅈ': ['ㅈ', 'ㅊ', 'ㅉ'], 'ㅅ': ['ㅅ', 'ㅆ'] };
const seriesOf = (c) => Object.values(SERIES).find((s) => s.includes(c)) || [c];

export function letterMastery(data, ch) {
  const m = data.letters[ch];
  if (!m) return 0;
  return (m.right || 0) >= 3 && (m.clean || 0) >= 1 ? 2 : 1;
}
function touchLetter(store, ch, patch) {
  const m = store.data.letters[ch] || (store.data.letters[ch] = { right: 0, wrong: 0, clean: 0, written: 0 });
  for (const k in patch) m[k] = (m[k] || 0) + patch[k];
  store.save();
}

export default {
  render(root, params, app) {
    if (params[0] === 'lesson') return lessonRunner(root, +params[1], app);
    if (params[0] === 'letter') return letterPage(root, params[1], app);
    return overview(root, app);
  },
};

function overview(root, app) {
  const data = app.store.data;
  const done = LESSONS.filter((l) => data.lessons[l.id]?.done).length;
  const solid = [...CONS, ...VOWS].filter((c) => letterMastery(data, c) === 2).length;
  const next = LESSONS.find((l) => !data.lessons[l.id]?.done);
  root.innerHTML = `<div class="page">
    ${head('Hangul', `${done} of ${LESSONS.length} lessons done · ${solid} of ${CONS.length + VOWS.length} letters solid (heard right three times and written cleanly)`, next ? `<a class="btn primary" href="#/hangul/lesson/${next.id}">Continue: lesson ${next.id}</a>` : '<a class="btn" href="#/write/letters">Practise writing</a>')}
    <div class="g12">
      <section class="panel s7" aria-labelledby="lessons-h">
        <div class="panel-head"><h2 class="section" id="lessons-h">Lessons</h2><span class="meta">About 15 minutes each</span></div>
        <div class="rows">${LESSONS.map((l) => {
          const st = data.lessons[l.id];
          return `<a class="row ${st?.done ? 'done' : ''}" href="#/hangul/lesson/${l.id}">
            <span class="ko-chip" lang="ko">${esc(l.letters.slice(0, 3).join('') || '같이')}</span>
            <span class="grow"><span class="row-title">${l.id}. ${esc(l.title)}</span><span class="row-sub" style="display:block" lang="ko">${esc(l.letters.length ? l.letters.join(' ') : l.ko)}</span></span>
            ${st?.done ? `<span class="pill pos">Done</span>` : l === next ? '<span class="pill">Next</span>' : ''}
          </a>`;
        }).join('')}</div>
      </section>
      <section class="panel s5" aria-labelledby="chart-h">
        <div class="panel-head"><h2 class="section" id="chart-h">Letters</h2><span class="meta">Open one for its stroke order</span></div>
        <p class="small muted" style="margin-bottom:10px">Consonants</p>
        <div class="letters">${CONS.map((c) => cell(data, c)).join('')}</div>
        <p class="small muted" style="margin:18px 0 10px">Vowels</p>
        <div class="letters">${VOWS.map((c) => cell(data, c)).join('')}</div>
        <p class="small muted" style="margin-top:16px"><span class="pill accent">Filled</span> solid · <span class="pill" style="background:var(--raised);border:1px solid var(--accent-mid)">Outlined</span> met · plain: not yet</p>
      </section>
    </div></div>`;
}
const cell = (data, c) => {
  const m = letterMastery(data, c);
  return `<a class="letter ${m ? 'm' + m : ''}" href="#/hangul/letter/${encodeURIComponent(c)}" aria-label="${c} ${esc(LETTERS[c].name)}"><b lang="ko">${c}</b><span>${esc(LETTERS[c].rr)}</span></a>`;
};

// ------------------------------------------------------------------ letter page
function letterPage(root, ch, app) {
  const info = LETTERS[ch];
  if (!info) { root.innerHTML = '<div class="page"><p>Unknown letter.</p></div>'; return; }
  const isV = VOWEL_SET.has(ch);
  const examples = isV ? ['ㅇ', 'ㄱ', 'ㄴ', 'ㅁ', 'ㅅ', 'ㅎ'].map((c) => compose(c, ch)) : ['ㅏ', 'ㅓ', 'ㅗ', 'ㅜ', 'ㅡ', 'ㅣ'].map((v) => compose(ch, v));
  const sample1 = sampleSyllable(ch);
  root.innerHTML = `<div class="page">
    ${head(`<span lang="ko">${ch}</span> · ${esc(info.name)}`, `${esc(info.kind === 'vowel' || info.kind === 'y-vowel' || info.kind === 'w-vowel' ? 'Vowel' : 'Consonant')} · sounds like ${esc(info.rr)}`, '<a class="btn ghost" href="#/hangul">All letters</a>')}
    <div class="g12">
      <div class="s5"><div id="w"></div>
        <div class="actions mt"><button class="btn" data-act="demo">${ICON.redo} Stroke order</button><button class="btn" data-act="trace">${ICON.pen} Trace it</button><button class="btn" data-act="recall">Write from memory</button></div>
        <p class="small muted mt" id="wmsg" aria-live="polite">Watch the order, then trace it and write it without help.</p></div>
      <div class="s7 stack">
        <section class="panel">
          <div class="panel-head"><h2 class="section">How it sounds</h2></div>
          <p class="prose">${esc(info.sound)}</p>
          <div class="actions mt">${sayBtn(sample1, { label: `Hear ${sample1}` })}<span class="ko-md" lang="ko">${sample1}</span><span class="muted">${esc(pronLine(sample1, { rr: true }).replace(/<[^>]+>/g, ''))}</span>
            <span style="width:16px"></span>${sayBtn(info.name, { label: `Hear the name ${info.name}` })}<span class="ko-sm" lang="ko">${esc(info.name)}</span><span class="small muted">its name</span></div>
        </section>
        <section class="panel">
          <div class="panel-head"><h2 class="section">In blocks</h2><span class="meta">Tap to hear</span></div>
          <div class="letters">${examples.map((s) => `<button class="letter" data-say="${s}" aria-label="Hear ${s}"><b lang="ko">${s}</b><span>${esc(pronLine(s, { rr: true }).replace(/<[^>]+>/g, ''))}</span></button>`).join('')}</div>
        </section>
        <section class="panel">
          <div class="panel-head"><h2 class="section">Example word</h2></div>
          <div class="actions">${sayWord(info.ex[0])}<span class="ko-md" lang="ko">${esc(info.ex[0])}</span><span>${pronLine(info.ex[0], { rr: true, syllables: true })}</span><span class="muted">${esc(info.ex[1])}</span></div>
        </section>
      </div>
    </div></div>`;
  const off = bindSay(root);
  const msg = root.querySelector('#wmsg');
  let w = createWriter(root.querySelector('#w'), { char: ch, mode: 'demo', leniency: app.store.data.settings.leniency, onStroke, onComplete });
  function onStroke(r) { msg.textContent = r.ok ? `Stroke ${r.index + 1} of ${r.total}` : typeof REASON_TEXT[r.reason] === 'function' ? REASON_TEXT[r.reason](r.other + 1) : REASON_TEXT[r.reason]; }
  function onComplete(st) {
    msg.textContent = st.mistakes ? `Done, with ${st.mistakes} ${st.mistakes === 1 ? 'miss' : 'misses'}. Try it once more from memory.` : 'Clean. Every stroke right first time.';
    touchLetter(app.store, ch, { written: 1, clean: st.mistakes === 0 && mode === 'recall' ? 1 : 0 });
    app.store.bump('writing');
  }
  let mode = 'demo';
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    mode = b.dataset.act;
    w.destroy();
    w = createWriter(root.querySelector('#w'), { char: ch, mode, leniency: app.store.data.settings.leniency, onStroke, onComplete });
    msg.textContent = mode === 'demo' ? 'Watch the order.' : mode === 'trace' ? 'Follow the faint strokes; the dot marks where the next one starts.' : 'Write it without help. After two misses on a stroke, a hint appears.';
  });
  return () => { off(); w.destroy(); speech.stop(); };
}

// ------------------------------------------------------------------ lesson runner
function lessonRunner(root, id, app) {
  const lesson = LESSONS.find((l) => l.id === id);
  if (!lesson) { root.innerHTML = '<div class="page"><p>No such lesson.</p></div>'; return; }
  const store = app.store;
  const prev = LESSONS.filter((l) => l.id < id).flatMap((l) => l.letters);
  const steps = lesson.letters.length && !lesson.batchim ? ['meet', 'listen', 'read', 'write', 'done'] : lesson.id === 12 ? ['meet', 'listen', 'read', 'done'] : ['meet', 'listen', 'read', 'write', 'done'];
  const stepNames = { meet: 'Meet', listen: 'Listen', read: 'Read', write: 'Write', done: 'Done' };
  const st = { step: 0, i: 0, listen: { right: 0, total: 0 }, read: { right: 0, total: 0 }, items: null };
  let writer = null;
  const offSay = bindSay(root);

  function frame(inner) {
    root.innerHTML = `<div class="page">
      ${head(`Lesson ${lesson.id}: ${esc(lesson.title)}`, `<span lang="ko">${esc(lesson.ko)}</span> · ${steps.map((s, k) => `<span style="${k === st.step ? 'color:var(--text);font-weight:600' : ''}">${stepNames[s]}</span>`).join(' → ')}`, '<a class="btn ghost" href="#/hangul">Leave lesson</a>')}
      ${inner}</div>`;
  }
  const next = () => { st.step++; st.i = 0; st.items = null; show(); };

  function show() {
    writer?.destroy(); writer = null;
    const s = steps[st.step];
    if (s === 'meet') return meet();
    if (s === 'listen') return listen();
    if (s === 'read') return read();
    if (s === 'write') return write();
    return finish();
  }

  // Step 1: each letter in turn (or the rules, in lesson 12)
  function meet() {
    if (!lesson.letters.length) {
      frame(`<div class="g12"><div class="s12 stage"><p class="lead">${esc(lesson.intro)}</p>
        <div class="rows">${Object.entries(RULE_WORDS).slice(0, 8).map(([id, list]) => `<div class="row"><span class="grow"><span class="row-title">${esc(RULES[id].name)} <span class="muted" lang="ko">${esc(RULES[id].ko)}</span></span><span class="row-sub" style="display:block">${esc(RULES[id].text)}</span></span>
          <span class="actions" style="flex:none">${list.slice(0, 2).map((w) => `${sayWord(w, { ghost: true })}<span lang="ko" class="ko-sm">${esc(w)}</span><span class="small">${pronLine(w, { rr: false })}</span>`).join('<span style="width:10px"></span>')}</span></div>`).join('')}</div>
        <div class="actions end"><button class="btn primary" data-go>Next: listen</button></div></div></div>`);
      root.querySelector('[data-go]').onclick = next;
      return;
    }
    const ch = lesson.letters[st.i];
    const info = LETTERS[ch];
    const syl = info.kind === 'cluster' ? info.ex[0] : lesson.batchim ? compose('ㄱ', 'ㅏ', ch) || sampleSyllable(ch) : sampleSyllable(ch);
    frame(`<div class="g12">
      <div class="s12 stage">
        ${st.i === 0 ? `<p class="lead">${esc(lesson.intro)}</p>` : ''}
        <div class="g12" style="align-items:center">
          <div class="s5"><div id="w"></div><div class="actions mt"><button class="btn small" data-replay>${ICON.redo} Replay strokes</button></div></div>
          <div class="s7 stack">
            <div><span class="ko-xl" lang="ko">${ch}</span> <span class="ko-md muted" lang="ko" style="margin-left:12px">${esc(info.name)}</span></div>
            <p class="prose">${esc(info.sound)}</p>
            <div class="actions">${sayBtn(syl, { big: true, label: `Hear ${syl}` })}<span class="ko-lg" lang="ko">${syl}</span><span class="rr">${esc(pronLine(syl, { rr: true }).replace(/<[^>]+>/g, ''))}</span></div>
            <div class="actions">${sayWord(info.ex[0])}<span class="ko-md" lang="ko">${esc(info.ex[0])}</span><span>${pronLine(info.ex[0], { rr: true, syllables: true })}</span><span class="muted">${esc(info.ex[1])}</span></div>
          </div>
        </div>
        <div class="actions end"><span class="small muted num">${st.i + 1} of ${lesson.letters.length}</span>
          ${st.i > 0 ? '<button class="btn" data-prev>Back</button>' : ''}
          <button class="btn primary" data-next>${st.i + 1 < lesson.letters.length ? 'Next letter' : 'Next: listen'}</button></div>
      </div></div>`);
    writer = createWriter(root.querySelector('#w'), { char: ch, mode: 'demo' });
    speech.speak(syl);
    touchLetter(store, ch, {});
    root.querySelector('[data-replay]').onclick = () => writer.animate();
    root.querySelector('[data-prev]')?.addEventListener('click', () => { st.i--; meet(); });
    root.querySelector('[data-next]').onclick = () => { if (st.i + 1 < lesson.letters.length) { st.i++; meet(); } else next(); };
  }

  // Step 2: hear a block or word, pick it
  function buildListen() {
    const items = [];
    if (lesson.batchim || !lesson.letters.length) {
      for (const [w] of shuffle(lesson.words).slice(0, 8)) {
        const others = sample(lesson.words.filter(([x]) => x !== w).map(([x]) => x), 3);
        items.push({ say: w, answer: w, options: shuffle([w, ...others]), letter: null });
      }
      return items;
    }
    const vowelsKnown = ['ㅏ', 'ㅓ', 'ㅗ', 'ㅜ', 'ㅡ', 'ㅣ'];
    for (let k = 0; k < 8; k++) {
      const ch = lesson.letters[k % lesson.letters.length];
      let target, opts;
      if (VOWEL_SET.has(ch)) {
        target = compose('ㅇ', ch);
        const pool = [...new Set([...lesson.letters, ...prev.filter((x) => VOWEL_SET.has(x))])].filter((x) => x !== ch);
        opts = [target, ...sample(pool, 3).map((v) => compose('ㅇ', v))];
      } else {
        const v = vowelsKnown[Math.floor(Math.random() * vowelsKnown.length)];
        target = compose(ch, v);
        const series = seriesOf(ch).filter((x) => x !== ch && (prev.includes(x) || lesson.letters.includes(x)));
        const pool = [...new Set([...series, ...lesson.letters.filter((x) => x !== ch), ...prev.filter((x) => !VOWEL_SET.has(x) && x !== ch)])];
        opts = [target, ...pool.slice(0, 6).sort(() => Math.random() - 0.5).slice(0, 3).map((c) => compose(c, v))];
      }
      items.push({ say: target, answer: target, options: shuffle([...new Set(opts)]), letter: ch });
    }
    return items;
  }
  function listen() {
    st.items ||= buildListen();
    const it = st.items[st.i];
    if (!it) return next();
    frame(`<div class="stage">
      <div class="stage-top"><span>Listen and choose what you hear</span><span class="num">${st.i + 1} of ${st.items.length}</span></div>
      <div class="stage-center">${sayBtn(it.say, { big: true, label: 'Play again' })}<span class="small muted">Play it as often as you like</span></div>
      <div class="choices ${it.options.length === 4 ? 'four' : ''}">${it.options.map((o) => `<button class="choice big" data-opt="${esc(o)}" lang="ko">${esc(o)}</button>`).join('')}</div>
      <div id="fb" aria-live="polite"></div></div>`);
    speech.speak(it.say);
    root.querySelectorAll('[data-opt]').forEach((b) => b.addEventListener('click', () => {
      const ok = b.dataset.opt === it.answer;
      root.querySelectorAll('[data-opt]').forEach((x) => { x.disabled = true; if (x.dataset.opt === it.answer) x.classList.add('right'); });
      if (!ok) b.classList.add('wrong');
      st.listen.total++; if (ok) st.listen.right++;
      if (it.letter) touchLetter(store, it.letter, ok ? { right: 1 } : { wrong: 1 });
      if (!ok) store.mistake('sound', it.answer, `Heard ${it.answer}, chose ${b.dataset.opt}`);
      root.querySelector('#fb').innerHTML = `<div class="feedback ${ok ? 'ok' : 'no'}">${ok ? 'Right.' : `It was <span class="ko-ans" lang="ko">${esc(it.answer)}</span>.`} ${pronLine(it.answer)}</div>
        <div class="actions end mt"><button class="btn primary" data-n>Next</button></div>`;
      root.querySelector('[data-n]').onclick = () => { st.i++; listen(); };
      root.querySelector('[data-n]').focus();
    }));
  }

  // Step 3: read words: see it, say it (or hear it), pick the meaning
  function read() {
    st.items ||= shuffle(lesson.words).slice(0, 8);
    const [w, en] = st.items[st.i] || [];
    if (!w) return next();
    const opts = shuffle([en, ...sample(lesson.words.filter(([x]) => x !== w).map(([, e]) => e), 3)]);
    frame(`<div class="stage">
      <div class="stage-top"><span>Read it aloud, then choose what it means</span><span class="num">${st.i + 1} of ${st.items.length}</span></div>
      <div class="stage-center"><span class="ko-xl" lang="ko">${esc(w)}</span>
        <div class="actions center">${sayWord(w, { label: 'Check by listening' })}<span class="small muted">Say it yourself first, then listen</span></div>
        <p class="small" id="pl" hidden>${pronLine(w, { rr: true, syllables: true })}</p></div>
      <div class="choices">${opts.map((o, k) => `<button class="choice" data-opt="${esc(o)}"><span class="n">${k + 1}</span>${esc(o)}</button>`).join('')}</div>
      <div id="fb" aria-live="polite"></div></div>`);
    root.querySelectorAll('[data-opt]').forEach((b) => b.addEventListener('click', () => {
      const ok = b.dataset.opt === en;
      root.querySelectorAll('[data-opt]').forEach((x) => { x.disabled = true; if (x.dataset.opt === en) x.classList.add('right'); });
      if (!ok) { b.classList.add('wrong'); store.mistake('word', w, en); }
      st.read.total++; if (ok) st.read.right++;
      root.querySelector('#pl').hidden = false;
      speech.speak(w);
      root.querySelector('#fb').innerHTML = `<div class="feedback ${ok ? 'ok' : 'no'}">${ok ? 'Right' : 'Not quite'}: <span lang="ko" class="ko-ans">${esc(w)}</span> means ${esc(en)}.</div>
        <div class="actions end mt"><button class="btn primary" data-n>Next</button></div>`;
      root.querySelector('[data-n]').onclick = () => { st.i++; read(); };
      root.querySelector('[data-n]').focus();
    }));
  }

  // Step 4: write each new letter (or the first block of three words), traced then from memory
  function write() {
    st.items ||= lesson.batchim ? lesson.words.slice(0, 4).map(([w]) => [...w].find((c) => decompose(c)?.t) || w[0]) : [...lesson.letters];
    const ch = st.items[Math.floor(st.i / 2)];
    if (!ch) return next();
    const mode = st.i % 2 === 0 ? 'trace' : 'recall';
    frame(`<div class="stage"><div class="stage-top"><span>${mode === 'trace' ? 'Trace it: follow the faint strokes' : 'Now from memory'}</span><span class="num">${Math.floor(st.i / 2) + 1} of ${st.items.length}</span></div>
      <div class="g12" style="align-items:start"><div class="s5"><div id="w"></div></div>
      <div class="s7 stack"><span class="ko-xl" lang="ko">${esc(ch)}</span><div class="actions">${sayBtn(VOWEL_SET.has(ch) || ch.length !== 1 || !LETTERS[ch] ? ch : sampleSyllable(ch))}<button class="btn" data-hint>Show the next stroke</button><button class="btn" data-skip>Skip</button></div>
        <p class="muted" id="wmsg" aria-live="polite">${mode === 'trace' ? 'The dot marks where the next stroke starts.' : 'After two misses on a stroke, a hint appears.'}</p></div></div></div>`);
    const msg = root.querySelector('#wmsg');
    writer = createWriter(root.querySelector('#w'), {
      char: ch, mode, leniency: store.data.settings.leniency,
      onStroke: (r) => { msg.textContent = r.ok ? `Stroke ${r.index + 1} of ${r.total}` : typeof REASON_TEXT[r.reason] === 'function' ? REASON_TEXT[r.reason](r.other + 1) : REASON_TEXT[r.reason]; },
      onComplete: (s) => {
        msg.textContent = s.mistakes ? `Done with ${s.mistakes} ${s.mistakes === 1 ? 'miss' : 'misses'}.` : 'Clean.';
        if (LETTERS[ch]) touchLetter(store, ch, { written: 1, clean: mode === 'recall' && !s.mistakes ? 1 : 0 });
        if (mode === 'recall' && s.mistakes) store.mistake('letter', ch, `Writing ${ch}: ${s.mistakes} misses`);
        store.bump('writing');
        setTimeout(() => { st.i++; write(); }, 900);
      },
    });
    root.querySelector('[data-hint]').onclick = () => writer.hint();
    root.querySelector('[data-skip]').onclick = () => { st.i++; write(); };
  }

  function finish() {
    const today = localDate();
    const was = store.data.lessons[id];
    store.data.lessons[id] = { done: true, doneOn: was?.doneOn || today, listen: `${st.listen.right}/${st.listen.total}`, read: `${st.read.right}/${st.read.total}` };
    store.save();
    app.complete('lesson');
    const nextL = LESSONS.find((l) => l.id > id && !store.data.lessons[l.id]?.done) || LESSONS.find((l) => !store.data.lessons[l.id]?.done);
    frame(`<div class="stage"><div class="stage-center" style="gap:16px;padding:24px 0">
      <p class="ko-lg" lang="ko">잘했어요!</p><p class="lead">Lesson ${id} is done. Listening ${st.listen.right} of ${st.listen.total}, reading ${st.read.right} of ${st.read.total}.</p>
      ${ruleChips(lesson.words[0][0])}
      <div class="actions center">${nextL ? `<a class="btn primary" href="#/hangul/lesson/${nextL.id}">Next: lesson ${nextL.id}</a>` : ''}<a class="btn" href="#/hangul">All lessons</a><a class="btn" href="#/today">Today</a></div></div></div>`);
    toast(`Lesson ${id} saved`);
  }

  show();
  return () => { offSay(); writer?.destroy(); speech.stop(); };
}
