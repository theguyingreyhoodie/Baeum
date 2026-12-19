// Settings: the exam and the plan, sound, typing and writing, and your data.
import { esc, head, localDate, daysBetween, fmtDate, toast, dialog } from '../lib/ui.js';
import { newWordsPerDay } from '../lib/plan.js';
import * as speech from '../lib/speech.js';

export default {
  render(root, _params, app) {
    const store = app.store;
    const s = store.data.settings;
    const section = (title, help, inner) => `<div class="g12" style="padding:28px 0;border-top:1px solid var(--rule)">
      <div class="s4"><h2 style="font-size:16px;font-weight:500">${title}</h2><p class="small muted" style="margin-top:6px;line-height:18px">${help}</p></div>
      <div class="s8 panel stack" style="background:var(--surface);border-radius:16px;padding:16px 18px">${inner}</div></div>`;
    root.innerHTML = `<div class="page">
      ${head('Settings', 'Changes save as you make them.', '<span class="small muted" id="saved" aria-live="polite"></span>')}
      ${section('Exam and plan', `The plan counts back from the exam: ${daysBetween(localDate(), s.examDate)} days left. New words per day are set from the words still to meet and the days before the last three weeks.`, `
        <div class="field"><label for="s-exam">Exam date</label><input class="input" type="date" id="s-exam" value="${esc(s.examDate)}"><span class="help">Check it on topik.go.kr. TOPIK I runs several times a year.</span></div>
        <div class="field"><label for="s-target">Target</label><select class="input" id="s-target"><option ${s.target === 'Level 1' ? 'selected' : ''}>Level 1</option><option ${s.target === 'Level 2' ? 'selected' : ''}>Level 2</option></select></div>
        <div class="field"><label for="s-new">New words a day</label><input class="input" type="number" min="0" max="60" id="s-new" value="${s.newPerDay}"><span class="help">0 = automatic (today: ${newWordsPerDay(store.data)}).</span></div>
        <div class="field"><label for="s-goal">Minutes a day</label><input class="input" type="number" min="10" max="300" step="5" id="s-goal" value="${s.goalMinutes}"></div>
        <div class="field"><label for="s-name">Your name (for the greeting)</label><input class="input" id="s-name" value="${esc(s.name)}" maxlength="30"></div>`)}
      ${section('Sound', 'Korean audio comes from two natural voices on your Mac: Yuna (Premium), a woman, and Siri Voice 1, a man. If one is missing, download it in System Settings → Accessibility → Read & Speak (Spoken Content on older macOS) → System voice → Manage Voices → Korean, then restart Baeum.', `
        <div class="field"><label for="s-words">Words and sentences</label><select class="input" id="s-words">${[['both', 'Both voices, taking turns'], ['woman', 'Only the woman'], ['man', 'Only the man']].map(([v, t]) => `<option value="${v}" ${(s.wordVoice || 'both') === v ? 'selected' : ''}>${t}</option>`).join('')}</select><span class="help">Taking turns, each play goes to the other voice: play a word twice to hear it from both.</span></div>
        <div class="field"><label for="s-voice">The woman</label><select class="input" id="s-voice"><option>${esc(s.voice)}</option></select><span class="help" id="voice-help">Looking for Korean voices…</span></div>
        <div class="field"><label for="s-male">The man, in dialogues</label><select class="input" id="s-male"><option value="lowered">The woman, lowered</option></select><span class="help">TOPIK listening questions often ask what the man or the woman said.</span></div>
        <div class="field"><label for="s-rate">Speed</label><input type="range" id="s-rate" min="120" max="220" step="5" value="${s.rate}"><span class="help"><span id="rate-v">${s.rate}</span> words a minute · normal speech is about 170</span></div>
        <div class="actions"><button class="btn" id="s-test">Test both voices</button></div>`)}
      ${section('Appearance', 'Dark is easier on the eyes at night. Match the Mac follows its Light or Dark appearance, and switches with it.', `
        <div class="field"><label for="s-theme">Theme</label><select class="input" id="s-theme">${[['system', 'Match the Mac'], ['light', 'Light'], ['dark', 'Dark']].map(([v, t]) => `<option value="${v}" ${(s.theme || 'system') === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>`)}
      ${section('Reading and typing', 'Romanization helps in the first weeks; turn it off once Hangul is easy, since TOPIK has none.', `
        <label class="actions" style="justify-content:space-between"><span><b style="font-weight:500">Show romanization</b><br><span class="small muted">${s.rrSyllables !== false ? 'gam-sa-ham-ni-da' : 'gamsahamnida'} under 감사합니다</span></span><input type="checkbox" class="toggle" id="s-rr" ${s.romanization ? 'checked' : ''}></label>
        <label class="actions" style="justify-content:space-between"><span><b style="font-weight:500">Split romanization by syllable</b><br><span class="small muted">a-gi for 아기, one part per block. Off squashes it into agi.</span></span><input type="checkbox" class="toggle" id="s-rrsyl" ${s.rrSyllables !== false ? 'checked' : ''}></label>
        <label class="actions" style="justify-content:space-between"><span><b style="font-weight:500">On-screen Korean keyboard</b><br><span class="small muted">Typing works without it: the answer boxes turn your keys into Hangul (두벌식). Shift + Space switches 한/A.</span></span><input type="checkbox" class="toggle" id="s-kb" ${s.keyboard ? 'checked' : ''}></label>`)}
      ${section('Writing', 'How closely a stroke must match. Relaxed suits a trackpad; strict suits a pencil on an iPad.', `
        <div class="field"><label for="s-len">Stroke checking</label><select class="input" id="s-len"><option value="0.8" ${s.leniency < 0.9 ? 'selected' : ''}>Strict</option><option value="1" ${s.leniency >= 0.9 && s.leniency < 1.15 ? 'selected' : ''}>Normal</option><option value="1.3" ${s.leniency >= 1.15 ? 'selected' : ''}>Relaxed</option></select></div>`)}
      ${section('Your data', store.online ? 'Saved on this Mac in Baeum/userdata/progress.json, with a dated backup each day (the last 21 are kept).' : 'The server is not reachable, so progress is kept in this browser only. Start Baeum with start.command to save to disk.', `
        <div class="actions"><button class="btn" id="s-export">Download a backup</button><label class="btn" for="s-import">Restore from a backup</label><input type="file" id="s-import" accept="application/json" hidden></div>
        <div style="border-top:1px solid var(--rule);padding-top:14px"><p class="small" style="margin-bottom:10px"><b style="font-weight:500">Start over.</b> Deletes every word, lesson, score and day in your progress. The daily backups on disk stay.</p><button class="btn" id="s-reset" style="color:var(--negative);border-color:var(--negative-line)">Delete all progress…</button></div>`)}
    </div>`;
    const saved = root.querySelector('#saved');
    const save = (msg = 'Saved') => { store.save(); saved.textContent = msg; clearTimeout(save._t); save._t = setTimeout(() => (saved.textContent = ''), 1600); app.refreshNav(); };
    const bind = (id, key, map = (v) => v, ev = 'change') => root.querySelector(id).addEventListener(ev, (e) => { const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value; s[key] = map(v); save(); });
    bind('#s-exam', 'examDate');
    bind('#s-target', 'target');
    bind('#s-new', 'newPerDay', (v) => Math.max(0, Math.min(60, Math.round(+v || 0))));
    bind('#s-goal', 'goalMinutes', (v) => Math.max(10, Math.min(300, Math.round(+v || 45))));
    bind('#s-name', 'name', (v) => v.trim().slice(0, 30), 'input');
    bind('#s-rate', 'rate', (v) => +v, 'input');
    root.querySelector('#s-rate').addEventListener('input', (e) => (root.querySelector('#rate-v').textContent = e.target.value));
    bind('#s-words', 'wordVoice');
    bind('#s-theme', 'theme');
    root.querySelector('#s-theme').addEventListener('change', () => app.applyTheme());
    bind('#s-voice', 'voice');
    bind('#s-male', 'maleVoice');
    bind('#s-rr', 'romanization');
    bind('#s-rrsyl', 'rrSyllables');
    root.querySelector('#s-rrsyl').addEventListener('change', (e) => (root.querySelector('#s-rr').closest('label').querySelector('.muted').textContent = `${e.target.checked ? 'gam-sa-ham-ni-da' : 'gamsahamnida'} under 감사합니다`));
    bind('#s-kb', 'keyboard');
    bind('#s-len', 'leniency', (v) => +v);
    root.querySelector('#s-test').onclick = () => { speech.stop(); speech.speakScript([['여', '안녕하세요, 만나서 반갑습니다.'], ['남', '네, 반갑습니다.']]); };

    // Only the natural voices (Yuna Premium or Enhanced, the Siri voices) are offered when there are any;
    // a Mac without them gets its other Korean voices.
    fetch('/api/voices').then((r) => r.json()).then(({ voices, ready, roles }) => {
      const sel = root.querySelector('#s-voice'), male = root.querySelector('#s-male'), words = root.querySelector('#s-words');
      const help = root.querySelector('#voice-help');
      if (!voices?.length) { help.textContent = ready ? 'No Korean voice found on this Mac; the browser voice will be used.' : 'Still checking the Mac voices — reopen Settings in a moment.'; return; }
      const natural = voices.filter((v) => v.natural);
      const list = natural.length ? natural : voices;
      const women = list.filter((v) => v.gender === 'f').length ? list.filter((v) => v.gender === 'f') : list;
      const men = list.filter((v) => v.gender === 'm');
      const woman = () => women.find((v) => v.name === s.voice) || women.find((v) => v.name === roles?.woman) || women[0];
      sel.innerHTML = women.map((v) => `<option value="${esc(v.name)}" ${v === woman() ? 'selected' : ''}>${esc(v.label)}</option>`).join('');
      const man = () => men.find((v) => v.name === s.maleVoice);
      const relabel = () => {
        male.innerHTML = men.map((v) => `<option value="${esc(v.name)}" ${v === man() ? 'selected' : ''}>${esc(v.label)}</option>`).join('')
          + `<option value="lowered" ${man() ? '' : 'selected'}>${esc(woman().label)}, lowered</option>`;
        words.options[1].textContent = `Only ${woman().label}`;
        words.options[2].textContent = `Only ${man() ? man().label : `${woman().label}, lowered`}`;
      };
      relabel();
      sel.addEventListener('change', relabel);
      male.addEventListener('change', relabel);
      const has = (test) => natural.some(test);
      const missing = [!has((v) => v.base === 'Yuna') && 'Yuna (Premium)', !has((v) => v.quality === 'Siri') && 'Siri Voice 1'].filter(Boolean);
      help.textContent = (natural.length ? `On this Mac: ${natural.map((v) => v.label).join(' and ')}.` : 'No natural Korean voice on this Mac yet.')
        + (missing.length ? ` Missing: ${missing.join(' and ')} (see above).` : '');
    }).catch(() => { root.querySelector('#voice-help').textContent = 'The server is not reachable; the browser voice will be used.'; });

    root.querySelector('#s-export').onclick = () => {
      const blob = new Blob([JSON.stringify(store.data, null, 1)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `baeum-backup-${localDate()}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    };
    root.querySelector('#s-import').addEventListener('change', async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      try {
        const data = JSON.parse(await f.text());
        if (!data || typeof data !== 'object' || !data.settings || !data.cards) throw new Error('not a Baeum backup');
        store.replace(data);
        toast('Backup restored');
        app.go('#/today');
      } catch (err) { toast('That file is not a Baeum backup'); }
    });
    root.querySelector('#s-reset').onclick = () => {
      const n = (k, word) => `${k} ${word}${k === 1 ? '' : 's'}`;
      const d = dialog(`<h2 class="title" style="font-size:22px">Delete all progress?</h2><p>This removes ${n(Object.keys(store.data.cards).length, 'word')}, ${n(Object.keys(store.data.lessons).length, 'lesson')}, ${n(store.data.tests.length, 'mock test')} and ${n(Object.keys(store.data.days).length, 'day')} of history from Baeum. Daily backups on disk are kept.</p>
        <div class="field"><label for="conf">Type <b>delete</b> to confirm</label><input class="input" id="conf" autocomplete="off"></div>
        <div class="actions end"><button class="btn" data-no>Cancel</button><button class="btn primary" data-yes disabled style="background:var(--negative);border-color:var(--negative)">Delete all progress</button></div>`);
      const yes = d.querySelector('[data-yes]');
      d.querySelector('#conf').addEventListener('input', (e) => (yes.disabled = e.target.value.trim().toLowerCase() !== 'delete'));
      d.querySelector('[data-no]').onclick = () => d.close();
      yes.onclick = () => { store.reset(); d.close(); toast('Progress deleted'); app.go('#/today'); };
    };
  },
};
