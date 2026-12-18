// Today: what to study now, and whether the plan is on track for the exam.
import { esc, localDate, addDays, daysBetween, fmtDate, fmtNum, parseDate, ICON } from '../lib/ui.js';
import { todayPlan, phaseOf, phaseBounds, pace, streak, PHASES, lessonsDone } from '../lib/plan.js';
import { counts, dueCount } from '../lib/srs.js';
import { VOCAB } from '../data/vocab.js';
import { LESSONS } from '../data/lessons.js';
import { grammarById } from '../data/grammar.js';

function greetingWord() {
  const h = new Date().getHours();
  return h < 5 ? 'Late night' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export default {
  render(root, _params, app) {
    const data = app.store.data;
    const s = data.settings;
    const today = localDate();
    const left = daysBetween(today, s.examDate);
    const plan = todayPlan(data, today);
    const phase = phaseOf(data, today);
    const c = counts(data.cards);
    const due = dueCount(data.cards);
    const day = app.store.day();
    const st = streak(data, today);
    const p = pace(data, today);
    const minutesPlanned = plan.tasks.filter((t) => !t.done).reduce((a, t) => a + t.minutes, 0);
    const name = s.name ? `, ${esc(s.name)}` : '';

    let finding;
    if (left < 0) finding = 'Your exam date has passed. Set the next one in Settings.';
    else if (due > 0) finding = `<strong>${due} ${due === 1 ? 'word is' : 'words are'} due</strong>. Clear them first: each takes a few seconds.`;
    else if (phase.n === 1) finding = `<strong>Hangul lesson ${Math.min(LESSONS.length, lessonsDone(data) + 1)} of ${LESSONS.length}</strong> is next. Reading Hangul comes before everything else.`;
    else if (p.diff < -20) finding = `You have met <strong>${p.seen}</strong> words; the plan expects ${p.target} by today. Add a few new words to catch up.`;
    else finding = `You have met <strong>${p.seen}</strong> words, ${p.diff >= 0 ? `${p.diff} ahead of` : `${-p.diff} behind`} the plan.`;

    const nextTask = plan.tasks.find((t) => !t.done);
    root.innerHTML = `
      <div class="page home">
        <h1 class="greeting">${greetingWord()}${name} — ${left >= 0 ? `${left} days to TOPIK&nbsp;I.` : 'exam day has passed.'}</h1>
        <p class="greeting-line">${esc(parseDate(today).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }))}. Phase ${phase.n} of 3: ${esc(phase.name)}. ${finding}</p>

        <div class="g12" style="margin-top:44px">
          <div class="tile s3"><span class="tile-label">Due for review</span><span class="tile-value">${due}</span><span class="tile-cap">${due ? 'Words come back here when it is time' : 'Nothing due right now'}</span></div>
          <div class="tile s3"><span class="tile-label">Words met</span><span class="tile-value">${fmtNum(c.known + c.learning)}<span class="unit">/ ${fmtNum(VOCAB.length)}</span></span><span class="tile-cap">${c.known} known for a week or more</span></div>
          <div class="tile s3"><span class="tile-label">Studied today</span><span class="tile-value">${day.minutes}<span class="unit">min</span></span><span class="tile-cap">Goal ${s.goalMinutes} min</span></div>
          <div class="tile s3"><span class="tile-label">Streak</span><span class="tile-value">${st}<span class="unit">${st === 1 ? 'day' : 'days'}</span></span><span class="tile-cap">${st ? 'Study five minutes a day to keep it' : 'Starts with five minutes today'}</span></div>

          <section class="panel s8" aria-labelledby="session-h">
            <div class="panel-head"><h2 class="section" id="session-h">Today's session</h2>
              <div class="actions"><span class="meta num">${minutesPlanned ? `About ${minutesPlanned} min left` : 'All done for today'}</span>${nextTask ? `<a class="btn primary small" href="${nextTask.route}">Start: ${esc(nextTask.title.split(':')[0])}</a>` : ''}</div></div>
            <div class="rows">${plan.tasks.map((t) => `
              <a class="row ${t.done ? 'done' : ''}" href="${t.route}">
                <span aria-hidden="true" style="width:22px;height:22px;border-radius:50%;display:grid;place-items:center;flex:none;${t.done ? 'background:var(--text);color:var(--on-ink)' : 'border:1.5px solid var(--control)'}">${t.done ? ICON.check.replace('<svg', '<svg width="12" height="12"') : ''}</span>
                <span class="grow"><span class="row-title">${esc(t.title)}</span><span class="row-sub" style="display:block">${esc(t.detail)}</span></span>
                <span class="small muted num" style="flex:none">${t.done ? 'Done' : t.minutes ? `${t.minutes} min` : ''}</span>
              </a>`).join('')}</div>
            ${comingUp(data, plan.tasks.length)}
          </section>

          <div class="s4 stack">
            <section class="panel" aria-labelledby="week-h">
              <div class="panel-head"><h2 class="section" id="week-h">This week</h2></div>
              ${weekChart(data, today)}
              ${weekStats(data, today)}
            </section>
            <section class="panel" style="flex:1" aria-labelledby="weak-h">
              ${weakSpots(data, Math.max(1, Math.min(5, plan.tasks.length - 2)))}
            </section>
          </div>

          <section class="panel s12" aria-labelledby="runway-h">
            <div class="panel-head"><h2 class="section" id="runway-h">Exam runway</h2><span class="meta">${esc(fmtDate(s.startDate, { day: 'numeric', month: 'short' }))} to the exam on ${esc(fmtDate(s.examDate, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }))}</span></div>
            ${runway(data, today)}
          </section>
        </div>
      </div>`;
  },
};

function weekChart(data, today) {
  const t = parseDate(today);
  const monday = new Date(t); monday.setDate(t.getDate() - ((t.getDay() + 6) % 7));
  const days = [];
  for (let i = 0; i < 7; i++) { const d = new Date(monday); d.setDate(monday.getDate() + i); days.push(localDate(d)); }
  const mins = days.map((d) => data.days[d]?.minutes || 0);
  const max = Math.max(data.settings.goalMinutes, ...mins);
  return `<div class="week" role="img" aria-label="Minutes studied each day this week: ${mins.join(', ')}">${days.map((d, i) => {
    const m = mins[i];
    const h = m ? Math.max(4, Math.round((m / max) * 72)) : 0;
    return `<div class="${d === today ? 'today' : ''}" title="${m} min">${m ? `<b style="height:${h}px"></b>` : '<b class="zero"></b>'}<span>${'MTWTFSS'[i]}</span></div>`;
  }).join('')}</div>`;
}
function weekStats(data, today) {
  const t = parseDate(today);
  const sum = { minutes: 0, reviews: 0, learned: 0, writing: 0, speaking: 0, grammar: 0, sentences: 0, listening: 0, reading: 0 };
  for (let i = 0; i <= (t.getDay() + 6) % 7; i++) {
    const d = new Date(t); d.setDate(t.getDate() - i);
    const x = data.days[localDate(d)];
    if (x) for (const k in sum) sum[k] += x[k] || 0;
  }
  const rows = [['Minutes', sum.minutes], ['Reviews', sum.reviews], ['New words', sum.learned], ['Answers in drills', sum.grammar + sum.sentences + sum.listening + sum.reading + sum.writing + sum.speaking]];
  return `<table class="data" style="margin-top:14px"><tbody>${rows.map(([k, v]) => `<tr><td style="padding:7px 0" class="${v ? '' : 'muted'}">${k}</td><td class="num" style="padding:7px 0">${v}</td></tr>`).join('')}</tbody></table>`;
}

// The runway: one bar per day from the first day to the exam, coloured by minutes studied,
// with today ringed, the month starts marked, and the three phases underneath.
function runway(data, today) {
  const s = data.settings;
  const start = s.startDate, exam = s.examDate;
  const total = Math.max(1, daysBetween(start, exam));
  const { p2, p3 } = phaseBounds(data);
  const elapsed = Math.min(total, Math.max(0, daysBetween(start, today)));
  let studied = 0;
  const cells = [], months = [];
  for (let i = 0; i <= total; i++) {
    const d = addDays(start, i);
    const m = data.days[d]?.minutes || 0;
    const lvl = m >= s.goalMinutes ? 'l3' : m >= 20 ? 'l2' : m >= 5 ? 'l1' : '';
    if (m >= 5 && i <= elapsed) studied++;
    const cls = [lvl, d === today ? 'today' : '', d === exam ? 'exam' : '', i > elapsed ? 'future' : ''].filter(Boolean).join(' ');
    cells.push(`<i class="${cls}" title="${esc(fmtDate(d, { weekday: 'short', day: 'numeric', month: 'short' }))}${m ? ` · ${m} min` : ''}${d === exam ? ' · exam' : ''}"></i>`);
    if (d.endsWith('-01') || i === 0) months.push(`<span style="grid-row:1;grid-column:${i + 1} / span ${Math.min(14, total + 1 - i)}">${esc(parseDate(d).toLocaleDateString('en-GB', { month: 'short' }))}</span>`);
  }
  const ph = phaseOf(data, today);
  const col = (a, b) => `grid-column:${a + 1} / ${Math.max(a + 2, b + 1)}`;
  return `<div class="runway" style="grid-template-columns:repeat(${total + 1},minmax(0,1fr))" role="img" aria-label="${studied} of ${elapsed + 1} days studied; ${total - elapsed} days to the exam">${cells.join('')}</div>
    <div class="runway-months" style="grid-template-columns:repeat(${total + 1},minmax(0,1fr))">${months.join('')}</div>
    <div class="runway-phases" style="grid-template-columns:repeat(${total + 1},minmax(0,1fr))">
      <div class="${ph.n === 1 ? 'now' : ''}" style="${col(0, p2)}">Hangul and sounds</div>
      <div class="${ph.n === 2 ? 'now' : ''}" style="${col(p2, p3)}">Words and grammar</div>
      <div class="${ph.n === 3 ? 'now' : ''}" style="${col(p3, total + 1)}">Mock tests</div>
    </div>
    <p class="small muted" style="margin-top:12px">${studied} of ${elapsed + 1} ${elapsed ? 'days' : 'day'} studied so far, ${total - elapsed} to go. A bar darkens as you get closer to the ${s.goalMinutes}-minute goal; the black bar is the exam.</p>`;
}

// When today's list is short, show what the plan brings next (dates from the phase bounds).
function comingUp(data, n) {
  if (n > 5) return '';
  const s = data.settings;
  const { p2, p3 } = phaseBounds(data);
  const today = localDate();
  const ph = phaseOf(data, today);
  const items = [];
  if (ph.n === 1) items.push([addDays(s.startDate, p2), 'Words and grammar', 'A grammar point a day, sentence building and TOPIK questions join the list.']);
  if (ph.n <= 2) items.push([addDays(s.startDate, p3), 'Mock tests', 'Timed listening and reading tests; new words stop and reviews continue.']);
  items.push([s.examDate, 'TOPIK I', 'Exam day.']);
  return `<p class="small muted" style="margin:18px 0 10px">Coming up in your plan</p><div class="rows">${items.slice(0, Math.max(1, 7 - n)).map(([d, t, sub]) => `<div class="row" style="background:transparent;min-height:56px"><span class="grow"><span class="row-title">${esc(t)}</span><span class="row-sub" style="display:block">${esc(sub)}</span></span><span class="small muted num">${esc(fmtDate(d, { day: 'numeric', month: 'short' }))}</span></div>`).join('')}</div>`;
}

function weakSpots(data, limit = 5) {
  const since = Date.now() - 14 * 86400000;
  const groups = new Map();
  for (const m of data.mistakes) {
    if (m.at < since) continue;
    const k = m.kind + '|' + m.key;
    const g = groups.get(k) || { ...m, n: 0 };
    g.n++;
    groups.set(k, g);
  }
  const top = [...groups.values()].sort((a, b) => b.n - a.n).slice(0, limit);
  if (!top.length) {
    const traps = [['은/는', '은/는 or 이/가', 'Topic or subject: the most missed particle pair', '#/grammar/i-ga'], ['못', '안 or 못', '"Don\'t" against "can\'t"', '#/grammar/mot'], ['세 시', '세 시, 삼십 분', 'Native hours, Sino-Korean minutes', '#/numbers'], ['거기', 'ㅓ or ㅗ', '거기 (there) against 고기 (meat)', '#/speak/pairs/eo-o'], ['니까', '-아서 or -(으)니까', 'Only -(으)니까 goes before a request', '#/grammar/nikka']];
    return `<div class="panel-head"><h2 class="section" id="weak-h">Weak spots</h2><span class="meta">None yet</span></div>
      <p class="small muted" style="margin-bottom:12px">Your mistakes will collect here. Until then, common TOPIK I traps:</p>
      <div class="rows">${traps.slice(0, limit).map(([chip, t, sub, href]) => `<a class="row" href="${href}" style="min-height:52px"><span class="ko-chip" lang="ko" style="font-size:16px;min-width:52px">${esc(chip)}</span><span class="grow"><span class="row-title" lang="ko">${esc(t)}</span><span class="row-sub" style="display:block">${esc(sub)}</span></span></a>`).join('')}</div>`;
  }
  const route = { word: '#/words', letter: '#/write/letters', sound: '#/speak', grammar: '#/grammar', sentence: '#/sentences', topik: '#/topik', number: '#/numbers' };
  const label = { word: 'Word', letter: 'Writing', sound: 'Pronunciation', grammar: 'Grammar', sentence: 'Sentence', topik: 'TOPIK', number: 'Numbers' };
  return `<div class="panel-head"><h2 class="section" id="weak-h">Weak spots</h2><span class="meta">Last 14 days</span></div><div class="rows">${top.map((g) => `<a class="row" href="${g.kind === 'grammar' ? '#/grammar/' + encodeURIComponent(g.key) : route[g.kind] || '#/today'}" style="min-height:52px">
    <span class="ko-chip" lang="ko">${esc((() => { const k = g.kind === 'grammar' ? grammarById.get(g.key)?.ko || g.key : g.kind === 'topik' ? (g.key[0] === 'L' ? '듣기' : '읽기') : g.key; return k.length <= 5 ? k : k.slice(0, 4) + '…'; })())}</span>
    <span class="grow"><span class="row-title">${esc(g.detail || g.key)}</span><span class="row-sub" style="display:block">${label[g.kind] || g.kind}</span></span>
    <span class="small muted num">${g.n}×</span></a>`).join('')}</div>`;
}
