// End-to-end checks against a running server (default: the isolated test server on 4848).
// usage: node tools/e2e.mjs [baseURL]
import { launch } from './cdp.mjs';
import { execFileSync } from 'node:child_process';
import { writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { jamoStrokes, syllableStrokes } from '../web/js/lib/strokes.js';
import { SENTENCES } from '../web/js/data/sentences.js';

const BASE = process.argv[2] || 'http://localhost:4848';
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); };
const b = await launch();
const progress = async () => (await (await fetch(BASE + '/api/progress')).json()).progress;

try {
  // 0. a fresh data folder opens with the welcome dialog: finish it, so later strokes reach the page
  await b.go(BASE + '/#/', 1200);
  if (await b.eval(`!!document.querySelector('#ob-go')`)) { await b.click('#ob-go'); await b.sleep(500); }
  check('welcome: the first-run dialog is done', (await progress()).settings.onboarded === true);

  // 1. writing: a reversed stroke is rejected, the right stroke completes ㄱ
  await b.go(BASE + '/#/hangul/letter/' + encodeURIComponent('ㄱ'), 1200);
  await b.click('[data-act="trace"]');
  await b.sleep(300);
  const g = jamoStrokes('ㄱ').strokes[0];
  await b.stroke('.writer svg', [...g].reverse());
  let msg = await b.eval(`document.querySelector('#wmsg').textContent`);
  check('writing: a reversed stroke is caught', /direction|shape|place/i.test(msg), msg.slice(0, 70));
  await b.sleep(700);
  await b.stroke('.writer svg', g.flatMap((p, i) => (i ? [[(g[i - 1][0] + p[0]) / 2, (g[i - 1][1] + p[1]) / 2], p] : [p])));
  msg = await b.eval(`document.querySelector('#wmsg').textContent`);
  check('writing: the right stroke completes the letter', /Done|Clean/.test(msg), msg.slice(0, 70));

  // 2. writing a full syllable, stroke by stroke (한: 6 strokes)
  await b.go(BASE + '/#/write/text', 900);
  await b.eval(`(() => { const i = document.querySelector('input.ko-input'); i.focus(); })()`);
  await b.type('gks');
  await b.key('Enter', { code: 'Enter' });
  await b.sleep(500);
  const han = syllableStrokes('한').strokes;
  for (const s of han) await b.stroke('.writer svg', s);
  await b.sleep(200);
  msg = await b.eval(`document.querySelector('#wmsg').textContent`);
  check('writing: 한 traced stroke by stroke', /Done|Clean/.test(msg), msg.slice(0, 70));

  // 3. the Korean keyboard turns QWERTY keys into Hangul
  await b.go(BASE + '/#/speak/rules', 900);
  await b.eval(`(() => { const i = document.querySelector('input.ko-input'); i.value = ''; i.focus(); })()`);
  await b.type('dkssudgktpdy');
  await b.sleep(400);
  let v = await b.eval(`document.querySelector('input.ko-input').value`);
  check('keyboard: dkssudgktpdy types 안녕하세요', v === '안녕하세요', v);
  await b.eval(`(() => { const i = document.querySelector('input.ko-input'); i.blur(); i.value = ''; i.focus(); })()`);
  await b.type('rkatkgkqslek');
  await b.sleep(500);
  const said = await b.eval(`document.querySelector('#out').textContent`);
  check('sound rules: 감사합니다 is said [감사함니다]', said.includes('감사함니다'), said.replace(/\s+/g, ' ').slice(0, 60));

  // 4. learning new words creates cards that are saved to disk
  await b.go(BASE + '/#/words/learn', 1000);
  for (let k = 0; k < 3; k++) {
    await b.click('[data-act="got"]');
    const word = await b.eval(`document.querySelector('.ko-lg').textContent.trim()`);
    await b.click(`[data-id="${word}"]`);
    await b.click('[data-n]');
  }
  await b.sleep(1500);
  let p = await progress();
  check('words: three new words saved as cards', Object.keys(p.cards).length >= 3, `${Object.keys(p.cards).length} cards on disk`);

  // 5. building a sentence from tiles
  await b.go(BASE + '/#/sentences/build/all', 900);
  const en = await b.eval(`document.querySelector('.prompt-en').textContent`);
  const s = SENTENCES.find((x) => x.en === en);
  for (const t of s.tiles) await b.eval(`(() => { const btn = [...document.querySelectorAll('#bank .wtile')].find((x) => x.textContent === ${JSON.stringify(t)} && !x.classList.contains('used')); btn.click(); })()`);
  await b.click('[data-act="check"]');
  let fb = await b.eval(`document.querySelector('#fb .feedback')?.className || ''`);
  check('sentences: correct tiles are accepted', fb.includes('ok'), s.ko);

  // 6. a grammar drill answer gets feedback
  await b.go(BASE + '/#/grammar/past/drill', 900);
  const typed = await b.eval(`!!document.querySelector('input.ko-input')`);
  if (typed) { await b.eval(`document.querySelector('input.ko-input').focus()`); await b.type('rkTdjdy'); await b.key('Enter', { code: 'Enter' }); }
  else await b.click('[data-k="0"]');
  await b.sleep(300);
  fb = await b.eval(`document.querySelector('#fb .feedback')?.textContent || ''`);
  check('grammar: an answer gets feedback', fb.length > 0, fb.replace(/\s+/g, ' ').slice(0, 70));

  // 7. TOPIK practice question answered and explained
  await b.go(BASE + '/#/topik/practice', 1000);
  await b.click('[data-k="0"]');
  fb = await b.eval(`document.querySelector('#fb .feedback')?.textContent || ''`);
  check('TOPIK: an answer is explained', fb.length > 10, fb.slice(0, 70));

  // 8. a whole Hangul lesson can be completed
  await b.go(BASE + '/#/hangul/lesson/1', 900);
  for (let k = 0; k < 6; k++) await b.click('[data-next]');
  for (let k = 0; k < 8; k++) { await b.click('[data-opt]'); await b.click('[data-n]'); }
  for (let k = 0; k < 6; k++) { await b.click('[data-opt]'); await b.click('[data-n]'); }
  for (let k = 0; k < 12; k++) { if (!(await b.rect('[data-skip]'))) break; await b.click('[data-skip]'); }
  await b.sleep(1500);
  p = await progress();
  check('Hangul: lesson 1 completes and is saved', !!p.lessons['1']?.done, JSON.stringify(p.lessons['1'] || {}));

  // 9. reviews: the words just learned come back in a review session
  await b.go(BASE + '/#/words/review', 1000);
  const hasCard = await b.rect('[data-act="show"]');
  if (hasCard) { await b.click('[data-act="show"]'); await b.click('[data-grade="3"]'); }
  p = await progress();
  check('reviews: learning words come back and can be graded', !!hasCard, hasCard ? 'graded Good' : 'no card shown');

  // 10. mock test: listening plays twice
  await b.go(BASE + '/#/topik/mock', 900);
  let played = '';
  for (let k = 0; k < 30 && !/twice/.test(played); k++) { await b.sleep(500); played = await b.eval(`document.querySelector('#playing')?.textContent || ''`); }
  check('mock test: the first listening question plays twice', /twice/.test(played), played);
  const clock = await b.eval(`document.querySelector('#clock').textContent`);
  check('mock test: the timer runs', /Listening · (39|40):\d\d left/.test(clock), clock);

  // 11. progress charts draw with data
  await b.go(BASE + '/#/progress', 1200);
  const svgs = await b.eval(`document.querySelectorAll('.chart svg').length`);
  check('progress: charts are drawn', svgs >= 3, svgs + ' charts');

  // 12. voices: the server names the woman and the man, and the app uses them
  const { voices, roles } = await (await fetch(BASE + '/api/voices')).json();
  const label = (n) => voices.find((v) => v.name === n)?.label || n;
  const natural = voices.filter((v) => v.natural).map((v) => v.label);
  check('voices: the woman is Yuna, the man a male voice or Yuna lowered', /^Yuna/.test(label(roles.woman)) && (!roles.man || voices.find((v) => v.name === roles.man)?.gender === 'm'), `woman ${label(roles.woman)}, man ${roles.man ? label(roles.man) : 'Yuna lowered'}; natural: ${natural.join(', ') || 'none'}`);
  const set = (await progress()).settings;
  check('voices: the app uses them', set.voice === roles.woman && set.maleVoice === (roles.man || 'lowered') && set.voiceSeen === `${roles.woman}|${roles.man || 'lowered'}`, `voice ${label(set.voice)}, man ${label(set.maleVoice)}`);

  // 13. audio: both voices speak, and plain "Yuna" is served by the woman's voice
  const tts = async (text, voice, rate = 170) => {
    const r = await fetch(BASE + '/api/tts?text=' + encodeURIComponent(text) + '&voice=' + encodeURIComponent(voice) + '&rate=' + rate);
    return { ok: r.ok && r.headers.get('content-type') === 'audio/mp4', buf: Buffer.from(await r.arrayBuffer()) };
  };
  const w = await tts('안녕하세요', roles.woman);
  check(`audio: the woman (${label(roles.woman)}) speaks`, w.ok && w.buf.length > 5000, `${w.buf.length} bytes`);
  if (roles.man) {
    const m = await tts('네, 반갑습니다', roles.man);
    check(`audio: the man (${label(roles.man)}) speaks`, m.ok && m.buf.length > 5000, `${m.buf.length} bytes`);
  }
  const plain = await tts('안녕하세요', 'Yuna');
  check('audio: plain "Yuna" is served by the woman', plain.ok && plain.buf.equals(w.buf));

  // 14. who reads what in the app: a dialogue is woman then man; a word replayed goes to the other voice.
  // RECORD_TTS notes the voice of every audio the page creates (installed once per page load).
  const RECORD_TTS = `window.__tts = []; if (!window.__ttsRecorder) { window.__ttsRecorder = true; const A = window.Audio; window.Audio = function (src) { if (src) window.__tts.push(new URL(src, location.href).searchParams.get('voice')); return new A(src); }; }`;
  await b.go(BASE + '/#/settings', 1500);
  await b.eval(RECORD_TTS);
  await b.click('#s-test');
  await b.sleep(400);
  const man = roles.man || roles.woman;
  let heard = await b.eval(`window.__tts.slice()`);
  check('dialogue: the woman speaks, then the man', heard[0] === roles.woman, `first line: ${label(heard[0])}`);
  for (let i = 0; i < 40 && heard.length < 2; i++) { await b.sleep(250); heard = await b.eval(`window.__tts.slice()`); }
  check('dialogue: the second line is the man', heard[1] === man, `second line: ${label(heard[1])}`);
  await b.go(BASE + '/#/hangul/letter/' + encodeURIComponent('ㄴ'), 1200);
  await b.eval(RECORD_TTS);
  const sel = await b.eval(`(() => { const btn = document.querySelector('[data-say]'); if (!btn) return null; btn.id = 'e2e-say'; return btn.dataset.say; })()`);
  if (sel) {
    await b.click('#e2e-say'); await b.sleep(300); await b.click('#e2e-say'); await b.sleep(300);
    heard = await b.eval(`window.__tts.slice()`);
    check('words: playing a word again switches voice', heard.length >= 2 && heard[heard.length - 1] !== heard[heard.length - 2] && heard.slice(-2).every((v) => v === roles.woman || v === man), `${sel}: ${heard.map(label).join(' → ')}`);
  } else check('words: playing a word again switches voice', false, 'no play button on the letter page');

  // 15. slow: the server's slow reading is clearly longer; on a word, Slow repeats the voice just heard
  // (each file carries a fixed header, so the length is read with macOS's afinfo, not from the size)
  const seconds = (buf) => {
    const f = join(tmpdir(), `baeum-e2e-${process.pid}-${Math.random().toString(36).slice(2)}.m4a`);
    writeFileSync(f, buf);
    try { return +(/estimated duration: ([\d.]+)/.exec(execFileSync('afinfo', [f], { encoding: 'utf8' }))?.[1] || 0); } finally { rmSync(f, { force: true }); }
  };
  const normal = await tts('감사합니다', roles.woman);
  const slowR = await fetch(BASE + '/api/tts?text=' + encodeURIComponent('감사합니다') + '&voice=' + encodeURIComponent(roles.woman) + '&rate=170&slow=1');
  const [tNormal, tSlow] = [seconds(normal.buf), seconds(Buffer.from(await slowR.arrayBuffer()))];
  check('slow: the slow reading is at least 1.3 times as long', slowR.ok && tNormal > 0 && tSlow > tNormal * 1.3, `${tNormal.toFixed(2)} s → ${tSlow.toFixed(2)} s`);
  await b.go(BASE + '/#/hangul/letter/' + encodeURIComponent('ㄷ'), 1200);
  await b.eval(RECORD_TTS);
  const word = await b.eval(`(() => { const slow = document.querySelector('[data-say][data-slow]'); if (!slow) return null; slow.id = 'e2e-slow'; const play = [...document.querySelectorAll('[data-say]:not([data-slow])')].find((x) => x.dataset.say === slow.dataset.say); play.id = 'e2e-play'; return slow.dataset.say; })()`);
  if (word) {
    await b.click('#e2e-play'); await b.sleep(300); await b.click('#e2e-slow'); await b.sleep(300);
    heard = await b.eval(`window.__tts.slice()`);
    check('slow: Slow repeats the voice just heard', heard.length >= 2 && heard[heard.length - 1] === heard[heard.length - 2], `${word}: ${heard.map(label).join(' → ')}`);
  } else check('slow: Slow repeats the voice just heard', false, 'no Slow button next to the example word');
  const letterSlow = await b.eval(`[...document.querySelectorAll('[data-slow]')].map((x) => x.dataset.say).filter((t) => [...t].length < 2)`);
  check('slow: no Slow button on single letters or syllables', letterSlow.length === 0, letterSlow.join(' '));
  const exLine = await b.eval(`[...document.querySelectorAll('.actions')].find((a) => a.querySelector('[data-slow]'))?.textContent.replace('Slow', '').trim() || ''`);
  check('Hangul: the example word shows its pronunciation by syllable', /[a-z]+(-[a-z]+)+/.test(exLine), exLine);

  // 16. appearance: Settings switches the theme, and Match the Mac follows the system
  await b.go(BASE + '/#/settings', 1200);
  const pickTheme = async (v) => { await b.eval(`(() => { const s = document.querySelector('#s-theme'); s.value = '${v}'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`); await b.sleep(200); return b.eval(`document.documentElement.dataset.theme + ' ' + getComputedStyle(document.body).backgroundColor`); };
  const darkNow = await pickTheme('dark'), lightNow = await pickTheme('light');
  await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
  const followNow = await pickTheme('system');
  await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] }); await b.sleep(200);
  const followBack = await b.eval(`document.documentElement.dataset.theme`);
  check('appearance: Dark and Light switch the page', darkNow.startsWith('dark rgb(19, 20, 18)') && lightNow.startsWith('light rgb(255, 255, 255)'), `${darkNow} / ${lightNow}`);
  check('appearance: Match the Mac follows the system', followNow.startsWith('dark') && followBack === 'light', `${followNow.split(' ')[0]} → ${followBack}`);
  check('appearance: the choice is saved', (await progress()).settings.theme === 'system');

  // 17. romanization: Settings squashes it (agi) or splits it by syllable (a-gi), on every screen
  const toggleSyl = async (on) => { await b.go(BASE + '/#/settings', 1000); await b.eval(`(() => { const t = document.querySelector('#s-rrsyl'); if (t.checked !== ${on}) t.click(); })()`); await b.sleep(1300); };
  const exampleRR = async () => { await b.go(BASE + '/#/hangul/letter/' + encodeURIComponent('ㅏ'), 1000); return b.eval(`[...document.querySelectorAll('.rr')].map((x) => x.textContent).find((t) => /^a.?gi$/.test(t)) || ''`); };
  await toggleSyl(false);
  const squashed = await exampleRR(), savedOff = (await progress()).settings.rrSyllables;
  await toggleSyl(true);
  const split = await exampleRR(), savedOn = (await progress()).settings.rrSyllables;
  check('romanization: off squashes 아기 into agi, and it is saved', squashed === 'agi' && savedOff === false, `${squashed} (saved ${savedOff})`);
  check('romanization: on splits 아기 into a-gi, and it is saved', split === 'a-gi' && savedOn === true, `${split} (saved ${savedOn})`);

  check('no script errors in the page', b.logs.length === 0, b.logs.join(' | ').slice(0, 300));
} catch (e) {
  check('e2e run', false, e.stack);
} finally {
  await b.close();
}
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
