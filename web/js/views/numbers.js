// Numbers: prices, times, ages, dates and counters — read them, and hear them and write the digits.
import { sino, native, withCounter, time, price, month, sameReading } from '../lib/numbers.js';
import { sayBtn, sayWord, bindSay } from '../lib/widgets.js';
import * as speech from '../lib/speech.js';
import { esc, head, shuffle, pick, fmtNum } from '../lib/ui.js';

const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const uniq = (arr) => [...new Set(arr)];

// Each maker returns { show, reading, wrong: [likely mistakes], digits (what to type when listening), en }
const MAKERS = {
  price() {
    const n = pick([rand(1, 9) * 1000 + pick([0, 500]), rand(1, 9) * 10000 + rand(0, 9) * 1000, rand(10, 99) * 100, rand(11, 30) * 1000, rand(1, 5) * 100000]);
    const r = price(n);
    const wrong = uniq([
      n >= 10000 && n < 20000 ? '일' + r : sino(n * 10) + ' 원', // 만 never takes 일; place value slips
      sino(n + (n >= 10000 ? 1000 : 100)) + ' 원',
      sino(Math.round(n / 10)) + ' 원',
      sino(n * 10) + ' 원',
    ]).filter((x) => !sameReading(x, r));
    return { show: `${fmtNum(n)}원`, reading: r, wrong, digits: String(n), en: 'a price' };
  },
  time() {
    const h = rand(1, 12), m = pick([0, 5, 10, 15, 20, 30, 40, 45, 50]);
    const r = time(h, m);
    const wrong = uniq([
      `${sino(h)} 시${m ? ' ' + sino(m) + ' 분' : ''}`,
      `${native(h, true)} 시${m ? ' ' + native(m, true) + ' 분' : ''}`,
      `${sino(h)} 시${m ? ' ' + native(m, true) + ' 분' : ''}`,
    ]).filter((x) => !sameReading(x, r));
    return { show: `${h}:${String(m).padStart(2, '0')}`, reading: r, wrong, digits: `${h}:${String(m).padStart(2, '0')}`, en: 'a time' };
  },
  age() {
    const n = rand(5, 45);
    const r = withCounter(n, '살');
    return { show: `${n}살`, reading: r, wrong: uniq([`${sino(n)} 살`, `${native(n)} 살`, `${native(n + 1, true)} 살`]).filter((x) => !sameReading(x, r)), digits: String(n), en: 'an age' };
  },
  date() {
    const m = rand(1, 12), d = rand(1, 31);
    const r = `${month(m)} ${sino(d)} 일`;
    const naive = `${sino(m)}월 ${sino(d)} 일`;
    return { show: `${m}월 ${d}일`, reading: r, wrong: uniq([naive, `${month(m)} ${native(Math.min(d, 9) || 1, true)} 일`, `${month(m === 12 ? 1 : m + 1)} ${sino(d)} 일`]).filter((x) => !sameReading(x, r)), digits: `${m}/${d}`, en: 'a date' };
  },
  count() {
    const [noun, c, en] = pick([['사과', '개', 'apples'], ['사람', '명', 'people'], ['커피', '잔', 'coffees'], ['책', '권', 'books'], ['표', '장', 'tickets'], ['고양이', '마리', 'cats'], ['맥주', '병', 'bottles of beer'], ['학생', '명', 'students']]);
    const n = rand(1, 12);
    const r = `${noun} ${withCounter(n, c)}`;
    return { show: `${noun} ${n}${c}`, reading: r, wrong: uniq([`${noun} ${sino(n)} ${c}`, `${noun} ${native(n)} ${c}`, `${noun} ${withCounter(n === 12 ? 11 : n + 1, c)}`]).filter((x) => !sameReading(x, r)), digits: String(n), en };
  },
  floor() {
    const n = rand(1, 25);
    const r = withCounter(n, '층');
    return { show: `${n}층`, reading: r, wrong: uniq([`${native(n, true)} 층`, `${sino(n + 1)} 층`]).filter((x) => !sameReading(x, r)), digits: String(n), en: 'a floor' };
  },
};

export default {
  render(root, _params, app) {
    const store = app.store;
    const offSay = bindSay(root);
    let round = 0, right = 0;
    const ROUNDS = 12;
    root.innerHTML = `<div class="page">
      ${head('Numbers', 'Two number systems: native (하나, 둘) for things, people, hours and age; Sino-Korean (일, 이) for minutes, money, dates and floors.', `<a class="btn ghost" href="#/grammar/numbers">The rules</a>`)}
      <div id="body"></div></div>`;
    const body = root.querySelector('#body');

    function show() {
      if (round >= ROUNDS) return finish();
      const kind = pick(Object.keys(MAKERS));
      const q = MAKERS[kind]();
      const listening = round % 3 === 2;
      if (listening) return listen(q);
      const opts = shuffle([q.reading, ...q.wrong.slice(0, 3)]);
      body.innerHTML = `<div class="stage">
        <div class="stage-top"><span>How do you say ${esc(q.en)}?</span><span class="num">${round + 1} of ${ROUNDS} · ${right} right</span></div>
        <div class="stage-center"><p class="ko-xl" lang="ko" style="font-size:72px">${esc(q.show)}</p></div>
        <div class="choices">${opts.map((o, k) => `<button class="choice ko" data-o="${esc(o)}"><span class="n">${k + 1}</span><span lang="ko">${esc(o)}</span></button>`).join('')}</div>
        <div id="fb" aria-live="polite"></div></div>`;
      body.querySelectorAll('[data-o]').forEach((b) => b.addEventListener('click', () => {
        const ok = b.dataset.o === q.reading;
        body.querySelectorAll('[data-o]').forEach((x) => { x.disabled = true; if (x.dataset.o === q.reading) x.classList.add('right'); });
        if (!ok) b.classList.add('wrong');
        mark(ok, q);
        speech.speak(q.reading);
        body.querySelector('#fb').innerHTML = `<div class="feedback ${ok ? 'ok' : 'no'}">${ok ? 'Right' : 'It is'}: ${sayWord(q.reading)} <span class="ko-ans" lang="ko">${esc(q.reading)}</span></div><div class="actions end mt"><button class="btn primary" data-n>Next</button></div>`;
        body.querySelector('[data-n]').onclick = () => { round++; show(); };
        body.querySelector('[data-n]').focus();
      }));
    }
    function listen(q) {
      body.innerHTML = `<div class="stage">
        <div class="stage-top"><span>Listen and write the ${esc(q.en)} in digits${q.digits.includes(':') ? ' (like 3:30)' : q.digits.includes('/') ? ' (month/day, like 6/10)' : ''}</span><span class="num">${round + 1} of ${ROUNDS} · ${right} right</span></div>
        <div class="stage-center"><div class="actions center">${sayWord(q.reading, { big: true, label: 'Play again' })}</div></div>
        <div class="input-row" style="max-width:420px;margin:0 auto"><label class="sr" for="dg">Digits</label><input id="dg" class="input" inputmode="numeric" autocomplete="off" style="flex:1;font-size:22px;height:52px"><button class="btn primary" data-act="check">Check</button></div>
        <div id="fb" aria-live="polite"></div></div>`;
      speech.speak(q.reading);
      const inp = body.querySelector('#dg');
      inp.focus();
      const check = () => {
        const v = inp.value.replace(/[\s,원]/g, '').replace('.', ':');
        if (!v) return;
        const ok = v === q.digits.replace(/,/g, '') || (q.digits.includes(':') && v.replace(/^0/, '') === q.digits);
        inp.disabled = true;
        mark(ok, q);
        body.querySelector('#fb').innerHTML = `<div class="feedback ${ok ? 'ok' : 'no'}">${ok ? 'Right' : `It was ${esc(q.show)}`}: <span class="ko-ans" lang="ko">${esc(q.reading)}</span></div><div class="actions end mt"><button class="btn primary" data-n>Next</button></div>`;
        body.querySelector('[data-n]').onclick = () => { round++; show(); };
        body.querySelector('[data-n]').focus();
      };
      body.querySelector('[data-act="check"]').onclick = check;
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') check(); });
    }
    function mark(ok, q) {
      if (ok) right++;
      ok ? store.data.numbers.right++ : store.data.numbers.wrong++;
      if (!ok) store.mistake('number', q.show, `${q.show} = ${q.reading}`);
      store.bump('numbers');
    }
    function finish() {
      app.complete('numbers');
      const t = store.data.numbers;
      body.innerHTML = `<div class="stage"><div class="stage-center" style="padding:28px 0;gap:14px"><p class="ko-lg" lang="ko">${right >= 10 ? '완벽해요' : '좋아요'}</p>
        <p class="lead">${right} of ${ROUNDS} this round · ${t.right} of ${t.right + t.wrong} in all.</p>
        <div class="actions center"><button class="btn primary" data-again>Another round</button><a class="btn" href="#/today">Today</a></div></div></div>`;
      body.querySelector('[data-again]').onclick = () => { round = 0; right = 0; show(); };
    }
    show();
    return () => { offSay(); speech.stop(); };
  },
};
