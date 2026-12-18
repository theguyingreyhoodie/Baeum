// Sentences: build each sentence from word tiles, type it, or say it.
import { SENTENCES, acceptedOrders } from '../data/sentences.js';
import { GRAMMAR, grammarById } from '../data/grammar.js';
import { sayBtn, bindSay, pronLine } from '../lib/widgets.js';
import { koField } from '../lib/keyboard.js';
import * as speech from '../lib/speech.js';
import { esc, head, seg, shuffle, normKo, ICON } from '../lib/ui.js';

export default {
  render(root, params, app) {
    const store = app.store;
    const mode = ['build', 'type', 'say'].includes(params[0]) ? params[0] : 'build';
    const focus = params[1] && grammarById.has(params[1]) ? params[1] : 'all';
    const offSay = bindSay(root);
    let field = null, done = 0, right = 0;

    root.innerHTML = `<div class="page">
      ${head('Sentences', 'Korean puts the verb last and marks each word\'s job with a particle. Build each sentence word by word.', seg('mode', [['build', 'Build from tiles'], ['type', 'Type it'], ['say', 'Say it']], mode))}
      <div class="actions" style="margin-bottom:16px"><label for="gf" class="small muted">Grammar</label><select id="gf" class="input"><option value="all">All sentences, mixed</option>${GRAMMAR.filter((g) => SENTENCES.some((s) => s.tags.includes(g.id))).map((g) => `<option value="${g.id}" ${g.id === focus ? 'selected' : ''}>${esc(g.ko)} — ${esc(g.en)}</option>`).join('')}</select></div>
      <div id="body"></div></div>`;
    const body = root.querySelector('#body');
    root.querySelector('.seg').addEventListener('click', (e) => { const b = e.target.closest('[data-seg]'); if (b) app.go(`#/sentences/${b.dataset.value}/${focus}`); });
    root.querySelector('#gf').addEventListener('change', (e) => app.go(`#/sentences/${mode}/${e.target.value}`));

    // Unsolved sentences first, then the rest; within a grammar focus, only its sentences.
    const pool = SENTENCES.filter((s) => focus === 'all' || s.tags.includes(focus));
    const queue = [...shuffle(pool.filter((s) => !store.data.sentences[s.id]?.right)), ...shuffle(pool.filter((s) => store.data.sentences[s.id]?.right))];
    let i = 0;

    function result(s, ok, given) {
      const r = store.data.sentences[s.id] || (store.data.sentences[s.id] = { right: 0, wrong: 0 });
      ok ? r.right++ : r.wrong++;
      done++; if (ok) right++;
      store.bump('sentences');
      if (!ok) store.mistake('sentence', s.ko.slice(0, 12), `${s.en} → ${s.ko}`);
      if (done >= 5) app.complete('sentences');
      store.save();
    }
    function feedbackHTML(s, ok, note) {
      return `<div class="feedback ${ok ? 'ok' : 'no'}">${ok ? 'Right. ' : ''}${note || ''}
        <div class="actions mt">${sayBtn(s.ko)}${sayBtn(s.ko, { slow: true })}<span class="ko-md" lang="ko">${esc(s.ko)}</span></div>
        <p class="small mt">${pronLine(s.ko)}</p>
        ${s.tags.length ? `<p class="small mt">Grammar: ${s.tags.map((t) => grammarById.get(t)).filter(Boolean).map((g) => `<a href="#/grammar/${g.id}" lang="ko">${esc(g.ko)}</a>`).join(', ')}</p>` : ''}</div>
        <div class="actions end mt"><button class="btn primary" data-n>Next sentence</button></div>`;
    }
    function bindNext() {
      const n = body.querySelector('[data-n]');
      n.onclick = () => { i++; show(); };
      n.focus();
    }

    function show() {
      field?.destroy(); field = null;
      if (!queue.length) { body.innerHTML = '<p class="empty">No sentences for this grammar point yet.</p>'; return; }
      const s = queue[i % queue.length];
      if (mode === 'build') return build(s);
      if (mode === 'type') return typed(s);
      return said(s);
    }

    function build(s) {
      const tiles = shuffle([...s.tiles.map((t, k) => ({ t, k, real: true })), ...s.wrong.map((t, k) => ({ t, k: 100 + k, real: false }))]);
      const placed = [];
      body.innerHTML = `<div class="stage">
        <div class="stage-top"><span>Put the words in order${s.wrong.length ? '. One or more tiles are traps' : ''}</span><span class="num">${done} done · ${right} right</span></div>
        <div class="stage-center"><p class="prompt-en">${esc(s.en)}</p></div>
        <div class="tray answer" id="ans" aria-label="Your sentence"></div>
        <div class="tray" id="bank" aria-label="Word tiles">${tiles.map((x, k) => `<button class="wtile" data-i="${k}" lang="ko">${esc(x.t)}</button>`).join('')}</div>
        <div class="actions"><button class="btn primary" data-act="check" disabled>Check</button><button class="btn ghost" data-act="clear">Clear</button><button class="btn ghost" data-act="show">Show the answer</button></div>
        <div id="fb" aria-live="polite"></div></div>`;
      const ans = body.querySelector('#ans'), bank = body.querySelector('#bank'), checkBtn = body.querySelector('[data-act="check"]');
      const redraw = () => {
        ans.innerHTML = placed.map((k) => `<button class="wtile" data-p="${k}" lang="ko">${esc(tiles[k].t)}</button>`).join('') + (s.end ? `<span class="ko-md" style="align-self:center">${esc(s.end)}</span>` : '');
        bank.querySelectorAll('[data-i]').forEach((b) => b.classList.toggle('used', placed.includes(+b.dataset.i)));
        checkBtn.disabled = !placed.length;
      };
      bank.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (!b || placed.includes(+b.dataset.i)) return; placed.push(+b.dataset.i); redraw(); });
      ans.addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (!b) return; placed.splice(placed.indexOf(+b.dataset.p), 1); redraw(); });
      body.querySelector('[data-act="clear"]').onclick = () => { placed.length = 0; redraw(); };
      body.querySelector('[data-act="show"]').onclick = () => { result(s, false); finishUI(false, 'Here it is.'); };
      checkBtn.onclick = () => {
        const words = placed.map((k) => tiles[k].t).join(' ');
        const orders = acceptedOrders(s);
        const traps = placed.filter((k) => !tiles[k].real).map((k) => tiles[k].t);
        const ok = orders.includes(words);
        let note = '';
        if (ok && words !== orders[0]) note = `This order works too. The most common one is <span lang="ko">${esc(orders[0])}${esc(s.end)}</span>.`;
        else if (traps.length) note = `<span lang="ko">${traps.map(esc).join(', ')}</span> ${traps.length === 1 ? 'is a trap' : 'are traps'}: ${trapReason(s, traps[0])}`;
        else if (!ok && placed.length < s.tiles.length) note = 'Some words are missing.';
        else if (!ok) note = 'The words are right, but the order is not. In Korean the verb comes last, and modifiers come right before what they describe.';
        ans.querySelectorAll('[data-p]').forEach((b) => { if (!tiles[+b.dataset.p].real) b.classList.add('bad'); });
        result(s, ok);
        finishUI(ok, note);
      };
      function finishUI(ok, note) {
        body.querySelectorAll('.wtile, [data-act]').forEach((b) => (b.disabled = true));
        body.querySelector('#fb').innerHTML = feedbackHTML(s, ok, note);
        speech.speak(s.ko);
        bindNext();
      }
    }

    function typed(s) {
      body.innerHTML = `<div class="stage">
        <div class="stage-top"><span>Write it in Korean</span><span class="num">${done} done · ${right} right</span></div>
        <div class="stage-center"><p class="prompt-en">${esc(s.en)}</p><p class="small muted">Words you will need: <span lang="ko">${shuffle(s.tiles).map(esc).join(' / ')}</span></p></div>
        <div id="f"></div><div class="actions"><button class="btn primary" data-act="check">Check</button><button class="btn ghost" data-act="show">Show the answer</button></div>
        <div id="fb" aria-live="polite"></div></div>`;
      field = koField(body.querySelector('#f'), { onEnter: check, showKeyboard: store.data.settings.keyboard, placeholder: '' });
      field.focus();
      body.querySelector('[data-act="check"]').onclick = check;
      body.querySelector('[data-act="show"]').onclick = () => { result(s, false); done2(false, 'Here it is.'); };
      function check() {
        const v = field.value.trim();
        if (!v) { field.focus(); return; }
        const orders = acceptedOrders(s);
        const ok = orders.some((o) => normKo(o) === normKo(v));
        let note = '';
        if (ok) {
          const exact = orders.some((o) => o + s.end === v || o === v.replace(/[.?!]$/, ''));
          if (!exact) note = 'Right words, but check the spaces: Korean puts a space after each word with its particle.';
        } else note = `You wrote <span lang="ko">${esc(v)}</span>.`;
        result(s, ok);
        done2(ok, note);
      }
      function done2(ok, note) {
        field.disable();
        body.querySelectorAll('[data-act]').forEach((b) => (b.disabled = true));
        body.querySelector('#fb').innerHTML = feedbackHTML(s, ok, note);
        speech.speak(s.ko);
        bindNext();
      }
    }

    function said(s) {
      body.innerHTML = `<div class="stage">
        <div class="stage-top"><span>Say it in Korean</span><span class="num">${done} done · ${right} right</span></div>
        <div class="stage-center"><p class="prompt-en">${esc(s.en)}</p><p class="small muted">Words you will need: <span lang="ko">${shuffle(s.tiles).map(esc).join(' / ')}</span></p>
          <button class="icon-btn big" data-act="mic" ${speech.canListen() ? '' : 'disabled'} aria-label="Say it">${ICON.mic}</button>
          <p class="small muted" id="st" aria-live="polite">${speech.canListen() ? 'Press the microphone, then say the whole sentence.' : 'Speech checking needs Chrome or Safari on the Mac.'}</p></div>
        <div class="actions"><button class="btn ghost" data-act="show">Show the answer</button></div>
        <div id="fb" aria-live="polite"></div></div>`;
      body.querySelector('[data-act="show"]').onclick = () => { result(s, false); body.querySelector('#fb').innerHTML = feedbackHTML(s, false, 'Here it is.'); speech.speak(s.ko); bindNext(); };
      body.querySelector('[data-act="mic"]').onclick = async (e) => {
        const btn = e.currentTarget, st = body.querySelector('#st');
        btn.classList.add('recording'); st.innerHTML = '<span class="listening-dot"></span> Listening…';
        const r = await speech.listen({ onInterim: (t) => { st.innerHTML = `<span class="listening-dot"></span> <span lang="ko">${esc(t)}</span>`; }, maxMs: 12000 });
        btn.classList.remove('recording');
        if (!r.alts.length) { st.textContent = 'Nothing heard. Try again.'; return; }
        let best = { score: -1 };
        for (const o of acceptedOrders(s)) { const sc = speech.scoreSpeech(o, r.alts); if (sc.score > best.score) best = sc; }
        const ok = best.score >= 85;
        st.innerHTML = `Heard: <span lang="ko">${esc(best.heard)}</span> · ${best.score}%`;
        result(s, ok);
        body.querySelector('#fb').innerHTML = feedbackHTML(s, ok, ok ? '' : best.tips.length ? best.tips.map(esc).join(' ') : 'Not quite the sentence. Listen and try again.');
        bindNext();
      };
    }

    show();
    return () => { offSay(); field?.destroy(); speech.stop(); };
  },
};

function trapReason(s, trap) {
  const real = s.tiles.find((t) => t[0] === trap[0]) || s.tiles.find((t) => t.slice(0, -1) === trap.slice(0, -1)) || '';
  return real ? `the right form here is <span lang="ko">${esc(real)}</span>.` : 'it does not fit this sentence.';
}
