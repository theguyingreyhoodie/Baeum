// A Korean answer field: an input with the 2-beolsik keyboard attached, a 한/A toggle and an
// on-screen keyboard (letters on the keys, the QWERTY key underneath).

import { attachIME, KEY_ROWS, KEYMAP } from './ime.js';
import { esc } from './ui.js';

let koMode = true; // remembered across fields in this visit

export function koField(container, { placeholder = '한국어로 쓰세요', onEnter, showKeyboard = true, value = '', label = 'Your answer' } = {}) {
  const box = document.createElement('div');
  box.className = 'stack';
  box.style.gap = '10px';
  box.innerHTML = `
    <div class="input-row">
      <label class="sr" for="ko-${(koField.n = (koField.n || 0) + 1)}">${esc(label)}</label>
      <input id="ko-${koField.n}" class="input ko-input" style="flex:1" autocomplete="off" autocapitalize="off" spellcheck="false" lang="ko" placeholder="${esc(placeholder)}" value="${esc(value)}">
      <button type="button" class="ime-toggle" aria-pressed="${koMode}" title="Korean keyboard (Shift + Space)">${koMode ? '한' : 'A'}</button>
      <button type="button" class="icon-btn ghost kb-btn" aria-label="Show on-screen keyboard" aria-expanded="${showKeyboard}"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><rect x="1.5" y="4" width="13" height="8.5" rx="1.5"/><path d="M4 7h.01M6.5 7h.01M9 7h.01M11.5 7h.01M5 10h6"/></svg></button>
    </div>
    <div class="kbd" ${showKeyboard ? '' : 'hidden'}></div>`;
  container.appendChild(box);
  const input = box.querySelector('input');
  const toggle = box.querySelector('.ime-toggle');
  const kbBtn = box.querySelector('.kb-btn');
  const kbd = box.querySelector('.kbd');
  let shift = false;

  const setMode = (v) => { koMode = v; toggle.setAttribute('aria-pressed', String(v)); toggle.textContent = v ? '한' : 'A'; };
  const ime = attachIME(input, { mode: () => koMode, onToggle: () => setMode(!koMode) });
  toggle.addEventListener('click', () => { ime.commit(); setMode(!koMode); input.focus(); });
  kbBtn.addEventListener('click', () => { kbd.hidden = !kbd.hidden; kbBtn.setAttribute('aria-expanded', String(!kbd.hidden)); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); ime.commit(); onEnter?.(input.value); } });

  function drawKeys() {
    kbd.innerHTML = KEY_ROWS.map((row, r) => `<div class="kbd-row">${r === 2 ? `<button type="button" class="key wide ${shift ? 'on' : ''}" data-k="shift" aria-pressed="${shift}">Shift</button>` : ''}${row.map((k) => {
      const j = (shift && KEYMAP[k.toUpperCase()]) || KEYMAP[k];
      return `<button type="button" class="key" data-k="${j}" aria-label="${j}"><b>${j}</b><i>${k}</i></button>`;
    }).join('')}${r === 2 ? '<button type="button" class="key wide" data-k="back" aria-label="Backspace">⌫</button>' : ''}</div>`).join('') +
      '<div class="kbd-row"><button type="button" class="key wide" data-k="space" style="width:240px">Space</button></div>';
  }
  drawKeys();
  kbd.addEventListener('pointerdown', (e) => e.preventDefault()); // keep focus in the input
  kbd.addEventListener('click', (e) => {
    const b = e.target.closest('[data-k]');
    if (!b) return;
    const k = b.dataset.k;
    if (k === 'shift') { shift = !shift; drawKeys(); return; }
    if (document.activeElement !== input) input.focus();
    if (k === 'back') ime.press('\b');
    else if (k === 'space') ime.press(' ');
    else { ime.press(k); if (shift) { shift = false; drawKeys(); } }
  });

  return {
    input,
    get value() { ime.commit(); return input.value; },
    set value(v) { ime.commit(); input.value = v; },
    focus() { input.focus(); },
    clear() { ime.commit(); input.value = ''; },
    disable(v = true) { input.disabled = v; },
    destroy() { ime.detach(); box.remove(); },
  };
}
