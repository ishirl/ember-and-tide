import * as sim from './sim.js';
import { WORLD_W, WORLD_H, TILE } from './const.js';
import { LEVELS, CHAPTERS } from './levels/index.js';
import { drawCharacter, drawPortrait } from './render/characters.js';
import { createRenderer } from './render/renderer.js';
import { createRoom, newRoomLink, parseRoomLink } from './net/room.js';
import { createSession } from './net/session.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { settings, save, progress, flags, mergeProgress, record, chapterOf, firstOpen, chapterDone, cleanName, isInt, starCount, ss, ls } from './ui/store.js';
import { h, text } from './ui/dom.js';
import { titleScreen, joinScreen, lobbyScreen, mapScreen, endingScreen } from './ui/screens.js';
import { gameScreen, EMOTES } from './ui/hud.js';
import { helpDialog, settingsDialog, pauseDialog, winDialog } from './ui/dialogs.js';
import { levelPieces } from './ui/help.js';
import { createBackdrop, drawEnding, drawGrandEnding } from './ui/backdrop.js';

const $ = (id) => document.getElementById(id);
const ui = $('ui'), stage = $('stage'), toasts = $('toasts');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const STEP = 1000 / 60;
const params = new URLSearchParams(location.search);
const renderer = createRenderer(stage), backdrop = createBackdrop($('back'), calm.matches);
const audio = createAudio(settings);
const cache = [];
const newId = () => crypto.getRandomValues(new Uint32Array(1))[0] >>> 1 || 1;
// Both pages must simulate the same game; a stale cached copy on one side is worth a warning.
const BUILD = 3; // raise when sim.js or src/net changes, so that mixed copies are noticed
const VERSION = (() => { let x = 2166136261; for (const c of BUILD + JSON.stringify(LEVELS)) x = Math.imul(x ^ c.charCodeAt(0), 16777619); return x >>> 0; })();

let screen = '', view = null, session = null, levelIndex = 0, startId = 0, room = null, bot = null;
let paused = false, pausedBy = 0, dlgPause = null, dlgWin = null, dlgInfo = null;
let acc = 0, stalled = false, waitSince = 0, wonAt = 0, recorded = false, partnerAway = false;
let releaseLock = null, touchWho = 0, lastEmote = 0, wakeLock = null;

const app = {
  LEVELS, audio, sel: 0, wish: -1, online: null, status: { state: 'connecting', via: null, rtt: null },
  touch: matchMedia('(pointer: coarse)').matches,
  get L() { return compiled(levelIndex); }, get levelIndex() { return levelIndex; }, get session() { return session; },
  get me() { const o = app.online; return !o ? 0 : o.isHost ? o.hostRole : 1 - o.hostRole; },
  /** each player names their own character; the partner's page shows that name */
  name(i) { const o = app.online; return o && i !== app.me && o.peerName ? o.peerName : settings.names[i]; },
  touchWho: () => (app.online ? app.me : touchWho),
  compiled, hostOnline, enterAsGuest, startLocal, leave, newRoom, swapRoles, select, openChapter, chooseLevel, restart, next, toMap, emote, setPaused, fullscreen,
  refresh: () => view?.refresh?.(),
  switchTouch() { touchWho = 1 - touchWho; input.clear(); view.refresh(); toast(`You are now ${app.name(touchWho)}`); },
  setMute(on) { settings.mute = on; save(); audio.volumes(); },
  openHelp() { openInfo(helpDialog(app, session ? levelPieces(app.L) : null)); flags.seenHelp = true; save(); },
  openSettings() { openInfo(settingsDialog(app)); },
  applyQuality: () => renderer.setQuality(settings.low ? 'low' : 'high'),
  namesChanged() { hello(true); app.refresh(); },
};
function compiled(i) { return (cache[i] ||= sim.compileLevel(LEVELS[i])); }
function openInfo(d) { dlgInfo?.dismiss(); dlgInfo = d; }

const input = createInput({ active: () => screen === 'game' && !paused && !document.querySelector('dialog[open]'), onKey });
function onKey(e) {
  if (screen !== 'game') return false;
  if (document.querySelector('dialog[open]')) return false;
  const n = 'Digit1 Digit2 Digit3 Digit4 Digit5'.split(' ').indexOf(e.code);
  if (n >= 0) { emote(n); return true; }
  if (e.code === 'Escape' || e.code === 'KeyP') { setPaused(true); return true; }
  return false;
}

// ---------- screens ----------
function show(name, el) {
  for (const d of [dlgWin, dlgPause, dlgInfo]) d?.dismiss();
  dlgWin = dlgPause = dlgInfo = null;
  screen = name; view = el;
  ui.replaceChildren(el);
  document.body.classList.toggle('playing', name === 'game');
  input.clear();
  if (name !== 'game') audio.setTheme('menu');
  audio.duck(false);
  if (document.activeElement === document.body) el.querySelector('.btn.both')?.focus({ focusVisible: false });
}
function toast(msg, ms = 2600) {
  for (const x of [...toasts.children]) if (x.textContent === msg) x.remove();
  const el = h('div', { class: 'toast' }, msg);
  toasts.append(el);
  while (toasts.children.length > 3) toasts.firstChild.remove();
  try { toasts.hidePopover(); toasts.showPopover(); } catch { /* no popover support: it still shows under dialogs */ }
  setTimeout(() => { el.remove(); if (!toasts.children.length) try { toasts.hidePopover(); } catch { /* already closed */ } }, ms);
}
function fly(e, right) {
  const el = h('div', { class: 'fly', 'aria-hidden': 'true', style: { left: (right ? 62 : 32) + Math.random() * 6 + '%', bottom: '24%' } }, e);
  document.body.append(el); setTimeout(() => el.remove(), 2000);
}
/** Where the map opens: the chapter used last on this computer, else the first one that is not finished. */
function mapStart() {
  const last = ls.get('chapter');
  return firstOpen(isInt(last, 0, CHAPTERS.length - 1) ? last : Math.max(0, CHAPTERS.findIndex((c, k) => !chapterDone(k))));
}
function setSel(i) { app.sel = i; ls.set('chapter', chapterOf(i)); }
/** both partners look at the same map: the host's selection is the one that counts */
const shareSel = () => { if (app.online?.isHost) room.send({ k: 'sel', level: app.sel + 1 }); };
function showMap() { endSession(); app.sel = Math.min(app.sel, LEVELS.length - 1); app.wish = -1; show('map', mapScreen(app)); shareSel(); }
function showTitle() { endSession(); show('title', titleScreen(app)); }

// ---------- running a level ----------
function endSession() {
  session?.destroy?.(); session = null; paused = false; stalled = false; waitSince = 0; wonAt = 0; recorded = false; acc = 0;
  wakeLock?.release?.().catch(() => {}); wakeLock = null;
}
function begin(i, id, state) {
  endSession();
  levelIndex = i; startId = id; setSel(i);
  const L = compiled(i), o = app.online;
  session = createSession({ L, sim, me: app.me, room: o ? room : null, startId: id, ...(state ? { fromState: state } : {}) });
  renderer.setLevel(L); app.applyQuality();
  show('game', gameScreen(app));
  input.addPad(view.pads[0], [1, 2]); input.addPad(view.pads[1], [4]);
  layout();
  audio.setTheme(LEVELS[i].theme);
  if (o) ss.set('game', { room: o.roomId, level: i + 1 });
  navigator.wakeLock?.request('screen').then((l) => { if (session) wakeLock = l; else l.release(); }, () => {});
}
function startLocal() { app.online = null; app.sel = mapStart(); showMap(); }

/** host authority: everyone starts the same level with the same id */
function startLevel(n) {
  const i = n - 1;
  if (!LEVELS[i]) return;
  const id = newId(), o = app.online;
  if (o && !o.isHost) return;
  if (o) room.send({ k: 'start', level: n, startId: id, roles: { host: o.hostRole } });
  begin(i, id);
}
function chooseLevel(i) {
  if (app.online && !app.online.isHost) { room.send({ k: 'req', what: 'level', level: i + 1 }); toast(`Asked ${app.name(1 - app.me)} to start this one`); return; }
  startLevel(i + 1);
}
function select(i) { setSel(i); shareSel(); view.refresh(); }
function openChapter(ch) {
  if (ch === chapterOf(app.sel)) return;
  if (app.online && !app.online.isHost) room.send({ k: 'req', what: 'chapter', ch }); // the host's answer moves both maps
  select(firstOpen(ch));
}
const ask = (what) => { room.send({ k: 'req', what }); };
function restart() { app.online && !app.online.isHost ? ask('restart') : startLevel(levelIndex + 1); }
function next() {
  if (app.online && !app.online.isHost) { ask('next'); toast(`Asked ${app.name(1 - app.me)} to go on`); return; }
  const ch = chapterOf(levelIndex);
  for (let i = levelIndex + 1; i < CHAPTERS[ch].to; i++) if (!LEVELS[i].soon) return startLevel(i + 1);
  if (LEVELS.slice(CHAPTERS[ch].from, CHAPTERS[ch].to).some((l) => l.soon)) return toMap(ch); // no ending before the chapter is complete
  if (app.online) room.send({ k: 'end', ch });
  showEnding(ch);
}
function toMap(ch) {
  const guest = app.online && !app.online.isHost;
  if (guest && session) { ask('menu'); return; }
  if (isInt(ch, 0, CHAPTERS.length - 1)) {
    if (ch !== chapterOf(app.sel)) setSel(firstOpen(ch));
    if (guest) room.send({ k: 'req', what: 'chapter', ch });
  }
  if (app.online?.isHost) { room.send({ k: 'menu' }); ss.set('game', null); }
  showMap();
}
function totals(from, to) {
  const tot = { levels: 0, stars: 0, maxStars: (to - from) * 3, gems: 0, maxGems: 0, hearts: 0, maxHearts: 0, time: 0 };
  for (let i = from; i < to; i++) {
    const p = progress[LEVELS[i].id], L = compiled(i);
    tot.maxGems += L.gems.length; tot.maxHearts += L.ents.some((e) => e.type === 'heart') ? 1 : 0;
    if (p) { tot.levels++; tot.stars += starCount(p.s); tot.gems += p.g; tot.hearts += p.h; tot.time += p.t; }
  }
  return tot;
}
function showEnding(ch = 0) {
  endSession(); if (app.online) ss.set('game', null);
  show('ending', endingScreen(app, ch, totals(CHAPTERS[ch].from, CHAPTERS[ch].to), totals(0, LEVELS.length))); audio.play(ch ? 'codeDone' : 'heart');
}
function setPaused(on, fromPeer) {
  if (!session || wonAt || on === paused) return;
  paused = on; pausedBy = fromPeer ? 1 - app.me : app.me;
  if (app.online && !fromPeer) room.send({ k: 'pause', on });
  dlgPause?.dismiss(); dlgPause = null; dlgInfo?.dismiss(); dlgInfo = null;
  if (on) dlgPause = pauseDialog(app, pausedBy);
  input.clear(); acc = 0; audio.duck(on);
}
function emote(i) {
  const now = performance.now();
  if (now - lastEmote < 350) return;
  lastEmote = now;
  if (app.online) room.send({ k: 'emote', e: i });
  showEmote(app.me, i);
}
function showEmote(who, i) {
  if (screen === 'game') renderer.addEmote(who, EMOTES[i]); else fly(EMOTES[i], who === 1);
  audio.play('emote');
}

function tick() {
  if (app.online) {
    let b = input.solo();
    if (bot) { const v = bot(session.state, app.L); b = Array.isArray(v) ? v[app.me] : v; }
    return session.tick(b | 0);
  }
  let b = input.both(settings.swapKeys, touchWho);
  if (bot) { const v = bot(session.state, app.L); if (Array.isArray(v)) b = v; else b[0] = v; }
  return session.tick(b[0] | 0, b[1] | 0);
}
function finish() {
  recorded = true;
  const s = session.state, L = app.L, lv = L.level, g = s.gems.reduce((a, v) => a + v, 0);
  const total = s.total - s.st; // the winning frame, the same on both sides
  const hi = L.ents.findIndex((e) => e.type === 'heart'), hh = hi >= 0 && s.e[hi].got ? 1 : 0;
  const bits = 1 | (g === L.gems.length ? 2 : 0) | (total <= lv.par * 60 ? 4 : 0);
  const had = !!progress[lv.id], best = record(lv.id, { t: total, g, h: hh, s: bits }) && had;
  if (app.online) room.send({ k: 'prog', p: progress });
  return { name: lv.name, t: total, par: lv.par, g, gems: L.gems.length, h: hh, hasHeart: hi >= 0, bits, best, deaths: s.deaths, last: levelIndex === CHAPTERS[chapterOf(levelIndex)].to - 1 };
}
let result = null;
function waitingText() {
  const other = app.name(1 - app.me), s = app.status;
  if (partnerAway) return [`${other} looked away for a moment`, 'The level is held right here until they are back.'];
  if (s.state === 'closed') return ['The connection has ended', 'Reload this page to join the same room again.'];
  if (s.state === 'reconnecting') return [s.reason === 'peer-left' ? `${other} left or is reloading` : `Reconnecting to ${other}`, 'Nothing is lost. The level carries on where it stopped.'];
  return [`Waiting for ${other}`, 'The level carries on as soon as they catch up.'];
}

let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(250, now - last); last = now;
  const time = now / 1000;
  if (screen !== 'game' || !session) { drawMenus(time); return; }
  if (!paused) {
    acc += dt;
    let n = 0, waiting = false, advanced = false;
    while (acc >= STEP && n < 8) {
      acc -= STEP; n++;
      const r = tick() || {};
      advanced = !!r.advanced; waiting = !!r.waiting; stalled = !advanced;
    }
    if (n === 8) acc %= STEP;
    if (n) { if (waiting) waitSince ||= now; else if (advanced) waitSince = 0; }
  }
  const s = session.state, events = session.takeEvents() || [];
  if (events.length) {
    renderer.onEvents(events, s); audio.events(events);
    for (const ev of events) {
      if (ev.e === 'lantern') toast('Lantern lit', 1700);
      else if (ev.e === 'respawn' && s.cp) toast('Back to the lantern', 1700);
    }
  }
  // while held up (or paused) stay on the newest state instead of replaying the last step
  const v = session.view(); // the partner's rollback corrections are eased here
  renderer.draw(v.state, { time, me: app.online ? app.me : null, prev: v.prev, alpha: stalled || paused ? 1 : acc / STEP });
  view.update(s, now);
  if (app.online) {
    const lost = app.status.state !== 'connected';
    if (lost && !waitSince) waitSince = now;
    view.setWaiting(!paused && !wonAt && waitSince && now - waitSince > 500 ? waitingText() : null);
  }
  if (session.confirmedStatus === 'won') {
    if (!recorded) { result = finish(); wonAt = now; }
    if (wonAt && !dlgWin && now - wonAt > 1500) { dlgInfo?.dismiss(); dlgInfo = null; input.clear(); dlgWin = winDialog(app, result); audio.duck(true); }
  }
}
function drawMenus(time) {
  backdrop.draw(calm.matches ? 0 : time);
  const t = calm.matches ? 0.6 : time;
  for (const c of ui.querySelectorAll('canvas[data-who]')) {
    const px = Math.round(c.clientWidth * Math.min(2, devicePixelRatio || 1)), py = Math.round(c.clientHeight * Math.min(2, devicePixelRatio || 1));
    if (!px || !py) continue;
    if (c.width !== px || c.height !== py) { c.width = px; c.height = py; }
    const x = c.getContext('2d'); x.clearRect(0, 0, px, py);
    drawPortrait(x, c.dataset.who, px / 2, py / 2, Math.min(px, py) * 0.86, t + (c.dataset.who === 'water' ? 1.3 : 0));
  }
  const end = screen === 'ending' && $('end-art');
  if (end) (end.dataset.grand ? drawGrandEnding : drawEnding)(end, drawCharacter, t);
}

// ---------- layout ----------
function layout() {
  renderer.resize(); backdrop.resize();
  const w = innerWidth, hh = innerHeight, k = Math.min(w / WORLD_W, hh / WORLD_H);
  const r = { x: (w - WORLD_W * k) / 2, y: (hh - WORLD_H * k) / 2 }, st = document.documentElement.style;
  st.setProperty('--wx', r.x + 'px'); st.setProperty('--wy', r.y + 'px'); st.setProperty('--ww', WORLD_W * k + 'px'); st.setProperty('--wh', WORLD_H * k + 'px'); st.setProperty('--tile', TILE * k + 'px');
  if (screen === 'game') view.classList.toggle('side', r.x > 92 && TILE * k < 30);
}
addEventListener('resize', layout);
addEventListener('touchstart', () => { if (!app.touch) app.touch = true; document.body.classList.add('touch'); }, { passive: true });
document.body.classList.toggle('touch', app.touch);
document.addEventListener('gesturestart', (e) => e.preventDefault());
function fullscreen() {
  const d = document;
  if (d.fullscreenElement) return d.exitFullscreen();
  d.documentElement.requestFullscreen?.().then(() => screenLock()).catch(() => {});
}
const screenLock = () => window.screen.orientation?.lock?.('landscape').catch(() => {});

// ---------- online ----------
const base = () => location.href.split('#')[0];
/** One host tab per room: the lock tells a reload apart from a second tab in the same browser. */
async function claimHost(roomId, tries) {
  if (!navigator.locks) return true;
  for (let i = 0; i < tries; i++) {
    const got = await new Promise((res) => {
      navigator.locks.request('et-host-' + roomId, { ifAvailable: true }, (lock) => {
        res(!!lock);
        return lock && new Promise((r) => { releaseLock = r; });
      }).catch(() => res(true));
    });
    if (got) return true;
    await new Promise((r) => setTimeout(r, 120));
  }
  return false;
}
async function hostOnline(fresh) {
  let link = !fresh && parseRoomLink({ hash: ls.get('hosted')?.hash || '' });
  if (link && await claimHost(link.roomId, 1)) link.url = base() + ls.get('hosted').hash;
  else { link = newRoomLink(base()); await claimHost(link.roomId, 1); }
  ls.set('hosted', { roomId: link.roomId, hash: new URL(link.url).hash });
  connect(link, true);
  showLobby();
}
function newRoom() { room?.close(); releaseLock?.(); releaseLock = null; hostOnline(true); }
function connect(link, isHost) {
  const saved = ss.get('room');
  const same = saved?.roomId === link.roomId;
  app.online = { url: link.url || base() + location.hash, roomId: link.roomId, isHost, hostRole: same && saved.hostRole === 1 ? 1 : 0, entered: isHost || (same && !!saved.entered), peerIn: false, peerName: null };
  app.status = { state: 'connecting', via: null, rtt: null };
  if (isHost) history.replaceState(null, '', app.online.url);
  remember();
  const r = room = createRoom({ roomId: link.roomId, key: link.key, isHost });
  r.on('status', (s) => { if (r === room) onStatus(s); });
  r.on('peer', () => { if (r === room) { handedAt = -1e9; app.online.peerIn = false; partnerAway = false; hello(false); } });
  r.on('message', (m) => { if (r === room && m && typeof m === 'object') onMessage(m); });
}
function remember() { const o = app.online; ss.set('room', o && { roomId: o.roomId, isHost: o.isHost, hostRole: o.hostRole, entered: o.entered }); }
function showLobby() { endSession(); show('lobby', lobbyScreen(app)); }
function enterAsGuest() { audio.unlock(); app.online.entered = true; remember(); hello(false); proceed(); }
/** leave the lobby as soon as both are in */
function proceed() {
  const o = app.online;
  if (!o?.entered || session) return;
  if (!o.peerIn) { if (screen !== 'lobby') showLobby(); else view.refresh(); return; }
  if (screen === 'lobby' || screen === 'join') { app.sel = o.sel ?? mapStart(); showMap(); }
}
function leave() {
  if (session && !app.online) return showMap();
  if (app.online) {
    room?.close(); room = null; app.online = null; releaseLock?.(); releaseLock = null;
    ss.set('room', null); ss.set('game', null);
    history.replaceState(null, '', base());
  }
  showTitle();
}
let wasConnected = false, handedAt = -1e9;
function onStatus(s) {
  const before = app.status.state;
  app.status = s;
  if (s.state === 'connected' && !wasConnected) { wasConnected = true; audio.play('join'); }
  if (s.state === 'reconnecting' && before === 'connected') { wasConnected = false; audio.play('drop'); if (screen !== 'game') { app.online.peerIn = false; if (screen === 'map') toast(`${app.name(1 - app.me)} dropped out for a moment`); } }
  if (s.state === 'connected' && before === 'reconnecting') hello(false);
  app.refresh();
  const js = $('join-status'); if (js && s.state === 'connected') text(js, 'Your partner is already waiting');
}
function hello(re) {
  const o = app.online;
  if (!o || !room) return;
  room.send({ k: 'hello', name: settings.names[app.me], in: o.entered, re: !!re, v: VERSION, prog: progress, sel: o.isHost && screen === 'map' ? app.sel + 1 : undefined, roles: o.isHost ? { host: o.hostRole } : undefined, game: session ? { level: levelIndex + 1, startId } : null });
}
function setRole(r) { const o = app.online; if (o.hostRole !== r) { o.hostRole = r; o.peerName = null; remember(); return true; } return false; }
function swapRoles() {
  const o = app.online;
  if (!o || session) return;
  if (!o.isHost) { ask('swap'); return; }
  setRole(1 - o.hostRole);
  room.send({ k: 'roles', roles: { host: o.hostRole } }); hello(true);
  toast(`You are now ${app.name(app.me)}`); view.refresh();
}
const validRole = (m) => isInt(m.roles?.host, 0, 1);
const validLevel = (v) => isInt(v, 1, LEVELS.length) && !LEVELS[v - 1].soon;
const validId = (v) => isInt(v, 1, 2 ** 31);

/** guest: go where the host is on the map, also when our own map opens only later */
function followSel(i) {
  app.online.sel = i;
  if (screen !== 'map') return;
  setSel(i); view.refresh();
}
function onHello(m) {
  const o = app.online, theirs = m.game && validLevel(m.game.level) && validId(m.game.startId) ? m.game : null;
  if (!o.isHost && validRole(m)) setRole(m.roles.host);
  const first = !o.peerIn;
  o.peerName = cleanName(m.name, null);
  o.peerIn = m.in === true;
  if (!o.isHost && validLevel(m.sel)) followSel(m.sel - 1);
  if (mergeProgress(m.prog) && screen === 'map' && o.isHost && first) select(firstOpen(chapterOf(app.sel)));
  if (m.v !== VERSION && first) toast('One of you has an older copy of the game. Reload both pages.', 6000);
  if (!m.re) hello(true);
  if (!o.entered || !o.peerIn) { app.refresh(); return; }
  // two hellos can cross right after a reload; one handover answers both
  if (session && performance.now() - handedAt < 3000) { app.refresh(); return; }
  if (session && (!theirs || (theirs.startId !== startId && o.isHost))) handOver();
  else if (!session && !theirs && o.isHost) {
    const g = ss.get('game'); // both pages were reloaded: begin the same level again
    if (g?.room === o.roomId && validLevel(g.level)) startLevel(g.level); else proceed();
  } else if (!session && !theirs) proceed();
  app.refresh();
}
/** The partner's page lost the running level: rebuild both sides from this page's state. */
function handOver() {
  if (session.confirmedStatus === 'won') { if (app.online.isHost) toMap(); return; }
  handedAt = performance.now();
  const state = session.exportState(), id = newId();
  room.send({ k: 'resume', level: levelIndex + 1, startId: id, roles: { host: app.online.hostRole }, state });
  begin(levelIndex, id, state);
}
function onMessage(m) {
  const o = app.online;
  if (!o) return;
  const fromHost = !o.isHost;
  switch (m.k) {
    case 'hello': onHello(m); break;
    case 'start': if (fromHost && validLevel(m.level) && validId(m.startId) && validRole(m)) { o.entered = o.peerIn = true; remember(); setRole(m.roles.host); begin(m.level - 1, m.startId); } break;
    case 'resume': if (typeof m.state === 'string' && m.state.length < 200000 && validLevel(m.level) && validId(m.startId) && validRole(m)) { o.peerIn = true; if (fromHost) setRole(m.roles.host); try { begin(m.level - 1, m.startId, m.state); } catch (e) { console.warn('resume', e); if (o.isHost) startLevel(m.level); else ask('restart'); } } break;
    case 'roles': if (fromHost && validRole(m) && !session) { if (setRole(m.roles.host)) toast(`You are now ${app.name(app.me)}`); hello(true); app.refresh(); } break;
    case 'emote': if (isInt(m.e, 0, EMOTES.length - 1)) showEmote(1 - app.me, m.e); break;
    case 'pause': if (typeof m.on === 'boolean') setPaused(m.on, true); break;
    case 'sel': if (fromHost && validLevel(m.level)) followSel(m.level - 1); break;
    case 'menu': if (fromHost && o.entered) { ss.set('game', null); showMap(); } break;
    case 'end': if (fromHost && o.entered) showEnding(isInt(m.ch, 0, CHAPTERS.length - 1) ? m.ch : chapterOf(levelIndex)); break;
    case 'prog': if (mergeProgress(m.p) && screen === 'map') app.refresh(); break;
    case 'away': partnerAway = m.on === true; break;
    case 'req': if (o.isHost) onRequest(m); break;
  }
}
function onRequest(m) {
  const who = app.name(1 - app.me);
  const okCh = m.what === 'chapter' && isInt(m.ch, 0, CHAPTERS.length - 1), okLevel = m.what === 'level' && validLevel(m.level);
  if ((okCh || okLevel) && screen === 'ending') { toast(`${who} went back to the map`); toMap(); } // the guest went ahead to the map
  if (okCh && screen === 'map') { if (m.ch !== chapterOf(app.sel)) { toast(`${who} opened ${CHAPTERS[m.ch].name}`); openChapter(m.ch); } else shareSel(); }
  else if (okLevel && screen === 'map') { app.wish = m.level - 1; select(app.wish); toast(`${who} wants to play level ${m.level}`, 4000); }
  else if (m.what === 'restart' && session) { toast(`${who} restarted the level`); startLevel(levelIndex + 1); }
  else if (m.what === 'next' && session?.confirmedStatus === 'won') next();
  else if (m.what === 'menu' && session) { toast(`${who} went back to the map`); toMap(); }
  else if (m.what === 'swap' && !session) swapRoles();
}
document.addEventListener('visibilitychange', () => { if (app.online && room) room.send({ k: 'away', on: document.hidden }); });
addEventListener('hashchange', () => { const l = parseRoomLink(location); if (l && l.roomId !== app.online?.roomId) location.reload(); });

// ---------- boot ----------
async function boot() {
  layout(); last = performance.now(); requestAnimationFrame(frame);
  const link = parseRoomLink(location), jump = +params.get('level');
  if (params.get('local') === '1' && validLevel(jump)) return startLevel(jump);
  if (!link) return showTitle();
  const saved = ss.get('room'), here = saved?.roomId === link.roomId;
  const knownHost = here ? saved.isHost : ls.get('hosted')?.roomId === link.roomId;
  link.url = location.href;
  const isHost = knownHost && await claimHost(link.roomId, here ? 12 : 3);
  connect(link, isHost);
  if (isHost || app.online.entered) showLobby(); else show('join', joinScreen(app));
}
window.__game = {
  get session() { return session; }, get L() { return session ? app.L : null; }, get level() { return session ? LEVELS[levelIndex] : null; },
  get room() { return room; }, get screen() { return screen; }, get app() { return app; }, get paused() { return paused; },
  startLevel, setBot(fn) { bot = fn; }, showEnding,
};
boot();
