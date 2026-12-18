// Writing: letters, common syllables, dictation (hear a word, write it), or any text you type.
// Every stroke is checked as it is drawn: place, direction, shape and order.
import { VOCAB } from '../data/vocab.js';
import { LESSONS } from '../data/lessons.js';
import { LETTERS, isSyllable, sampleSyllable, hangulOnly } from '../lib/hangul.js';
import { createWriter, REASON_TEXT, strokesFor } from '../lib/writer.js';
import { sayBtn, bindSay, pronLine } from '../lib/widgets.js';
import { koField } from '../lib/keyboard.js';
import * as speech from '../lib/speech.js';
import { esc, head, seg, shuffle, sample, ICON } from '../lib/ui.js';
import { letterMastery } from './hangul.js';

const BASIC = ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅅ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ', 'ㄲ', 'ㄸ', 'ㅃ', 'ㅆ', 'ㅉ', 'ㅏ', 'ㅑ', 'ㅓ', 'ㅕ', 'ㅗ', 'ㅛ', 'ㅜ', 'ㅠ', 'ㅡ', 'ㅣ', 'ㅐ', 'ㅒ', 'ㅔ', 'ㅖ', 'ㅘ', 'ㅙ', 'ㅚ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅢ'];

// Syllables ordered by how often they appear in the level 1 words.
function commonSyllables() {
  const freq = new Map();
  for (const w of VOCAB) if (w.level === 1) for (const ch of hangulOnly(w.ko)) freq.set(ch, (freq.get(ch) || 0) + 1);
  return [...freq.entries()].sort((a, b) => b[1] - a[1]).map(([ch]) => ch);
}

export default {
  render(root, params, app) {
    const store = app.store;
    const mode = ['letters', 'syllables', 'dictation', 'text'].includes(params[0]) ? params[0] : 'letters';
    let writer = null, queue = [], qi = 0, sub = 0, stats = { clean: 0, done: 0, mistakes: 0 }, field = null;
    const offSay = bindSay(root);
    const len = store.data.settings.leniency;

    function letterQueue() {
      const met = new Set(LESSONS.filter((l) => store.data.lessons[l.id]?.done).flatMap((l) => l.letters).filter((c) => BASIC.includes(c)));
      const pool = met.size >= 6 ? [...met] : BASIC.slice(0, 14).concat(['ㅏ', 'ㅓ', 'ㅗ', 'ㅜ', 'ㅡ', 'ㅣ']);
      // weakest first
      return shuffle(pool).sort((a, b) => letterMastery(store.data, a) - letterMastery(store.data, b)).slice(0, 10).map((c) => ({ ch: c, modes: letterMastery(store.data, c) === 2 ? ['recall'] : ['trace', 'recall'] }));
    }
    function syllableQueue() {
      const common = commonSyllables();
      const written = store.data.writing;
      return common.filter((c) => !(written[c]?.clean >= 2)).slice(0, 40).sort(() => Math.random() - 0.5).slice(0, 10).map((c) => ({ ch: c, modes: written[c] ? ['recall'] : ['trace', 'recall'] }));
    }
    function dictationQueue() {
      const met = Object.keys(store.data.cards);
      const pool = (met.length >= 8 ? VOCAB.filter((w) => store.data.cards[w.id]) : VOCAB.filter((w) => w.level === 1)).filter((w) => !w.ko.includes(' ') && hangulOnly(w.ko).length >= 1 && hangulOnly(w.ko).length <= 4 && w.pos !== 'x');
      return sample(pool, 5).map((w) => ({ word: w }));
    }

    root.innerHTML = `<div class="page">
      ${head('Writing', 'Each stroke is checked as you draw it: where it starts, which way it goes, its shape and its order.', seg('mode', [['letters', 'Letters'], ['syllables', 'Syllables'], ['dictation', 'Dictation'], ['text', 'Your own text']], mode))}
      <div id="body"></div></div>`;
    const body = root.querySelector('#body');
    root.querySelector('.seg').addEventListener('click', (e) => { const b = e.target.closest('[data-seg]'); if (b) app.go('#/write/' + b.dataset.value); });

    function start() {
      qi = 0; sub = 0; stats = { clean: 0, done: 0, mistakes: 0 };
      if (mode === 'letters') queue = letterQueue();
      else if (mode === 'syllables') queue = syllableQueue();
      else if (mode === 'dictation') queue = dictationQueue();
      if (mode === 'text') return textSetup();
      step();
    }

    function record(ch, st, recall) {
      const w = store.data.writing[ch] || (store.data.writing[ch] = { total: 0, clean: 0 });
      w.total++;
      if (recall && !st.mistakes) w.clean++;
      if (LETTERS[ch]) { const m = store.data.letters[ch] || (store.data.letters[ch] = { right: 0, wrong: 0, clean: 0, written: 0 }); m.written++; if (recall && !st.mistakes) m.clean++; }
      if (recall && st.mistakes >= 2) store.mistake('letter', ch, `Writing ${ch}: ${st.mistakes} misses`);
      stats.done++; stats.mistakes += st.mistakes; if (!st.mistakes) stats.clean++;
      store.bump('writing');
    }

    // Letters and syllables: one character at a time, traced then from memory.
    function step() {
      writer?.destroy(); writer = null;
      const item = queue[qi];
      if (!item) return summary();
      if (mode === 'dictation') return dictation(item);
      const m = item.modes[sub];
      const ch = item.ch;
      const say = isSyllable(ch) ? ch : sampleSyllable(ch);
      const n = strokesFor(ch).strokes.length;
      body.innerHTML = `<div class="g12" style="align-items:start">
        <div class="s5"><div id="w"></div></div>
        <div class="s7 stack">
          <div class="panel">
            <div class="panel-head"><h2 class="section">${m === 'trace' ? 'Trace it' : 'Write it from memory'}</h2><span class="meta num">${qi + 1} of ${queue.length}</span></div>
            <div class="actions"><span class="ko-xl" lang="ko">${esc(ch)}</span>
              <div class="stack" style="gap:6px;margin-left:8px">${LETTERS[ch] ? `<span class="ko-sm" lang="ko">${esc(LETTERS[ch].name)}</span><span class="rr">${esc(LETTERS[ch].rr)}</span>` : `<span class="small">${pronLine(ch, { rr: true })}</span>`}<span class="small muted">${n} ${n === 1 ? 'stroke' : 'strokes'}</span></div></div>
            <div class="actions mt">${sayBtn(say)}<button class="btn" data-act="demo">${ICON.redo} Show the order</button><button class="btn" data-act="hint">Next stroke</button><button class="btn ghost" data-act="skip">Skip</button></div>
            <p class="mt" id="wmsg" aria-live="polite">${m === 'trace' ? 'Follow the faint strokes. The dot marks where the next stroke starts.' : 'No guide this time. After two misses on a stroke, a hint appears.'}</p>
          </div>
          <div class="panel"><div class="panel-head"><h2 class="section">This session</h2></div>
            <p class="num">${stats.done} written · ${stats.clean} clean · ${stats.mistakes} misses</p></div>
        </div></div>`;
      const msg = body.querySelector('#wmsg');
      writer = createWriter(body.querySelector('#w'), {
        char: ch, mode: m, leniency: len,
        onStroke: (r) => { msg.textContent = r.ok ? `Stroke ${r.index + 1} of ${r.total}. Good.` : typeof REASON_TEXT[r.reason] === 'function' ? REASON_TEXT[r.reason](r.other + 1) : REASON_TEXT[r.reason]; },
        onComplete: (st) => {
          record(ch, st, m === 'recall');
          msg.textContent = st.mistakes ? `Done, with ${st.mistakes} ${st.mistakes === 1 ? 'miss' : 'misses'}.` : 'Clean. Every stroke right first time.';
          speech.speak(say);
          setTimeout(() => { sub++; if (sub >= item.modes.length) { sub = 0; qi++; } step(); }, 1000);
        },
      });
      speech.speak(say);
      body.querySelector('[data-act="demo"]').onclick = () => writer.animate();
      body.querySelector('[data-act="hint"]').onclick = () => writer.hint();
      body.querySelector('[data-act="skip"]').onclick = () => { sub = 0; qi++; step(); };
    }

    // Dictation: hear the word, write its blocks without seeing them.
    function dictation(item) {
      const w = item.word;
      const chars = [...hangulOnly(w.ko)];
      let ci = 0, misses = 0;
      body.innerHTML = `<div class="stage">
        <div class="stage-top"><span>Listen and write the word, one block at a time</span><span class="num">${qi + 1} of ${queue.length}</span></div>
        <div class="stage-center">${sayBtn(w.ko, { big: true, label: 'Play the word' })}<div class="actions center">${sayBtn(w.ko, { slow: true })}<span class="small muted">${chars.length} ${chars.length === 1 ? 'block' : 'blocks'} · ${esc(w.en)}</span></div></div>
        <div class="write-row" id="blocks" style="justify-content:center">${chars.map((_, k) => `<div data-b="${k}" style="width:132px"></div>`).join('')}</div>
        <div class="actions center"><button class="btn" data-act="hint">Next stroke</button><button class="btn" data-act="reveal">Show the word</button><button class="btn ghost" data-act="skip">Skip</button></div>
        <p id="wmsg" class="muted" style="text-align:center" aria-live="polite">Write the first block.</p></div>`;
      const msg = body.querySelector('#wmsg');
      speech.speak(w.ko);
      const writers = [];
      const mount = () => {
        const slot = body.querySelector(`[data-b="${ci}"]`);
        writer = createWriter(slot, {
          char: chars[ci], mode: 'recall', small: true, numbers: false, leniency: len,
          onStroke: (r) => { if (!r.ok) { misses++; msg.textContent = typeof REASON_TEXT[r.reason] === 'function' ? REASON_TEXT[r.reason](r.other + 1) : REASON_TEXT[r.reason]; } else msg.textContent = `Block ${ci + 1}: stroke ${r.index + 1} of ${r.total}`; },
          onComplete: (st) => {
            record(chars[ci], st, true);
            writers.push(writer);
            ci++;
            if (ci < chars.length) { msg.textContent = `Block ${ci + 1} of ${chars.length}.`; mount(); }
            else done();
          },
        });
      };
      const done = () => {
        if (misses > 2) store.mistake('word', w.ko, `Dictation: ${w.ko} (${w.en})`);
        msg.innerHTML = `<span class="ko-md" lang="ko">${esc(w.ko)}</span> — ${esc(w.en)} ${pronLine(w.ko) ? '· ' + pronLine(w.ko) : ''}`;
        body.querySelector('[data-act="reveal"]').outerHTML = '<button class="btn primary" data-act="next">Next word</button>';
        body.querySelector('[data-act="next"]').onclick = () => { qi++; step(); };
        body.querySelector('[data-act="next"]').focus();
      };
      mount();
      body.querySelector('[data-act="hint"]').onclick = () => writer?.hint();
      body.querySelector('[data-act="reveal"]').onclick = () => { msg.innerHTML = `It is <span class="ko-md" lang="ko">${esc(w.ko)}</span>. Keep writing it.`; writer?.setMode('trace'); };
      body.querySelector('[data-act="skip"]').onclick = () => { qi++; step(); };
    }

    function textSetup() {
      body.innerHTML = `<div class="panel"><div class="panel-head"><h2 class="section">Type anything in Korean, then write it</h2></div><div id="f"></div>
        <div class="actions mt"><button class="btn primary" data-act="go">Write it</button><span class="small muted">Examples: <button class="link" data-ex="감사합니다">감사합니다</button>, <button class="link" data-ex="한국어">한국어</button>, <button class="link" data-ex="읽다">읽다</button></span></div></div>`;
      field = koField(body.querySelector('#f'), { placeholder: '예: 안녕하세요', onEnter: go, showKeyboard: store.data.settings.keyboard });
      field.focus();
      body.addEventListener('click', (e) => { const ex = e.target.closest('[data-ex]'); if (ex) { field.value = ex.dataset.ex; go(); } });
      body.querySelector('[data-act="go"]').onclick = go;
      function go() {
        const chars = [...hangulOnly(field.value)];
        if (!chars.length) { field.focus(); return; }
        field.destroy(); field = null;
        queue = chars.slice(0, 20).map((c) => ({ ch: c, modes: ['trace', 'recall'] }));
        step();
      }
    }

    function summary() {
      writer?.destroy(); writer = null;
      app.complete('write');
      body.innerHTML = `<div class="stage"><div class="stage-center" style="padding:24px 0;gap:14px">
        <p class="ko-lg" lang="ko">수고했어요</p>
        <p class="lead">${stats.done} written, ${stats.clean} clean on the first try, ${stats.mistakes} ${stats.mistakes === 1 ? 'miss' : 'misses'} in all.</p>
        <div class="actions center"><button class="btn primary" data-act="again">Another round</button><a class="btn" href="#/today">Today</a></div></div></div>`;
      body.querySelector('[data-act="again"]').onclick = start;
    }

    start();
    return () => { offSay(); writer?.destroy(); field?.destroy(); speech.stop(); };
  },
};
