// Progress: are you on pace for the exam? Words met against the plan, time studied, mock scores.
import '../lib/charts.js';
import { VOCAB } from '../data/vocab.js';
import { GRAMMAR } from '../data/grammar.js';
import { LESSONS } from '../data/lessons.js';
import { counts } from '../lib/srs.js';
import { pace, phaseBounds, streak } from '../lib/plan.js';
import { esc, head, localDate, addDays, daysBetween, fmtDate, parseDate, cssVar } from '../lib/ui.js';
import { letterMastery } from './hangul.js';

export default {
  render(root, _params, app) {
    const data = app.store.data;
    const today = localDate();
    const s = data.settings;
    const c = counts(data.cards);
    const p = pace(data, today);
    const days30 = Array.from({ length: 30 }, (_, k) => addDays(today, k - 29));
    const minutes = days30.map((d) => data.days[d]?.minutes || 0);
    const reviews = days30.map((d) => data.days[d]?.reviews || 0);
    const total30 = minutes.reduce((a, b) => a + b, 0);
    const letters = [...'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎㄲㄸㅃㅆㅉㅏㅑㅓㅕㅗㅛㅜㅠㅡㅣㅐㅒㅔㅖㅘㅙㅚㅝㅞㅟㅢ'];
    const solid = letters.filter((ch) => letterMastery(data, ch) === 2).length;
    const gPractised = GRAMMAR.filter((g) => data.grammar[g.id]?.sessions).length;
    const gAcc = (() => { let r = 0, t = 0; for (const g of Object.values(data.grammar)) { r += g.right || 0; t += g.total || 0; } return t ? Math.round((r / t) * 100) : null; })();
    const speechScores = Object.values(data.speech);
    const sAvg = speechScores.length ? Math.round(speechScores.reduce((a, b) => a + b, 0) / speechScores.length) : null;
    const topikStats = (section) => { let r = 0, t = 0; for (const [id, v] of Object.entries(data.topik)) if (id[0] === section) { t++; if (v.lastRight) r++; } return t ? `${r} of ${t}` : '—'; };

    // words met by date, against the plan line
    const { p3 } = phaseBounds(data);
    const start = s.startDate;
    const span = Math.max(7, Math.min(daysBetween(start, today) + 1, 120));
    const lineDays = Array.from({ length: span }, (_, k) => addDays(today, k - span + 1));
    const seenBy = (d) => { const t = parseDate(d).getTime() + 86400000; let n = 0; for (const cd of Object.values(data.cards)) if (cd.seen < t) n++; return n; };
    const actual = lineDays.map(seenBy);
    const planned = lineDays.map((d) => Math.min(VOCAB.length, Math.round((VOCAB.length * Math.min(Math.max(0, daysBetween(start, d)), p3)) / Math.max(1, p3))));

    root.innerHTML = `<div class="page">
      ${head('Progress', `${daysBetween(today, s.examDate)} days to the exam on ${esc(fmtDate(s.examDate))}. You have met ${p.seen} of ${VOCAB.length} words; the plan expects ${p.target} by today.`)}
      <div class="g12">
        <div class="tile s3"><span class="tile-label">Words met</span><span class="tile-value">${p.seen}<span class="unit">/ ${VOCAB.length}</span></span><span class="tile-cap">${p.diff >= 0 ? `${p.diff} ahead of the plan` : `${-p.diff} behind the plan`}</span></div>
        <div class="tile s3"><span class="tile-label">Known (7+ days)</span><span class="tile-value">${c.known}</span><span class="tile-cap">${c.learning} still settling</span></div>
        <div class="tile s3"><span class="tile-label">Studied, last 30 days</span><span class="tile-value">${Math.round(total30 / 6) / 10}<span class="unit">h</span></span><span class="tile-cap">${total30} min · streak ${streak(data, today)} days</span></div>
        <div class="tile s3"><span class="tile-label">Last mock test</span><span class="tile-value">${data.tests.length ? data.tests[data.tests.length - 1].total : '—'}<span class="unit">/ 200</span></span><span class="tile-cap">${data.tests.length ? esc(data.tests[data.tests.length - 1].level) : 'None taken yet'}</span></div>

        <section class="card s8"><div class="panel-head"><h2 class="section">Words met against the plan</h2><span class="meta">Plan: every word met three weeks before the exam</span></div><div class="chart" id="c-words"></div><div id="c-words-legend" class="small muted mt"></div></section>
        <section class="panel s4"><div class="panel-head"><h2 class="section">Skills</h2></div>
          <table class="data"><tbody>
            <tr><td>Hangul lessons</td><td class="num">${LESSONS.filter((l) => data.lessons[l.id]?.done).length}<span class="muted"> / ${LESSONS.length}</span></td></tr>
            <tr><td>Letters solid</td><td class="num">${solid}<span class="muted"> / ${letters.length}</span></td></tr>
            <tr><td>Grammar practised</td><td class="num">${gPractised}<span class="muted"> / ${GRAMMAR.length}</span></td></tr>
            <tr><td>Grammar accuracy</td><td class="num">${gAcc == null ? '—' : gAcc + '%'}</td></tr>
            <tr><td>Pronunciation, average best</td><td class="num">${sAvg == null ? '—' : sAvg + '%'}</td></tr>
            <tr><td>Listening questions, last try right</td><td class="num">${topikStats('L')}</td></tr>
            <tr><td>Reading questions, last try right</td><td class="num">${topikStats('R')}</td></tr>
            <tr><td>Blocks written</td><td class="num">${Object.values(data.writing).reduce((a, w) => a + w.total, 0)}</td></tr>
          </tbody></table></section>

        <section class="panel s6"><div class="panel-head"><h2 class="section">Minutes studied</h2><span class="meta">Last 30 days · goal ${s.goalMinutes} min</span></div><div class="chart" id="c-min"></div></section>
        <section class="panel s6"><div class="panel-head"><h2 class="section">Reviews done</h2><span class="meta">Last 30 days</span></div><div class="chart" id="c-rev"></div></section>
        ${data.tests.length >= 2 ? '<section class="panel s12"><div class="panel-head"><h2 class="section">Mock test scores</h2><span class="meta">Level 2 at 140</span></div><div class="chart" id="c-mock"></div></section>' : ''}
      </div></div>`;

    const label = (d) => parseDate(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
    const C = window.Charts;
    if (!C) return;
    const small = (vals) => (Math.max(...vals) < 5 ? [0, 5, 10] : null);
    C.line(root.querySelector('#c-words'), { labels: lineDays.map(label), series: [{ name: 'Words met', values: actual, colour: cssVar('--accent') }, { name: 'Plan', values: planned, colour: cssVar('--plan') }], height: 330, legend: root.querySelector('#c-words-legend'), yTicks: small([...actual, ...planned]) });
    C.bars(root.querySelector('#c-min'), { labels: days30.map(label), values: minutes, height: 170, highlight: 29, reference: { value: s.goalMinutes, label: 'Goal' } });
    C.bars(root.querySelector('#c-rev'), { labels: days30.map(label), values: reviews, height: 170, highlight: 29, yTicks: small(reviews) });
    if (data.tests.length >= 2) C.line(root.querySelector('#c-mock'), { labels: data.tests.map((t) => label(t.date)), series: [{ name: 'Total', values: data.tests.map((t) => t.total) }], height: 180, reference: { value: 140, label: 'Level 2' }, yTicks: [0, 50, 100, 150, 200] });
  },
};
