// Widgets shared by screens: play buttons, the "said as" line, rule chips.
import * as speech from './speech.js';
import { pronounce, romanize, RULES } from './pronounce.js';
import { esc, ICON } from './ui.js';
import { store } from './store.js';

export function sayBtn(text, { slow = false, label, big = false, male = false } = {}) {
  if (slow) return `<button type="button" class="btn small" data-say="${esc(text)}" data-slow="1" aria-label="${esc(label || 'Play slowly')}">Slow</button>`;
  return `<button type="button" class="icon-btn${big ? ' big' : ''}" data-say="${esc(text)}"${slow ? ' data-slow="1"' : ''}${male ? ' data-male="1"' : ''} aria-label="${esc(label || (slow ? 'Play slowly' : 'Play'))}" title="${esc(label || (slow ? 'Slowly' : 'Listen'))}">${slow ? ICON.slow : ICON.play}</button>`;
}

// A word, phrase or sentence: its play button with a Slow button beside it. (Single letters and the
// syllables that show them keep the play button alone.) ghost: the quieter style used inside lists.
export function sayWord(text, { ghost = false, ...opts } = {}) {
  const play = sayBtn(text, opts), slow = sayBtn(text, { slow: true, label: `Play ${text} slowly` });
  return ghost ? play.replace('class="icon-btn', 'class="icon-btn ghost') + slow.replace('class="btn small"', 'class="btn small ghost"') : play + slow;
}

// One delegated listener per screen for every [data-say] button.
export function bindSay(root) {
  const fn = (e) => {
    const b = e.target.closest('[data-say]');
    if (!b || !root.contains(b)) return;
    e.preventDefault();
    speech.stop();
    speech.speak(b.dataset.say, { slow: !!b.dataset.slow, male: !!b.dataset.male });
  };
  root.addEventListener('click', fn);
  return () => root.removeEventListener('click', fn);
}

// "Said [감사함니다] · gam-sa-ham-ni-da", changed blocks in the accent colour. Empty when nothing changes
// and romanization is off. The romanization is split by syllable or squashed (gamsahamnida) as Settings says.
export function pronLine(text, { rr = store.data.settings.romanization, always = false, syllables = store.data.settings.rrSyllables !== false } = {}) {
  const r = pronounce(text);
  const differs = r.text !== r.input;
  let html = '';
  if (differs) {
    html += `<span class="said" lang="ko">[${[...r.display].map((ch, i) => (r.displayChanged[i] ? `<span class="chg">${esc(ch)}</span>` : esc(ch))).join('')}]</span>`;
  } else if (always) html += '<span class="said">Said as written</span>';
  if (rr) html += `${html ? ' <span class="muted">·</span> ' : ''}<span class="rr">${esc(romanize(text, { syllables }))}</span>`;
  return html;
}

export function ruleChips(text) {
  const r = pronounce(text);
  const ids = [...new Set(r.rules.map((x) => x.id))].filter((id) => id !== 'neutral' || r.rules.length === 1);
  return ids.map((id) => `<span class="pill" title="${esc(RULES[id].text)}">${esc(RULES[id].name)} <span lang="ko" style="margin-left:4px;opacity:.75">${esc(RULES[id].ko)}</span></span>`).join(' ');
}

export function progressBar(done, total, label = '') {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return `<div><div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}" aria-label="${esc(label || 'Progress')}"><i style="width:${pct}%"></i></div></div>`;
}
