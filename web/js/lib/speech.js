// Speech: Korean audio from the Mac's own voices (through the local server): Yuna (Premium) as the
// woman and Siri Voice 1 as the man. Also the browser's speech recogniser for checking pronunciation,
// a recorder for listening back, and the scorer.

import { decompose, hangulOnly, isSyllable } from './hangul.js';
import { sino, native } from './numbers.js';

let settings = () => ({ voice: 'Yuna', maleVoice: '', wordVoice: 'both', rate: 170 });
export function useSettings(fn) { settings = fn; }

let current = null;
let serverTTS = true;

let gen = 0; // bumped by stop(): a dialogue that is playing checks it between lines

function halt() {
  if (current) { const a = current; current = null; a.onended = null; a.onerror = null; a.pause(); a.removeAttribute('src'); a.load(); }
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}
export function stop() { gen++; halt(); }

// Who reads it: 'woman' or 'man'. A dialogue line says (role, or male for the man); single words and
// sentences go to the voice chosen in Settings, or to both taking turns: each play goes to the other
// voice, whatever the word, so the voice never gives away which word it is. Slow repeats the voice
// that has just read the same text ("again, slowly"). Without play (prefetching, the recording
// comparison) it names the voice that read this text last, or that will read next.
let turn = 0;
let last = { text: null, who: 'woman' };
export function speaker(text, { male = false, role, slow = false } = {}, play = false) {
  if (male || role === 'man') return 'man';
  if (role === 'woman') return 'woman';
  const choice = settings().wordVoice;
  if (choice === 'woman' || choice === 'man') return choice;
  if (!play || (slow && last.text === text)) return last.text === text ? last.who : turn % 2 ? 'man' : 'woman';
  last = { text, who: turn++ % 2 ? 'man' : 'woman' };
  return last.who;
}

// Without a man's voice of its own (no Siri voice), the man is the woman's voice made faster, then
// played slower with the pitch allowed to drop, so the two speakers are easy to tell apart.
const lowered = (who) => who === 'man' && (!settings().maleVoice || settings().maleVoice === 'lowered');

// slow: the server reads it about 1.5 times as long, with the same voice.
export function audioURL(text, opts = {}, who = speaker(text, opts)) {
  const s = settings();
  let rate = s.rate || 170;
  if (lowered(who)) rate = Math.round(rate * 1.16);
  const voice = who === 'man' && !lowered(who) ? s.maleVoice : s.voice || 'Yuna';
  return `/api/tts?text=${encodeURIComponent(text)}&voice=${encodeURIComponent(voice)}&rate=${rate}${opts.slow ? '&slow=1' : ''}`;
}

export function speak(text, opts = {}) {
  halt();
  const who = speaker(text, opts, true);
  if (!serverTTS) return speakBrowser(text, { ...opts, male: who === 'man' });
  return new Promise((resolve) => {
    const a = new Audio(audioURL(text, opts, who));
    if (lowered(who)) { a.preservesPitch = false; a.mozPreservesPitch = false; a.webkitPreservesPitch = false; a.playbackRate = 0.86; }
    current = a;
    a.onended = () => { if (current === a) current = null; resolve(true); };
    a.onerror = () => { if (current !== a) return resolve(false); current = null; serverTTS = false; speakBrowser(text, { ...opts, male: who === 'man' }).then(resolve); };
    a.play().catch(() => { resolve(false); });
  });
}

function speakBrowser(text, { slow = false, male = false } = {}) {
  return new Promise((resolve) => {
    if (!('speechSynthesis' in window)) return resolve(false);
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ko-KR';
    const voices = speechSynthesis.getVoices().filter((v) => v.lang && v.lang.startsWith('ko'));
    if (voices.length) u.voice = voices[0];
    u.rate = slow ? 0.7 : 0.95;
    u.pitch = male ? 0.6 : 1;
    u.onend = () => resolve(true);
    u.onerror = () => resolve(false);
    speechSynthesis.speak(u);
  });
}

// A dialogue: [['남'|'여', text], ...] read in turn, with a short pause between speakers.
// times: TOPIK I plays every listening question twice. Returns false if it was stopped.
export async function speakScript(script, { pause = 450, times = 1, between = 1500 } = {}) {
  const my = ++gen;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  for (let t = 0; t < times; t++) {
    for (const [who, text] of script) {
      if (my !== gen) return false;
      await speak(text, { role: who === '남' ? 'man' : 'woman' });
      if (my !== gen) return false;
      await wait(pause);
    }
    if (t < times - 1) await wait(between);
  }
  return my === gen;
}

export function prefetch(texts, opts) {
  for (const t of texts) { const a = new Audio(); a.preload = 'auto'; a.src = audioURL(t, opts); }
}

// ---------------------------------------------------------------- recognition
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
export const canListen = () => !!SR;

// Listen once. Resolves { alts: [{ text, confidence }], error }.
export function listen({ onInterim, maxMs = 8000 } = {}) {
  return new Promise((resolve) => {
    if (!SR) return resolve({ alts: [], error: 'unsupported' });
    stop();
    const rec = new SR();
    rec.lang = 'ko-KR';
    rec.interimResults = true;
    rec.maxAlternatives = 5;
    rec.continuous = false;
    let finals = [], done = false;
    const finish = (error) => { if (done) return; done = true; clearTimeout(t); try { rec.stop(); } catch {} resolve({ alts: finals, error }); };
    const t = setTimeout(() => finish(finals.length ? null : 'timeout'), maxMs);
    rec.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) { finals = [...r].map((x) => ({ text: x.transcript.trim(), confidence: x.confidence })); finish(null); }
        else onInterim?.(r[0].transcript);
      }
    };
    rec.onerror = (e) => finish(e.error || 'error');
    rec.onend = () => finish(finals.length ? null : 'no-speech');
    try { rec.start(); } catch (e) { finish('start-failed'); }
    listen.cancel = () => finish('cancelled');
  });
}

// ---------------------------------------------------------------- recording
export async function startRecording() {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  const chunks = [];
  const mr = new MediaRecorder(stream);
  mr.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  mr.start();
  return {
    stop: () => new Promise((resolve) => {
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
        resolve({ blob, url: URL.createObjectURL(blob) });
      };
      mr.stop();
    }),
  };
}

let actx;
export async function decode(urlOrBlob) {
  actx ||= new (window.AudioContext || window.webkitAudioContext)();
  const buf = urlOrBlob instanceof Blob ? await urlOrBlob.arrayBuffer() : await (await fetch(urlOrBlob)).arrayBuffer();
  return actx.decodeAudioData(buf);
}

// Draw a waveform (and nothing else) into a canvas; trims leading and trailing silence.
export function drawWave(canvas, buffer, color = getComputedStyle(document.documentElement).getPropertyValue('--text').trim() || '#1f201d') {
  const ctx = canvas.getContext('2d');
  const W = canvas.width = canvas.clientWidth * devicePixelRatio, H = canvas.height = canvas.clientHeight * devicePixelRatio;
  ctx.clearRect(0, 0, W, H);
  if (!buffer) return;
  const data = buffer.getChannelData(0);
  let s = 0, e = data.length - 1;
  const th = 0.02;
  while (s < e && Math.abs(data[s]) < th) s++;
  while (e > s && Math.abs(data[e]) < th) e--;
  const len = Math.max(1, e - s), bars = Math.floor(W / (3 * devicePixelRatio));
  ctx.fillStyle = color;
  let peak = 0.001;
  for (let i = s; i < e; i += 64) peak = Math.max(peak, Math.abs(data[i]));
  for (let b = 0; b < bars; b++) {
    const a = s + Math.floor((b / bars) * len), z = s + Math.floor(((b + 1) / bars) * len);
    let m = 0;
    for (let i = a; i < z; i += 8) m = Math.max(m, Math.abs(data[i]));
    const h = Math.max(1.5 * devicePixelRatio, (m / peak) * H * 0.92);
    ctx.fillRect(b * 3 * devicePixelRatio, (H - h) / 2, 2 * devicePixelRatio, h);
  }
  return (e - s) / buffer.sampleRate; // seconds of sound
}

// ---------------------------------------------------------------- scoring
// Spoken numbers come back as digits ("3시"): try both number readings.
function readings(text) {
  if (!/\d/.test(text)) return [text];
  const out = new Set();
  out.add(text.replace(/\d+/g, (m) => sino(+m, { spaced: false })));
  out.add(text.replace(/\d+/g, (m) => (+m <= 99 ? native(+m, true) : sino(+m, { spaced: false }))));
  return [...out];
}

function align(a, b) {
  const n = a.length, m = b.length;
  const d = Array.from({ length: n + 1 }, (_, i) => [i, ...Array(m).fill(0)]);
  for (let j = 0; j <= m; j++) d[0][j] = j;
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  }
  const ops = [];
  let i = n, j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && d[i][j] === d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) { ops.unshift({ t: a[i - 1] === b[j - 1] ? 'ok' : 'sub', exp: a[i - 1], got: b[j - 1] }); i--; j--; }
    else if (i > 0 && d[i][j] === d[i - 1][j] + 1) { ops.unshift({ t: 'del', exp: a[i - 1] }); i--; }
    else { ops.unshift({ t: 'ins', got: b[j - 1] }); j--; }
  }
  return { dist: d[n][m], ops };
}

const PLAIN = { 'ㄱ': 'g', 'ㄷ': 'd', 'ㅂ': 'b', 'ㅈ': 'j', 'ㅅ': 's' };
const ASP = { 'ㅋ': 'ㄱ', 'ㅌ': 'ㄷ', 'ㅍ': 'ㅂ', 'ㅊ': 'ㅈ' };
const TENSE = { 'ㄲ': 'ㄱ', 'ㄸ': 'ㄷ', 'ㅃ': 'ㅂ', 'ㅉ': 'ㅈ', 'ㅆ': 'ㅅ' };
const series = (c) => ASP[c] || TENSE[c] || c;
const kind = (c) => (ASP[c] ? 'aspirated' : TENSE[c] ? 'tense' : PLAIN[c] ? 'plain' : 'other');

// One tip for a mismatched block: which part of it the recogniser heard differently.
export function tipFor(exp, got) {
  const a = decompose(exp), b = decompose(got);
  if (!a || !b) return null;
  if (a.l !== b.l && series(a.l) === series(b.l)) {
    const want = kind(a.l), heard = kind(b.l);
    const how = { plain: 'softly, with no puff of air and a relaxed throat', aspirated: 'with a strong puff of air', tense: 'tight and hard, with no air, a little higher in pitch' };
    return `${exp}: the ${a.l} sounded like ${b.l} (${heard}). Say ${a.l} ${how[want] || ''}.`;
  }
  if (a.l !== b.l) return `${exp}: the first sound ${a.l === 'ㅇ' ? '(silent ㅇ)' : a.l} was heard as ${b.l === 'ㅇ' ? 'nothing' : b.l}.`;
  if (a.v !== b.v) {
    const pairs = { 'ㅓㅗ': 'ㅓ is open with relaxed lips; ㅗ rounds the lips.', 'ㅗㅓ': 'ㅗ rounds and pushes the lips forward; ㅓ keeps them relaxed.', 'ㅜㅡ': 'ㅜ rounds the lips; ㅡ spreads them flat.', 'ㅡㅜ': 'ㅡ keeps the lips flat, not rounded.', 'ㅓㅡ': 'Open the jaw more for ㅓ.', 'ㅡㅓ': 'ㅡ is nearly closed with flat lips.' };
    if ((a.v === 'ㅐ' && b.v === 'ㅔ') || (a.v === 'ㅔ' && b.v === 'ㅐ')) return null; // the same sound today
    return `${exp}: the vowel ${a.v} was heard as ${b.v}. ${pairs[a.v + b.v] || ''}`.trim();
  }
  if (a.t !== b.t) {
    if (!a.t) return `${exp}: an extra final ${b.t} was heard — end the block open.`;
    if (!b.t) return `${exp}: the final ${a.t} was not heard — close the block on it.`;
    const tips = { 'ㄴㅇ': 'For ㄴ touch the tongue tip behind the teeth.', 'ㅇㄴ': 'For ㅇ keep the tongue tip down; raise the back of the tongue.', 'ㅁㄴ': 'For ㅁ close your lips at the end.', 'ㄴㅁ': 'For ㄴ keep the lips open.' };
    return `${exp}: the final ${a.t} sounded like ${b.t}. ${tips[a.t + b.t] || ''}`.trim();
  }
  return null;
}

// Compare a target with what the recogniser heard (all alternatives); the best match counts.
export function scoreSpeech(target, alts) {
  const want = [...hangulOnly(target)];
  let best = null;
  for (const alt of alts) {
    for (const r of readings(alt.text)) {
      const got = [...hangulOnly(r)];
      const { dist, ops } = align(want, got);
      const score = want.length ? Math.max(0, Math.round(100 * (1 - dist / Math.max(want.length, got.length)))) : 0;
      if (!best || score > best.score) best = { score, ops, heard: alt.text, confidence: alt.confidence };
    }
  }
  if (!best) return { score: 0, ops: want.map((s) => ({ t: 'del', exp: s })), heard: '', tips: [] };
  const tips = [];
  for (const op of best.ops) {
    if (op.t === 'sub') { const t = tipFor(op.exp, op.got); if (t && !tips.includes(t)) tips.push(t); }
    if (op.t === 'del' && tips.length < 4) tips.push(`${op.exp} was not heard.`);
  }
  // per-target-syllable marks for colouring the target text
  const marks = [];
  for (const op of best.ops) if (op.t !== 'ins') marks.push(op.t === 'ok');
  return { ...best, tips: tips.slice(0, 4), marks };
}

// Mark the target text's blocks for display: returns HTML-safe pieces [{ ch, ok }].
export function markTarget(target, marks) {
  let k = 0;
  return [...target].map((ch) => (isSyllable(ch) ? { ch, ok: marks[k++] ?? false } : { ch, ok: null }));
}
