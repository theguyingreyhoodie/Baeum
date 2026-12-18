import { test } from 'node:test';
import assert from 'node:assert/strict';
import { syllableStrokes, jamoStrokes, matchStroke, judge, length } from '../web/js/lib/strokes.js';

// deterministic noise
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - 0.5; };
const wobble = (pts, amp = 2.2, shift = [0, 0]) => pts.map(([x, y]) => [x + rnd() * amp + shift[0], y + rnd() * amp + shift[1]]);

const JAMO = 'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎㄲㄸㅃㅆㅉㅏㅑㅓㅕㅗㅛㅜㅠㅡㅣㅐㅒㅔㅖㅘㅙㅚㅝㅞㅟㅢ';
const SYLL = '가나다라마바사아자차카타파하고누드르므브스으즈츠기각난밥값닭읽않없앉젊과궈의왜웨뭐왕원빵딸꽃쌀한국어배움';

test('every syllable in Unicode lays out without error', () => {
  for (let c = 0xac00; c <= 0xd7a3; c += 1) {
    const r = syllableStrokes(String.fromCharCode(c));
    assert.ok(r.strokes.length >= 2);
    for (const s of r.strokes) for (const [x, y] of s) assert.ok(x > -2 && x < 102 && y > -2 && y < 102, 'out of box ' + String.fromCharCode(c));
  }
});

test('noisy copies of every stroke are accepted', () => {
  const misses = [];
  for (const ch of [...JAMO, ...SYLL]) {
    const { strokes } = /[가-힣]/.test(ch) ? syllableStrokes(ch) : jamoStrokes(ch);
    strokes.forEach((s, i) => {
      for (let k = 0; k < 4; k++) {
        const drawn = wobble(s, 2.5, [rnd() * 6, rnd() * 6]);
        const r = matchStroke(drawn, s);
        if (!r.ok) misses.push(`${ch} stroke ${i + 1}: ${r.reason}`);
      }
    });
  }
  assert.deepEqual(misses, []);
});

test('reversed strokes are caught', () => {
  const missed = [];
  for (const ch of [...JAMO, ...SYLL]) {
    const { strokes } = /[가-힣]/.test(ch) ? syllableStrokes(ch) : jamoStrokes(ch);
    strokes.forEach((s, i) => {
      if (length(s) < 12) return; // a dot-like tick has no clear direction at this size
      const r = matchStroke([...s].reverse(), s);
      if (r.ok) missed.push(`${ch} stroke ${i + 1}`);
    });
  }
  assert.deepEqual(missed, []);
});

test('other strokes of the same character are rarely accepted', () => {
  let pairs = 0, confused = 0;
  const examples = [];
  for (const ch of [...JAMO, ...SYLL]) {
    const { strokes } = /[가-힣]/.test(ch) ? syllableStrokes(ch) : jamoStrokes(ch);
    for (let i = 0; i < strokes.length; i++) for (let j = 0; j < strokes.length; j++) {
      if (i === j) continue;
      pairs++;
      if (matchStroke(strokes[j], strokes[i]).ok) { confused++; if (examples.length < 12) examples.push(`${ch}: ${j + 1} as ${i + 1}`); }
    }
  }
  const rate = confused / pairs;
  if (examples.length) console.log('confusable (single comparison):', rate.toFixed(3), examples.join(', '));
  assert.ok(rate < 0.04, 'too many confusable pairs: ' + rate.toFixed(3));
});

test('judge accepts the due stroke and reports order mistakes', () => {
  const wrong = [];
  for (const ch of [...JAMO, ...SYLL]) {
    const { strokes } = /[가-힣]/.test(ch) ? syllableStrokes(ch) : jamoStrokes(ch);
    for (let i = 0; i < strokes.length; i++) {
      const ok = judge(wobble(strokes[i], 2, [rnd() * 4, rnd() * 4]), strokes, i);
      if (!ok.ok) wrong.push(`${ch}: stroke ${i + 1} rejected (${ok.reason}${ok.other != null ? ' ' + (ok.other + 1) : ''})`);
      for (let j = 0; j < strokes.length; j++) {
        if (j === i) continue;
        const r = judge(strokes[j], strokes, i);
        if (r.ok) wrong.push(`${ch}: stroke ${j + 1} accepted when ${i + 1} was due`);
      }
    }
  }
  assert.deepEqual(wrong, []);
});
