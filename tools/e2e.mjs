// End-to-end checks against a running server (default: the isolated test server on 4848).
// usage: node tools/e2e.mjs [baseURL]
import { launch } from './cdp.mjs';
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

  // 12. audio: the server speaks Korean
  const r = await fetch(BASE + '/api/tts?text=' + encodeURIComponent('안녕하세요') + '&voice=Yuna&rate=170');
  const buf = await r.arrayBuffer();
  check('audio: the Mac voice returns speech', r.ok && r.headers.get('content-type') === 'audio/mp4' && buf.byteLength > 5000, `${buf.byteLength} bytes`);
  const r2 = await fetch(BASE + '/api/tts?text=' + encodeURIComponent('네, 반갑습니다') + '&voice=' + encodeURIComponent('Reed (Korean (South Korea))'));
  check('audio: the second (male) voice works', r2.ok && (await r2.arrayBuffer()).byteLength > 5000);

  // 13. voices: the best Yuna is listed first and chosen; with Premium or Enhanced the man is her, lowered
  const { voices } = await (await fetch(BASE + '/api/voices')).json();
  const best = voices[0], rank = { Premium: 0, Enhanced: 1, '': 2 };
  check('voices: Yuna is listed first, best download first', best?.base === 'Yuna' && voices.filter((v) => v.base === 'Yuna').every((v) => rank[v.quality] >= rank[best.quality]), voices.map((v) => v.label).join(', '));
  const set = (await progress()).settings;
  check('voices: the app uses the best Yuna', (best.quality ? set.voice === best.name : set.voice === 'Yuna') && set.voiceSeen === best.name, `voice ${set.voice}`);
  if (best.quality) check('voices: the man is Yuna lowered', set.maleVoice === 'lowered', `male ${set.maleVoice}`);
  if (best.quality) {
    const plain = await (await fetch(BASE + '/api/tts?text=' + encodeURIComponent('만나서 반갑습니다') + '&voice=Yuna&rate=170')).arrayBuffer();
    const named = await (await fetch(BASE + '/api/tts?text=' + encodeURIComponent('만나서 반갑습니다') + '&voice=' + encodeURIComponent(best.name) + '&rate=170')).arrayBuffer();
    check(`voices: plain "Yuna" is served by ${best.label}`, plain.byteLength === named.byteLength && Buffer.from(plain).equals(Buffer.from(named)));
  }

  check('no script errors in the page', b.logs.length === 0, b.logs.join(' | ').slice(0, 300));
} catch (e) {
  check('e2e run', false, e.stack);
} finally {
  await b.close();
}
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
