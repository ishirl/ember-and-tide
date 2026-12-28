import { h, icon, text, toggle, fmtTime } from './dom.js';
import { chip, iconBtn, btn } from './screens.js';
import { flags, save } from './store.js';
import { isPrivate, seePic } from './help.js';

export const EMOTES = ['❤️', '😂', '😘', '😮', '👋'];
const EMOTE_NAMES = ['Heart', 'Laugh', 'Kiss', 'Wow', 'Wave'];

export function gameScreen(app) {
  const L = app.L, lv = L.level, count = { r: 0, b: 0, d: 0 };
  for (const g of L.gems) count[g.kind]++;
  const time = h('b', { id: 'hud-time' }), timeBox = h('span', { class: 'time', title: 'Time and par' }, time, h('small', {}, ' / ' + fmtTime(lv.par * 60)));
  const gems = Object.keys(count).filter((k) => count[k]).map((k) => { const v = h('span'); return { k, v, el: h('span', { title: { r: 'Red gems', b: 'Blue gems', d: 'White gems' }[k] }, icon('gem', k), v) }; });
  const heartIdx = L.ents.findIndex((e) => e.type === 'heart');
  const heart = heartIdx >= 0 && h('span', { class: 'hb', title: 'Shared heart' }, icon('heart', 'hh'));
  const deaths = h('span'), c = app.online && chip(app);

  // restarting needs a second tap so nobody wipes a run by accident
  let armed = 0;
  const re = h('button', { class: 'tool', type: 'button', id: 'hud-restart', 'aria-label': 'Restart level', title: 'Restart level', onclick: () => {
    if (armed) { clearTimeout(armed); armed = 0; re.replaceChildren(icon('restart')); re.classList.remove('ask'); app.restart(); return; }
    re.replaceChildren('Restart?'); re.classList.add('ask');
    armed = setTimeout(() => { armed = 0; re.replaceChildren(icon('restart')); re.classList.remove('ask'); }, 2500);
  } }, icon('restart'));
  const emo = h('div', { class: 'emotes', hidden: true, role: 'group', 'aria-label': 'Reactions' }, EMOTES.map((e, i) => h('button', { type: 'button', 'aria-label': EMOTE_NAMES[i], title: `${EMOTE_NAMES[i]} (${i + 1})`, onclick: (ev) => { app.emote(i); emo.hidden = true; ev.currentTarget.blur(); } }, e)));
  const smile = iconBtn('smile', 'Reactions, keys 1 to 5', (e) => { emo.hidden = !emo.hidden; e.currentTarget.blur(); }, 'tool');
  const turn = !app.online && app.touch && iconBtn('swap', 'Switch character', () => app.switchTouch(), 'tool');

  const hud = h('div', { class: 'hud' },
    h('div', { class: 'grp' }, timeBox, gems.map((g) => g.el), heart, h('span', { title: 'Falls' }, icon('skull'), deaths)),
    h('div', { class: 'lvl' }, `${app.levelIndex + 1}. ${lv.name}`),
    h('div', { class: 'grp end' }, c, h('div', { class: 'tools' }, turn, app.online && smile, re, iconBtn('pause', 'Pause', () => app.setPaused(true), 'tool'))));

  const padL = h('div', { class: 'pad l' }, h('div', {}, icon('left')), h('div', {}, icon('right')));
  const padR = h('div', { class: 'pad rr' }, h('div', {}, icon('up')));
  const intro = h('div', { class: 'intro', role: 'status' }, h('h2', {}, `${app.levelIndex + 1}. ${lv.name}`), h('p', {}, lv.hint));
  // shown once per level and way of playing: online and one keyboard say different things
  const key = (app.online ? 'o' : 'l') + lv.id, card = isPrivate(L) && !flags.told[key];
  const bye = () => {
    if (!intro.isConnected) return;
    if (card) { flags.told[key] = 1; save(); }
    intro.classList.add('out'); setTimeout(() => intro.remove(), 700);
  };
  if (card) {
    intro.classList.add('told');
    intro.append(h('div', { class: 'tell', id: 'tell-card' }, seePic(),
      h('div', {}, h('b', {}, app.online ? 'Your screens show different things. Talk to each other!' : 'You can both see everything here.'),
        h('p', {}, app.online ? `Some things here are only on your screen, and others only ${app.name(1 - app.me)} can see.` : `Online, ${app.name(0)} and ${app.name(1)} each see only a part. A small flame or drop marks whose part it is.`))),
    btn('Got it', '', (e) => { e.currentTarget.blur(); bye(); }, 'check', { id: 'tell-ok' }));
  }
  setTimeout(bye, card ? 14000 : 4800);
  const waitT = h('h2'), waitP = h('p');
  const wait = h('div', { class: 'slab wait', id: 'waiting', role: 'status', hidden: true }, h('div', { class: 'orbit' }), waitT, waitP, btn('Leave', 'quiet', () => app.leave()));
  const rotate = h('div', { class: 'slab rotate' }, h('span', {}, 'Turn your phone sideways for a bigger view.'), document.documentElement.requestFullscreen && btn('Full screen', '', () => app.fullscreen(), 'full'));
  const el = h('div', { class: 'game' }, hud, h('div', { class: 'pads' }, padL, padR), emo, intro, rotate, wait);
  el.pads = [padL, padR];
  let lastChip = 0;
  el.refresh = () => { c?.refresh(); el.classList.toggle('who0', app.touchWho() === 0); el.classList.toggle('who1', app.touchWho() === 1); };
  el.update = (s, now) => {
    text(time, fmtTime(s.total)); toggle(timeBox, 'over', s.total > lv.par * 60);
    for (const g of gems) { let n = 0; L.gems.forEach((q, i) => { if (q.kind === g.k && s.gems[i]) n++; }); text(g.v, `${n}/${count[g.k]}`); }
    if (heart) toggle(heart, 'on', s.e[heartIdx].got);
    text(deaths, s.deaths);
    if (c && now - lastChip > 700) { lastChip = now; c.refresh(); }
  };
  el.setWaiting = (msg) => { if (wait.hidden !== !msg) wait.hidden = !msg; if (msg) { text(waitT, msg[0]); text(waitP, msg[1]); } };
  el.refresh();
  return el;
}
