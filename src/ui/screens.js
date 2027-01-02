import { h, icon, fill, text, toggle, fmtTime } from './dom.js';
import { logo } from './logo.js';
import { settings, progress, starCount, unlocked, chapterOf } from './store.js';
import { CHAPTERS } from '../levels/index.js';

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

// Chapter 1: the two strands cross at every level, neither path gets anywhere without the other.
const W = 1000, H = 300, X0 = 62;
const nodeY = (i) => 138 + 42 * Math.sin(i * 1.15 + 0.4);
function strand(sign, upto, gap) {
  let d = '';
  for (let k = 0; k <= upto * 16; k++) {
    const i = k / 16;
    d += `${k ? 'L' : 'M'}${(X0 + i * gap).toFixed(1)} ${(nodeY(i) + sign * 40 * Math.sin(Math.PI * i)).toFixed(1)}`;
  }
  return d;
}
// Chapter 2: ten lanterns on two garlands, in no order. Each hangs on its own cord.
const DROP = [118, 206, 134, 224, 150, 216, 128, 210, 144, 196];
const garland = (sign, x) => 34 + 20 * Math.sin((x / W) * Math.PI * 4 + (sign > 0 ? 0 : Math.PI)) + 16 * Math.sin((x / W) * Math.PI);
function rope(sign) { let d = ''; for (let x = -10; x <= W + 10; x += 10) d += `${d ? 'L' : 'M'}${x} ${garland(sign, x).toFixed(1)}`; return d; }
const lampY = (k) => DROP[k % DROP.length];
const mix = (i, n) => { const t = n > 1 ? i / (n - 1) : 0; return t < 0.5 ? `color-mix(in oklab, #ffa659, #f2d6c4 ${t * 200}%)` : `color-mix(in oklab, #f2d6c4, #6fd0ee ${(t - 0.5) * 200}%)`; };

export function mapScreen(app) {
  const LV = app.LEVELS, o = app.online, host = !o || o.isHost;
  const el = h('main', { class: 'screen map' });
  const c = o && chip(app);
  const detail = h('section', { class: 'slab detail', 'aria-live': 'polite' });
  const nodes = [];
  const play = (i) => { if (unlocked(i)) app.chooseLevel(i); };
  const maps = CHAPTERS.map((ch, ci) => {
    const lamps = !!ch.open, n = ch.to - ch.from, gap = (W - 2 * X0) / Math.max(1, n - 1), xOf = (k) => X0 + k * gap;
    const inner = h('div', { class: 'inner' });
    const panel = h('div', { class: 'trail' + (lamps ? ' lamps' : ''), role: 'tabpanel', id: 'chapter-map-' + (ci + 1), 'aria-labelledby': 'chapter-' + (ci + 1), hidden: true }, inner);
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('class', 'strands'); svg.setAttribute('aria-hidden', 'true');
    inner.append(svg);
    for (let i = ch.from; i < ch.to; i++) {
      const k = i - ch.from, y = lamps ? lampY(k) : nodeY(k);
      nodes[i] = h('button', { class: 'node', type: 'button', 'data-level': i + 1, style: { left: (xOf(k) / W) * 100 + '%', top: (y / H) * 100 + '%', '--c1': mix(k, n) }, onclick: () => app.select(i), ondblclick: () => play(i), onkeydown: (e) => {
        const to = i + (e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0);
        if (to !== i && to >= ch.from && to < ch.to) { e.preventDefault(); nodes[to].focus(); app.select(to); }
      } });
      inner.append(nodes[i]);
    }
    const path = (sign, d, cls) => `<path class="${cls}" stroke="${sign > 0 ? '#ff9a45' : '#55c4e6'}" d="${d}"/>`;
    const drawLines = () => {
      if (lamps) {
        svg.innerHTML = Array.from({ length: n }, (_, k) => `<path class="cord" d="M${xOf(k)} ${garland(k % 2 ? -1 : 1, xOf(k)).toFixed(1)}V${lampY(k)}"/>`).join('') + path(1, rope(1), '') + path(-1, rope(-1), '');
        return;
      }
      let reach = 0;
      for (let k = 0; k < n; k++) if (unlocked(ch.from + k)) reach = k;
      svg.innerHTML = [1, -1].map((s) => path(s, strand(s, n - 1, gap), 'bg') + (reach ? path(s, strand(s, reach, gap), '') : '')).join('');
    };
    return { panel, drawLines, inner };
  });
  const tabs = CHAPTERS.map((ch, ci) => h('button', { class: 'tab', type: 'button', role: 'tab', id: 'chapter-' + (ci + 1), 'aria-controls': 'chapter-map-' + (ci + 1), onclick: () => app.openChapter(ci), onkeydown: (e) => {
    const n = CHAPTERS.length, to = { ArrowRight: (ci + 1) % n, ArrowLeft: (ci + n - 1) % n, Home: 0, End: n - 1 }[e.key];
    if (to == null) return;
    e.preventDefault(); app.openChapter(to); tabs[to].focus();
  } }));
  el.append(
    h('div', { class: 'topbar' }, iconBtn('back', o ? 'Leave the room' : 'Back to title', () => app.leave()), h('h2', {}, 'Choose a chamber'), h('div', { class: 'grow' }), c, o && host && iconBtn('swap', 'Swap characters', () => app.swapRoles()), menuTools(app)),
    h('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Chapters' }, tabs),
    ...maps.map((m) => m.panel), detail);
  let lastSel = -1;
  el.refresh = () => {
    c?.refresh();
    const cur = chapterOf(app.sel);
    CHAPTERS.forEach((ch, ci) => {
      let stars = 0;
      for (let i = ch.from; i < ch.to; i++) stars += starCount(progress[LV[i].id]?.s | 0);
      const max = (ch.to - ch.from) * 3, on = ci === cur, tab = tabs[ci];
      tab.setAttribute('aria-selected', on); tab.tabIndex = on ? 0 : -1;
      tab.setAttribute('aria-label', `${ch.name}, levels ${ch.from + 1} to ${ch.to}, ${stars} of ${max} stars`);
      fill(tab, h('span', {}, ch.name, h('small', {}, `Levels ${ch.from + 1} to ${ch.to}${ch.open ? ', in any order' : ''}`)), h('span', { class: 'sum' }, icon('star', stars ? 'g' : ''), `${stars}/${max}`));
      maps[ci].panel.hidden = !on; maps[ci].drawLines();
    });
    LV.forEach((lv, i) => {
      const p = progress[lv.id], open = unlocked(i), n = nodes[i];
      if (!n) return;
      n.classList.toggle('locked', !open); n.classList.toggle('soon', !!lv.soon); n.classList.toggle('fresh', open && !p); n.classList.toggle('sel', i === app.sel);
      n.setAttribute('aria-label', `Level ${i + 1}, ${lv.name}${open ? '' : lv.soon ? ', still being built' : ', locked'}${p ? `, ${starCount(p.s)} of 3 stars` : ''}`);
      n.setAttribute('aria-pressed', i === app.sel);
      fill(n, open || lv.soon ? i + 1 : icon('lock'), p && h('span', { class: 'pips' }, [1, 2, 4].map((b) => icon('star', p.s & b ? 'on' : '')), icon('heart', p.h ? 'hh' : '')), o && app.wish === i && h('span', { class: 'hint-dot' }, `${app.name(1 - app.me)}?`));
    });
    const i = app.sel, lv = LV[i], p = progress[lv.id], open = unlocked(i), L = app.compiled(i);
    const go = host ? btn('Play', 'both', () => play(i), 'play', { id: 'play-level', disabled: !open }) : btn('Ask to play this', 'both', () => play(i), null, { id: 'play-level', disabled: !open });
    const held = document.activeElement?.id === 'play-level';
    fill(detail,
      h('div', {}, h('h3', {}, `${i + 1}. ${lv.name}`), h('p', {}, open ? lv.hint : lv.soon ? 'Still being built. Reload the page later to see if it is ready.' : 'Finish the chamber before this one to open it.'),
        !lv.soon && h('div', { class: 'stats' },
          h('span', {}, 'Best ', p ? fmtTime(p.t) : '–'), h('span', { class: 'fine' }, 'Par ', fmtTime(lv.par * 60)),
          h('span', {}, icon('gem', 'd'), `${p ? p.g : 0}/${L.gems.length}`), h('span', {}, icon('heart', p?.h ? 'hh' : ''), p?.h ? 'Found' : 'Not yet'))),
      go);
    if (held) go.focus();
    if (lastSel !== i) { lastSel = i; const n = nodes[i], trail = maps[cur].panel; requestAnimationFrame(() => { trail.scrollLeft = n.offsetLeft - trail.clientWidth / 2; }); }
  };
  el.refresh();
  return el;
}

export function endingScreen(app, ch, tot, all) {
  const grand = ch > 0, both = (tail) => h('h1', {}, h('span', { class: 'warm' }, app.name(0)), ' and ', h('span', { class: 'cool' }, app.name(1)), tail);
  const stats = (t) => h('div', { class: 'stats' },
    h('span', {}, icon('star', 'g'), `${t.stars}/${t.maxStars}`), h('span', {}, icon('gem', 'd'), `${t.gems}/${t.maxGems}`), h('span', {}, icon('heart', 'hh'), `${t.hearts}/${t.maxHearts}`), h('span', {}, 'Best run ', fmtTime(t.time)));
  const on = CHAPTERS[ch + 1];
  return h('main', { class: 'screen ending' + (grand ? ' grand' : '') },
    h('canvas', { id: 'end-art', 'data-grand': grand ? 1 : null, width: grand ? 1600 : 1120, height: grand ? 640 : 500, 'aria-hidden': 'true' }),
    both(['', ', together at the top', ', hand in hand'][ch] || ' made it out together'),
    h('p', {}, ch === 2 ? 'Ten more chambers, and in every one there was something only the other could do. One pushed the boat, one froze the river, one read the code out loud. You are both here, so somebody must have been listening.'
      : !grand ? 'Ten chambers, and not one of them opens for a person alone. Every door needed the two of you, at the same moment, wherever you were sitting. The temple is quiet now, and the sky is the same one over both of you.'
      : 'You began at opposite ends of the temple and talked each other all the way up. The last lift would not move for one of you, and it never will. Now every lantern you lit is in the sky, and you can both see it from where you are.'),
    grand && all.levels === app.LEVELS.length && h('p', { class: 'crown' }, icon('heart', 'hh'), `All ${all.levels} chambers cleared, ${all.stars} of ${all.maxStars} stars`),
    stats(tot),
    h('div', { class: 'row mid' },
      on && btn(`On to ${on.name}`, 'both', () => app.toMap(ch + 1), 'play', { id: 'end-next' }),
      btn('Back to the map', on ? '' : 'both', () => app.toMap(ch), 'map', { id: 'end-map' })));
}
