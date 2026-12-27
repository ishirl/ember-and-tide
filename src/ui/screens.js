import { h, icon, fill, text, toggle, fmtTime } from './dom.js';
import { logo } from './logo.js';
import { settings, progress, starCount, unlocked } from './store.js';

const NS = 'http://www.w3.org/2000/svg';
export const btn = (label, cls, onclick, ic, props) => h('button', { class: 'btn ' + (cls || ''), type: 'button', onclick, ...props }, ic && icon(ic), label);
export const iconBtn = (ic, label, onclick, cls = 'btn quiet square') => h('button', { class: cls, type: 'button', 'aria-label': label, title: label, onclick }, icon(ic));

export function menuTools(app) {
  const mute = iconBtn(settings.mute ? 'mute' : 'sound', 'Sound on or off', () => { app.setMute(!settings.mute); fill(mute, icon(settings.mute ? 'mute' : 'sound')); });
  return [iconBtn('help', 'How to play', () => app.openHelp()), mute, iconBtn('gear', 'Settings', () => app.openSettings())];
}

const face = (who) => h('canvas', { 'data-who': who, 'aria-hidden': 'true' });

export function titleScreen(app) {
  return h('main', { class: 'screen title' },
    h('div', { class: 'hero' },
      face('fire'),
      h('div', { class: 'mid' }, logo(),
        h('p', { class: 'tag' }, 'A puzzle temple for two, however far apart you are.'),
        h('button', { class: 'btn choice both', type: 'button', id: 'go-online', onclick: () => app.hostOnline() }, 'Play together online', h('small', {}, 'Send one link, no sign-up')),
        h('button', { class: 'btn choice', type: 'button', id: 'go-local', onclick: () => app.startLocal() }, app.touch ? 'Play on this device' : 'Play on one keyboard', h('small', {}, app.touch ? 'Swap between the two of them' : 'Side by side, or practice alone')),
        h('div', { class: 'row links' }, menuTools(app))),
      face('water')));
}

export function joinScreen(app) {
  return h('main', { class: 'screen title' },
    h('div', { class: 'hero' },
      face('fire'),
      h('div', { class: 'mid' }, logo(),
        h('p', { class: 'tag' }, 'You have been invited into the temple.'),
        h('button', { class: 'btn choice both', type: 'button', id: 'go-enter', onclick: () => app.enterAsGuest() }, 'Come in', h('small', { id: 'join-status' }, 'One tap and you are playing')),
        h('div', { class: 'row links' }, menuTools(app))),
      face('water')));
}

export function chip(app) {
  const label = h('span'), el = h('span', { class: 'chip' }, h('i'), label);
  el.refresh = () => {
    const s = app.status, r = app.session?.stats?.rtt ?? s.rtt;
    const state = s.state === 'connected' ? (s.via || 'relay') : s.state;
    el.className = 'chip ' + state;
    const ping = Number.isFinite(r) && r > 0 ? ` ${Math.round(r)} ms` : '';
    text(label, { p2p: 'Direct' + ping, relay: 'Relay' + ping, connecting: 'Connecting', waiting: 'Waiting', reconnecting: 'Reconnecting', closed: 'Offline' }[state] || state);
    el.title = state === 'p2p' ? 'Connected straight to each other' : state === 'relay' ? 'Connected through a relay' : '';
  };
  el.refresh();
  return el;
}

export function lobbyScreen(app) {
  const o = app.online, el = h('main', { class: 'screen lobby' });
  const input = h('input', { type: 'text', readonly: true, value: o.url, 'aria-label': 'Invite link', id: 'invite-link', onfocus: (e) => e.target.select() });
  const status = h('h2', { id: 'lobby-status', role: 'status' });
  const sub = h('p', { class: 'fine' });
  const copy = btn('Copy link', 'both', async () => {
    let ok = false;
    try { await navigator.clipboard.writeText(o.url); ok = true; } catch { input.focus(); input.select(); try { ok = document.execCommand('copy'); } catch { /* user can copy by hand */ } }
    fill(copy, icon(ok ? 'check' : 'link'), ok ? 'Copied' : 'Press copy'); setTimeout(() => fill(copy, icon('link'), 'Copy link'), 2200);
  }, 'link', { id: 'copy-link' });
  const share = navigator.share && app.touch && btn('Share', 'hot', () => navigator.share({ title: 'Ember & Tide', text: 'Come play with me', url: o.url }).catch(() => {}), null);
  const seat = (i) => h('div', { class: 'seat' }, face(i ? 'water' : 'fire'), h('b', { class: i ? 'cool' : 'warm' }), h('span'));
  const seats = [seat(0), seat(1)];
  const thread = document.createElementNS(NS, 'svg');
  thread.setAttribute('viewBox', '0 0 92 60'); thread.setAttribute('class', 'thread'); thread.setAttribute('aria-hidden', 'true');
  thread.innerHTML = '<path d="M4 30C20 4 34 4 46 30S72 56 88 30" stroke="#ff9a45"/><path d="M4 30C20 56 34 56 46 30S72 4 88 30" stroke="#55c4e6"/>';
  const swap = btn('Swap characters', '', () => app.swapRoles(), 'swap', { id: 'swap' });
  const localOnly = /^(localhost|127\.|0\.0\.0\.0|\[::1\]|192\.168\.|10\.)/.test(location.hostname);
  const c = chip(app);
  el.append(
    h('div', { class: 'topbar' }, iconBtn('back', 'Leave the room', () => app.leave()), h('div', { class: 'grow' }), c, menuTools(app)),
    h('div', { class: 'cols' },
      h('div', { class: 'stack' }, h('div', { class: 'duo' }, seats[0], thread, seats[1]), o.isHost && h('div', { class: 'row mid' }, swap)),
      h('div', { class: 'slab invite' }, status, sub,
        o.isHost && h('div', { class: 'linkbox' }, input, copy, share),
        o.isHost && localOnly && h('p', { class: 'warnline' }, 'This page is running on your own computer, so the link will not open anywhere else yet.'),
        o.isHost && h('div', { class: 'row' }, h('span', { class: 'fine' }, 'This link stays the same, so it can be bookmarked.'), btn('Make a new link', 'quiet', () => app.newRoom())))));
  el.refresh = () => {
    c.refresh();
    const s = app.status.state, other = app.name(1 - app.me);
    toggle(el, 'in', o.peerIn);
    seats.forEach((x, i) => {
      const mine = i === app.me;
      toggle(x, 'away', !mine && !o.peerIn);
      text(x.children[1], app.name(i)); text(x.children[2], mine ? 'You' : o.peerIn ? 'Here' : 'Not here yet');
    });
    const msg = s === 'closed' ? ['The connection could not be made', 'Check your internet connection, then reload this page to try again.']
      : o.isHost ? (s === 'connected' ? [`${other} is at the door`, 'The link is open on the other side. Waiting for one tap.'] : ['Waiting for your partner', 'Send this link. When it opens on the other side, you both go in.'])
        : [`Waiting for ${other}`, 'You are in the right place. The game starts as soon as you are both here.'];
    text(status, msg[0]); text(sub, msg[1]);
  };
  el.refresh();
  return el;
}

// The two strands of the map cross at every level: neither path gets anywhere without the other.
const W = 1000, H = 300, X0 = 62, GAP = (W - 2 * X0) / 9;
const nodeY = (i) => 138 + 42 * Math.sin(i * 1.15 + 0.4);
function strand(sign, upto) {
  let d = '';
  for (let k = 0; k <= upto * 16; k++) {
    const i = k / 16;
    d += `${k ? 'L' : 'M'}${(X0 + i * GAP).toFixed(1)} ${(nodeY(i) + sign * 40 * Math.sin(Math.PI * i)).toFixed(1)}`;
  }
  return d;
}
const mix = (i, n) => { const t = n > 1 ? i / (n - 1) : 0; return t < 0.5 ? `color-mix(in oklab, #ffa659, #f2d6c4 ${t * 200}%)` : `color-mix(in oklab, #f2d6c4, #6fd0ee ${(t - 0.5) * 200}%)`; };

export function mapScreen(app) {
  const LV = app.LEVELS, o = app.online, host = !o || o.isHost;
  const el = h('main', { class: 'screen map' });
  const c = o && chip(app);
  const inner = h('div', { class: 'inner' }), trail = h('div', { class: 'trail' }, inner);
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('class', 'strands'); svg.setAttribute('aria-hidden', 'true');
  const detail = h('section', { class: 'slab detail', 'aria-live': 'polite' });
  inner.append(svg);
  const nodes = LV.map((lv, i) => {
    const n = h('button', { class: 'node', type: 'button', 'data-level': i + 1, style: { left: ((X0 + i * GAP) / W) * 100 + '%', top: (nodeY(i) / H) * 100 + '%', '--c1': mix(i, LV.length) }, onclick: () => app.select(i), ondblclick: () => play(i), onkeydown: (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (d && nodes[i + d]) { e.preventDefault(); nodes[i + d].focus(); app.select(i + d); }
    } });
    inner.append(n);
    return n;
  });
  const play = (i) => { if (unlocked(i)) app.chooseLevel(i); };
  el.append(
    h('div', { class: 'topbar' }, iconBtn('back', o ? 'Leave the room' : 'Back to title', () => app.leave()), h('h2', {}, 'Choose a chamber'), h('div', { class: 'grow' }), c, o && host && iconBtn('swap', 'Swap characters', () => app.swapRoles()), menuTools(app)),
    trail, detail);
  let lastSel = -1;
  el.refresh = () => {
    c?.refresh();
    let reach = 0;
    LV.forEach((lv, i) => {
      const p = progress[lv.id], open = unlocked(i), n = nodes[i];
      if (open) reach = i;
      n.classList.toggle('locked', !open); n.classList.toggle('fresh', open && !p); n.classList.toggle('sel', i === app.sel);
      n.setAttribute('aria-label', `Level ${i + 1}, ${lv.name}${open ? '' : ', locked'}${p ? `, ${starCount(p.s)} of 3 stars` : ''}`);
      n.setAttribute('aria-pressed', i === app.sel);
      fill(n, open ? i + 1 : icon('lock'), p && h('span', { class: 'pips' }, [1, 2, 4].map((b) => icon('star', p.s & b ? 'on' : '')), icon('heart', p.h ? 'hh' : '')), o && app.wish === i && h('span', { class: 'hint-dot' }, `${app.name(1 - app.me)}?`));
    });
    svg.innerHTML = [1, -1].map((s) => { const col = s > 0 ? '#ff9a45' : '#55c4e6'; return `<path class="bg" stroke="${col}" d="${strand(s, LV.length - 1)}"/>` + (reach ? `<path stroke="${col}" d="${strand(s, reach)}"/>` : ''); }).join('');
    const i = app.sel, lv = LV[i], p = progress[lv.id], open = unlocked(i), L = app.compiled(i);
    const go = host ? btn('Play', 'both', () => play(i), 'play', { id: 'play-level', disabled: !open }) : btn('Ask to play this', 'both', () => play(i), null, { id: 'play-level', disabled: !open });
    fill(detail,
      h('div', {}, h('h3', {}, `${i + 1}. ${lv.name}`), h('p', {}, open ? lv.hint : 'Finish the chamber before this one to open it.'),
        h('div', { class: 'stats' },
          h('span', {}, 'Best ', p ? fmtTime(p.t) : '–'), h('span', { class: 'fine' }, 'Par ', fmtTime(lv.par * 60)),
          h('span', {}, icon('gem', 'd'), `${p ? p.g : 0}/${L.gems.length}`), h('span', {}, icon('heart', p?.h ? 'hh' : ''), p?.h ? 'Found' : 'Not yet'))),
      go);
    if (lastSel !== i) { lastSel = i; const n = nodes[i]; requestAnimationFrame(() => { trail.scrollLeft = n.offsetLeft - trail.clientWidth / 2; }); }
  };
  el.refresh();
  return el;
}

export function endingScreen(app, tot) {
  return h('main', { class: 'screen ending' },
    h('canvas', { id: 'end-art', width: 1120, height: 500, 'aria-hidden': 'true' }),
    h('h1', {}, h('span', { class: 'warm' }, app.name(0)), ' and ', h('span', { class: 'cool' }, app.name(1)), ' made it out together'),
    h('p', {}, 'Ten chambers, and not one of them opens for a person alone. Every door needed the two of you, at the same moment, wherever you were sitting. The temple is quiet now, and the sky is the same one over both of you.'),
    h('div', { class: 'stats' },
      h('span', {}, icon('star', 'g'), `${tot.stars}/${tot.maxStars}`), h('span', {}, icon('gem', 'd'), `${tot.gems}/${tot.maxGems}`), h('span', {}, icon('heart', 'hh'), `${tot.hearts}/${tot.maxHearts}`), h('span', {}, 'Best run ', fmtTime(tot.time))),
    h('div', { class: 'row mid' }, btn('Back to the map', 'both', () => app.toMap(), 'map', { id: 'end-map' })));
}
