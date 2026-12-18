// Pronunciation: hear it, see how it is really said, say it and get each block checked; train the ear
// on minimal pairs; and look up the sound rules for any text.
import { PHRASES, MINIMAL_PAIRS, RULE_WORDS } from '../data/lessons.js';
import { VOCAB } from '../data/vocab.js';
import { explain, RULES } from '../lib/pronounce.js';
import * as speech from '../lib/speech.js';
import { sayBtn, sayWord, bindSay, pronLine, ruleChips } from '../lib/widgets.js';
import { koField } from '../lib/keyboard.js';
import { esc, head, seg, shuffle, sample, ICON, cssVar } from '../lib/ui.js';

export default {
  render(root, params, app) {
    const store = app.store;
    const tab = ['say', 'pairs', 'rules'].includes(params[0]) ? params[0] : 'say';
    const offSay = bindSay(root);
    let cleanupInner = null;
    root.innerHTML = `<div class="page">
      ${head('Pronunciation', 'Korean is written one way and said another. See the real sound of every word, say it, and get each block checked.', seg('tab', [['say', 'Say it'], ['pairs', 'Sounds alike'], ['rules', 'Sound rules']], tab))}
      ${speech.canListen() ? '' : '<p class="notice" style="margin-bottom:16px">Speech checking needs Chrome or Safari on this Mac, opened at <b>localhost</b>. Listening, recording yourself and the sound rules still work here.</p>'}
      <div id="body"></div></div>`;
    root.querySelector('.seg').addEventListener('click', (e) => { const b = e.target.closest('[data-seg]'); if (b) app.go('#/speak/' + b.dataset.value); });
    const body = root.querySelector('#body');
    if (tab === 'say') cleanupInner = sayIt(body, store, app, params[1]);
    if (tab === 'pairs') cleanupInner = pairs(body, store, params[1]);
    if (tab === 'rules') cleanupInner = rules(body, store);
    return () => { offSay(); cleanupInner?.(); speech.stop(); };
  },
};

// ------------------------------------------------------------------ say it
function sayIt(body, store, app, source = 'phrases') {
  const sources = {
    phrases: () => shuffle(PHRASES).map(([ko, en]) => ({ ko, en })),
    words: () => {
      const met = VOCAB.filter((w) => store.data.cards[w.id]);
      const pool = met.length >= 5 ? met : VOCAB.filter((w) => w.level === 1);
      return shuffle(pool).slice(0, 20).map((w) => ({ ko: w.ko, en: w.en }));
    },
    rules: () => shuffle(Object.entries(RULE_WORDS).flatMap(([id, list]) => list.map((ko) => ({ ko, en: RULES[id].name })))),
  };
  if (!sources[source]) source = 'phrases';
  let list = sources[source](), i = 0, said = 0, recorder = null, myAudio = null;

  function show() {
    const it = list[i % list.length];
    const best = store.data.speech[it.ko];
    body.innerHTML = `<div class="g12">
      <div class="s8 stage">
        <div class="stage-top"><span>${seg('src', [['phrases', 'Everyday phrases'], ['words', 'My words'], ['rules', 'Sound rules']], source)}</span><span class="num">${best != null ? `Best ${best}%` : ''}</span></div>
        <div class="stage-center">
          <p class="ko-lg" lang="ko" id="target">${esc(it.ko)}</p>
          <p class="ko-sm">${pronLine(it.ko, { always: true })}</p>
          <p class="muted">${esc(it.en)}</p>
          <div>${ruleChips(it.ko)}</div>
          <div class="actions center mt">${sayBtn(it.ko, { big: true, label: 'Listen' })}${sayBtn(it.ko, { slow: true, label: 'Listen slowly' })}
            <button class="icon-btn big" data-act="say" ${speech.canListen() ? '' : 'disabled'} aria-label="Say it and check">${ICON.mic}</button>
            <button class="btn" data-act="rec">${ICON.ear} Record and compare</button></div>
          <p class="small muted" id="status" aria-live="polite">${speech.canListen() ? 'Press the microphone and say it.' : ''}</p>
        </div>
        <div id="result"></div>
        <div class="actions end"><button class="btn" data-act="prev">${ICON.prev} Back</button><button class="btn primary" data-act="next">Next ${ICON.next}</button></div>
      </div>
      <aside class="s4 stack">
        <section class="panel"><div class="panel-head"><h2 class="section">How the check works</h2></div>
          <p class="small" style="line-height:19px">Your speech goes through the browser's Korean recogniser. If it writes down the same blocks, you were understood. A block it hears differently is marked, with what it heard instead. A soft ㄷ heard as ㅌ, for example, means too much air.</p></section>
        <section class="panel"><div class="panel-head"><h2 class="section">Today</h2></div><p class="num">${said} said this session · ${store.day().speaking} today</p></section>
      </aside></div>`;
    body.querySelector('[data-seg="src"]')?.closest('.seg').addEventListener('click', (e) => { const b = e.target.closest('[data-seg]'); if (b) app.go('#/speak/say/' + b.dataset.value); });
    body.querySelector('[data-act="next"]').onclick = () => { i++; show(); };
    body.querySelector('[data-act="prev"]').onclick = () => { i = Math.max(0, i - 1); show(); };
    body.querySelector('[data-act="say"]').onclick = (e) => check(it, e.currentTarget);
    body.querySelector('[data-act="rec"]').onclick = (e) => recordCompare(it, e.currentTarget);
    speech.prefetch([list[(i + 1) % list.length].ko]);
  }

  async function check(it, btn) {
    const status = body.querySelector('#status'), result = body.querySelector('#result');
    btn.classList.add('recording');
    status.innerHTML = '<span class="listening-dot"></span> Listening… say it now';
    const r = await speech.listen({ onInterim: (t) => { status.innerHTML = `<span class="listening-dot"></span> <span lang="ko">${esc(t)}</span>`; } });
    btn.classList.remove('recording');
    if (r.error && !r.alts.length) {
      const why = { 'not-allowed': 'The microphone is blocked. Allow it in the address bar, then try again.', 'no-speech': 'Nothing was heard. Speak a little louder and closer.', network: 'The recogniser needs an internet connection.', timeout: 'Nothing was heard in time.', unsupported: 'This browser has no speech recogniser.', 'audio-capture': 'No microphone was found.' };
      status.textContent = why[r.error] || `Could not listen (${r.error}). Try again.`;
      return;
    }
    const sc = speech.scoreSpeech(it.ko, r.alts);
    said++;
    store.bump('speaking');
    store.data.speech[it.ko] = Math.max(store.data.speech[it.ko] || 0, sc.score);
    if (sc.score < 70) store.mistake('sound', it.ko, `Said ${it.ko}: ${sc.score}%`);
    if (said >= 5) app.complete('speak');
    store.save();
    status.textContent = '';
    const marked = speech.markTarget(it.ko, sc.marks);
    result.innerHTML = `<div class="feedback ${sc.score >= 85 ? 'ok' : sc.score >= 60 ? '' : 'no'}">
      <div class="actions" style="justify-content:space-between"><span class="meter">${sc.score}%</span><span class="ko-md" lang="ko">${marked.map((m) => `<span class="syl ${m.ok === true ? 'ok' : m.ok === false ? 'miss' : ''}">${esc(m.ch)}</span>`).join('')}</span></div>
      <p class="mt">Heard: <span lang="ko">${esc(sc.heard || '—')}</span></p>
      ${sc.tips.length ? `<ul style="margin:8px 0 0;padding-left:18px">${sc.tips.map((t) => `<li lang="ko">${esc(t)}</li>`).join('')}</ul>` : sc.score >= 85 ? '<p class="mt">Clear. Try the slow version once, then say it at full speed.</p>' : ''}
    </div>`;
  }

  async function recordCompare(it, btn) {
    const result = body.querySelector('#result');
    if (recorder) {
      const rec = recorder; recorder = null;
      btn.innerHTML = `${ICON.ear} Record and compare`; btn.classList.remove('recording');
      const { url, blob } = await rec.stop();
      myAudio = url;
      result.innerHTML = `<div class="panel"><div class="panel-head"><h2 class="section">Native and you</h2><span class="meta" id="durs"></span></div>
        <div class="stack" style="gap:10px">
          <div class="actions">${sayBtn(it.ko, { label: 'Play the native voice' })}<canvas class="wave" id="wv1" style="flex:1"></canvas></div>
          <div class="actions"><button class="icon-btn" data-act="mine" aria-label="Play your recording">${ICON.play}</button><canvas class="wave" id="wv2" style="flex:1"></canvas></div>
        </div><p class="small muted mt">Compare the rhythm: where the pauses fall, which blocks are long, and whether the end rises (a question) or falls.</p></div>`;
      result.querySelector('[data-act="mine"]').onclick = () => { speech.stop(); new Audio(myAudio).play(); };
      try {
        const [a, b] = await Promise.all([speech.decode(speech.audioURL(it.ko)), speech.decode(blob)]);
        const d1 = speech.drawWave(result.querySelector('#wv1'), a, cssVar('--accent'));
        const d2 = speech.drawWave(result.querySelector('#wv2'), b, cssVar('--text'));
        result.querySelector('#durs').textContent = `${d1.toFixed(1)} s native · ${d2.toFixed(1)} s you`;
      } catch (e) { result.querySelector('#durs').textContent = 'Could not draw the sound'; }
      store.bump('speaking');
      return;
    }
    try {
      recorder = await speech.startRecording();
      btn.innerHTML = `${ICON.stop} Stop`; btn.classList.add('recording');
      result.innerHTML = '<p class="muted"><span class="listening-dot"></span> Recording. Say it, then press Stop.</p>';
    } catch (e) {
      result.innerHTML = '<div class="feedback no">The microphone is not available. Allow it in the browser and try again.</div>';
    }
  }

  show();
  return () => { recorder?.stop(); speech.listen.cancel?.(); };
}

// ------------------------------------------------------------------ minimal pairs
function pairs(body, store, id) {
  const set = MINIMAL_PAIRS.find((p) => p.id === id);
  if (!set) {
    body.innerHTML = `<div class="g12"><section class="panel s12"><div class="panel-head"><h2 class="section">Sounds that are easy to mix up</h2><span class="meta">Choose a set</span></div>
      <div class="g12">${MINIMAL_PAIRS.map((p) => {
        const s = store.data.pairs[p.id];
        return `<a class="row s4" href="#/speak/pairs/${p.id}"><span class="grow"><span class="row-title" lang="ko">${esc(p.focus)}</span><span class="row-sub" style="display:block" lang="ko">${p.items.map(([w]) => esc(w)).join(' · ')}</span></span>${s ? `<span class="small muted num">${s.right}/${s.right + s.wrong}</span>` : ''}</a>`;
      }).join('')}</div></section></div>`;
    return;
  }
  let round = 0, right = 0;
  const rounds = 8;
  function show() {
    if (round >= rounds) return sayEach();
    const target = set.items[Math.floor(Math.random() * set.items.length)];
    body.innerHTML = `<div class="stage">
      <div class="stage-top"><span>Which one did you hear? <span lang="ko">${esc(set.focus)}</span></span><span class="num">${round + 1} of ${rounds}</span></div>
      <div class="stage-center"><div class="actions center">${sayWord(target[0], { big: true, label: 'Play again' })}</div><p class="small muted">${esc(set.tip)}</p></div>
      <div class="choices ${set.items.length === 2 ? '' : 'four'}" style="${set.items.length === 3 ? 'grid-template-columns:repeat(3,1fr)' : ''}">${set.items.map(([w, en]) => `<button class="choice big" data-w="${esc(w)}"><span lang="ko">${esc(w)}</span></button>`).join('')}</div>
      <div id="fb" aria-live="polite"></div>
      <div class="actions"><a class="btn ghost" href="#/speak/pairs">All sets</a></div></div>`;
    speech.speak(target[0]);
    body.querySelectorAll('[data-w]').forEach((b) => b.addEventListener('click', () => {
      const ok = b.dataset.w === target[0];
      body.querySelectorAll('[data-w]').forEach((x) => { x.disabled = true; if (x.dataset.w === target[0]) x.classList.add('right'); });
      if (!ok) { b.classList.add('wrong'); store.mistake('sound', target[0], `${set.focus}: heard ${target[0]}, chose ${b.dataset.w}`); }
      right += ok ? 1 : 0;
      const s = store.data.pairs[set.id] || (store.data.pairs[set.id] = { right: 0, wrong: 0 });
      ok ? s.right++ : s.wrong++;
      store.save();
      body.querySelector('#fb').innerHTML = `<div class="feedback ${ok ? 'ok' : 'no'}">${ok ? 'Right' : 'Not this time'}: <span lang="ko" class="ko-ans">${esc(target[0])}</span> — ${esc(target[1])}. <span class="actions" style="display:inline-flex;margin-left:8px">${set.items.map(([w]) => sayBtn(w, { label: `Hear ${w}` }) + `<span lang="ko">${esc(w)}</span>`).join(' ')}</span></div>
        <div class="actions end mt"><button class="btn primary" data-n>Next</button></div>`;
      body.querySelector('[data-n]').onclick = () => { round++; show(); };
      body.querySelector('[data-n]').focus();
    }));
  }
  function sayEach() {
    body.innerHTML = `<div class="stage">
      <div class="stage-top"><span>You heard ${right} of ${rounds} right. Now say each one.</span><span lang="ko">${esc(set.focus)}</span></div>
      <div class="rows">${set.items.map(([w, en], k) => `<div class="row"><span class="ko-md" lang="ko" style="min-width:90px">${esc(w)}</span><span class="grow muted">${esc(en)}</span>${sayWord(w)}<button class="icon-btn" data-say-it="${k}" ${speech.canListen() ? '' : 'disabled'} aria-label="Say ${esc(w)}">${ICON.mic}</button><span class="small" data-res="${k}" style="min-width:180px"></span></div>`).join('')}</div>
      <p class="small muted">${esc(set.tip)}</p>
      <div class="actions end"><a class="btn" href="#/speak/pairs">All sets</a><button class="btn primary" data-again>Again</button></div></div>`;
    body.querySelector('[data-again]').onclick = () => { round = 0; right = 0; show(); };
    body.querySelectorAll('[data-say-it]').forEach((b) => b.addEventListener('click', async () => {
      const [w] = set.items[+b.dataset.sayIt];
      const out = body.querySelector(`[data-res="${b.dataset.sayIt}"]`);
      b.classList.add('recording'); out.textContent = 'Listening…';
      const r = await speech.listen({});
      b.classList.remove('recording');
      if (!r.alts.length) { out.textContent = 'Nothing heard. Try again.'; return; }
      const heard = r.alts.map((a) => a.text.replace(/\s/g, ''));
      const ok = heard.some((h) => h.includes(w.replace(/\s/g, '')));
      const other = set.items.find(([x]) => x !== w && heard[0].includes(x));
      out.innerHTML = ok ? '<span class="pill pos">Heard as you meant</span>' : other ? `<span class="pill neg">Heard as <span lang="ko">${esc(other[0])}</span></span>` : `<span class="pill">Heard <span lang="ko">${esc(r.alts[0].text)}</span></span>`;
      store.bump('speaking');
    }));
  }
  show();
}

// ------------------------------------------------------------------ sound rules
function rules(body, store) {
  body.innerHTML = `<div class="g12">
    <section class="panel s12"><div class="panel-head"><h2 class="section">How is it said?</h2><span class="meta">Type or paste any Korean</span></div>
      <div id="f"></div><div id="out" class="mt"></div></section>
    <section class="panel s12"><div class="panel-head"><h2 class="section">The rules</h2><span class="meta">Tap a word to hear it</span></div>
      <div class="rows">${Object.entries(RULE_WORDS).map(([id, list]) => `<div class="row" style="align-items:flex-start;padding-top:14px;padding-bottom:14px">
        <span style="width:220px;flex:none"><span class="row-title">${esc(RULES[id].name)}</span><span class="row-sub" style="display:block" lang="ko">${esc(RULES[id].ko)}</span></span>
        <span class="grow"><span style="display:block;margin-bottom:8px">${esc(RULES[id].text)}</span>
          <span class="actions">${list.map((w) => `<button class="btn small" data-say="${esc(w)}"><span lang="ko">${esc(w)}</span><span class="said" lang="ko">${esc(pronLine(w, { rr: false }).replace(/<[^>]+>/g, ''))}</span></button>`).join('')}</span></span></div>`).join('')}</div></section></div>`;
  const out = body.querySelector('#out');
  const field = koField(body.querySelector('#f'), { placeholder: '예: 한국어를 공부하고 있어요', onEnter: run, showKeyboard: false });
  field.input.addEventListener('input', () => { clearTimeout(run._t); run._t = setTimeout(run, 250); });
  function run() {
    const text = field.input.value.trim();
    if (!text) { out.innerHTML = ''; return; }
    const r = explain(text);
    out.innerHTML = `<div class="actions">${sayBtn(text)}${sayBtn(text, { slow: true })}<span class="ko-md">${pronLine(text, { always: true, rr: store.data.settings.romanization })}</span></div>
      <div class="rows mt">${r.words.filter((w) => w.rules.length).map((w) => `<div class="row"><span class="ko-sm" lang="ko" style="min-width:140px">${esc(w.word)} → <b>[${esc(w.said)}]</b></span><span class="grow">${w.rules.map((id) => `<span class="pill" title="${esc(RULES[id].text)}" style="margin:2px">${esc(RULES[id].name)}</span>`).join('')}<span class="row-sub" style="display:block">${esc(RULES[w.rules[0]].text)}</span></span></div>`).join('') || '<p class="muted">No sound changes here — it is said as it is written.</p>'}</div>`;
  }
  field.value = '한국어를 공부하고 있어요';
  run();
  return () => field.destroy();
}
