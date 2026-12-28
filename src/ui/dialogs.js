import { h, icon, fmtTime } from './dom.js';
import { btn, iconBtn } from './screens.js';
import { settings, save, cleanName, NAMES, resetProgress } from './store.js';
import { helpBody } from './help.js';

/** Modal built on <dialog>: focus trap, Esc and inert background come for free. */
function modal(title, body, { width = 460, onclose, closable = true, cls = '' } = {}) {
  const d = h('dialog', { class: cls, style: { '--dw': width + 'px' }, 'aria-label': title });
  const close = () => { if (d.open) d.close(); };
  d.append(h('div', { class: 'dhead' }, h('h2', {}, title), closable && iconBtn('cross', 'Close', close)), h('div', { class: 'dbody' }, body));
  d.addEventListener('close', () => { d.remove(); if (!d.silent) onclose?.(); });
  if (!closable) d.addEventListener('cancel', (e) => e.preventDefault());
  else d.addEventListener('click', (e) => { if (e.target === d) { const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close(); } });
  document.body.append(d);
  d.showModal();
  d.dismiss = () => { d.silent = true; if (d.open) d.close(); else d.remove(); };
  return d;
}

export const helpDialog = (app, pieces) => modal('How to play', helpBody({ names: [app.name(0), app.name(1)], touch: app.touch, pieces }), { width: 860 });

export function settingsDialog(app) {
  const slider = (label, key, test) => h('label', { class: 'field' }, label, h('input', { type: 'range', min: 0, max: 100, value: settings[key] * 100, oninput: (e) => { settings[key] = e.target.value / 100; save(); app.audio.volumes(); }, onchange: () => test && app.audio.play('gem', 0, 'd') }));
  const check = (label, key, after) => h('label', { class: 'check' }, h('input', { type: 'checkbox', id: 'set-' + key, checked: settings[key], onchange: (e) => { settings[key] = e.target.checked; save(); after?.(); } }), label);
  const name = (i) => h('label', { class: 'field' }, i ? 'Water character' : 'Fire character', h('input', { type: 'text', id: 'set-name' + i, maxlength: 14, value: settings.names[i], autocomplete: 'off', spellcheck: 'false', onchange: (e) => { settings.names[i] = cleanName(e.target.value, NAMES[i]); e.target.value = settings.names[i]; save(); app.namesChanged(); } }));
  let sure = false;
  const wipe = btn('Erase my progress', 'quiet', () => { if (!sure) { sure = true; wipe.lastChild.data = 'Tap again to erase'; return; } resetProgress(); app.refresh(); wipe.lastChild.data = 'Erased'; wipe.disabled = true; });
  return modal('Settings', [
    slider('Music', 'music'), slider('Sounds', 'sfx', true),
    check('Mute everything', 'mute', () => app.setMute(settings.mute)),
    h('h3', {}, 'Names'), name(0), name(1),
    h('h3', {}, 'Play'),
    check('Unlock every level of chapter 1', 'unlockAll', () => app.refresh()),
    check('On one keyboard, give the fire character A D W', 'swapKeys'),
    check('Simpler graphics, for slower devices', 'low', () => app.applyQuality()),
    h('div', { class: 'row' }, document.documentElement.requestFullscreen && btn('Full screen', '', () => app.fullscreen(), 'full'), wipe),
  ], { width: 500 });
}

export function pauseDialog(app, by) {
  const d = modal('Paused', [
    h('p', { class: 'fine' }, app.online ? (by === app.me ? 'You paused for both of you.' : `${app.name(by)} paused for both of you.`) : 'Take your time.'),
    btn('Continue', 'both', () => app.setPaused(false), 'play', { id: 'resume' }),
    btn('Restart level', '', () => app.restart(), 'restart'),
    h('div', { class: 'row' }, btn('How to play', '', () => app.openHelp(), 'help', { style: { flex: 1 } }), btn('Settings', '', () => app.openSettings(), 'gear', { style: { flex: 1 } })),
    btn('Level map', '', () => app.toMap(), 'map', { id: 'pause-map' }),
  ], { width: 400, closable: false });
  d.addEventListener('cancel', () => app.setPaused(false));
  return d;
}

export function winDialog(app, r) {
  const goal = (on, ic, label, val, cls = '') => h('li', { class: (on ? 'on ' : '') + cls }, icon(ic), label, h('span', { class: 'val' }, val));
  const n = (r.bits & 1) + ((r.bits >> 1) & 1) + ((r.bits >> 2) & 1);
  const next = r.last ? btn('See the ending', 'both', () => app.next(), 'heart', { id: 'win-next' }) : btn('Next chamber', 'both', () => app.next(), 'play', { id: 'win-next' });
  const d = modal(r.name + ' cleared', [
    h('div', { class: 'stack' },
      h('div', { class: 'stars', role: 'img', 'aria-label': `${n} of 3 stars` }, [0, 1, 2].map((i) => { const s = icon('star', i < n ? 'on' : ''); s.style.animationDelay = 0.15 + i * 0.22 + 's'; return s; })),
      r.best && h('p', { class: 'newbest' }, 'New best time')),
    h('ul', { class: 'goals' },
      goal(true, 'star', 'Reached both doors', fmtTime(r.t)),
      goal(r.bits & 2, 'star', 'Every gem', `${r.g}/${r.gems}`),
      goal(r.bits & 4, 'star', 'Under par', fmtTime(r.par * 60)),
      r.hasHeart && goal(r.h, 'heart', 'Shared heart', r.h ? 'Found' : 'Missed', 'love'),
      h('li', {}, icon('skull'), 'Falls', h('span', { class: 'val' }, r.deaths))),
    h('div', { class: 'stack' }, next, h('div', { class: 'row' }, btn('Replay', '', () => app.restart(), 'restart', { id: 'win-replay', style: { flex: 1 } }), btn('Map', '', () => app.toMap(), 'map', { id: 'win-map', style: { flex: 1 } })),
      app.online && !app.online.isHost && h('p', { class: 'fine' }, `${app.name(1 - app.me)} is hosting, so your choice is sent over there.`)),
  ], { width: 430, closable: false, cls: 'windlg' });
  next.focus();
  for (let i = 0; i < n; i++) setTimeout(() => app.audio.play('star', i), 200 + i * 220);
  return d;
}
