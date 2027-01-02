// World renderer: letterboxed canvas 2D. Reads sim state, never writes to it.
import { TILE as T, WORLD_W as W, WORLD_H as H, PW, PH, WHO } from '../const.js';
import { drawCharacter } from './characters.js';
import { getTheme, CH_COLORS, PORTAL_COLORS } from './themes.js';
import { clamp, lerp, rgba, glow, colorDist } from './util.js';
import { bakeLayers, gridOf, runsOf, isPool, placeLamps } from './bake.js';
import { createParticles } from './particles.js';
import * as E from './entities.js';
import * as P from './pieces2.js';
import * as N3 from './pieces3.js';
import { createDark } from './dark.js';

const NEUTRAL = '#dfe4ee', EMOTE_S = 2.5, YOU_S = 3;
const rnd = (a, b) => a + Math.random() * (b - a);

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const sp = E.createSprites(), fx = createParticles(), night = createDark();
  const cam = { s: 1, ox: 0, oy: 0, cw: 1, ch: 1 };
  const emotes = [null, null];
  let quality = 'high', L = null, th = getTheme(), lv = null, layers = null, bakedS = 0, dirtyAt = 0;
  let last = null, t0 = null, shake = 0, fadeIn = 0, lastStatus = 'play', ambientT = 0;
  const trail = [0, 0];

  // stable channel -> colour + symbol, by order of appearance in the level
  function channelInfo(ents) {
    const ids = new Map();
    const add = (c) => { if (!ids.has(c)) ids.set(c, ids.size); };
    const late = new Set(ents.filter((d) => d.type === 'button' && d.sym).flatMap((d) => d.chs || [])); // shown as wall symbols: they must not use up the 16 channel badges
    for (const d of ents) for (const c of d.chs || []) if (!late.has(c)) add(c);
    for (const c of late) add(c);
    for (const d of ents) for (const c of d.seq || []) add(c);
    channelInfo.badge = (c) => { const i = ids.get(c) || 0; return { key: String(i), color: CH_COLORS[i % CH_COLORS.length], sym: i }; };
    return ents.map((d) => {
      const list = (d.chs || []).map((c) => ids.get(c));
      if (!list.length) return d.type === 'platform' ? { key: 'n' + (d.color || ''), color: d.color || NEUTRAL, sym: 0, syms: [] } : null;
      return { key: list.join('_'), color: CH_COLORS[list[0] % CH_COLORS.length], sym: list[0], syms: list, colors: list.map((i) => CH_COLORS[i % CH_COLORS.length]) };
    });
  }
  // a level's own portal colour is kept unless it could be mistaken for a channel or another portal
  function portalInfo(ents, ci) {
    const used = [...new Set(ents.flatMap((d, k) => (d.chs ? ci[k].syms.map((i) => CH_COLORS[i % CH_COLORS.length]) : [])))]; let n = 0;
    return ents.map((d) => {
      if (d.type !== 'portal') return null;
      const gap = (c) => Math.min(999, ...used.map((u) => colorDist(u, c)));
      const col = d.color && gap(d.color) > 150 ? d.color : PORTAL_COLORS.reduce((a, b) => (gap(b) > gap(a) ? b : a));
      used.push(col); return { col, name: String.fromCharCode(65 + (n++ % 26)) };
    });
  }
  // One failing entity is skipped and logged once; the rest of the frame still draws.
  const failed = new Map();
  let frameX = 0, frameY = 0;
  function beginWorld() { // clip to the letterboxed world and enter world units
    const S = cam.s;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.beginPath(); ctx.rect(cam.ox, cam.oy, W * S, H * S); ctx.clip(); ctx.setTransform(S, 0, 0, S, frameX, frameY);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.setLineDash([]);
  }
  function safe(id, fn) {
    const n = failed.get(id) || 0; if (n > 20) return; // give up on it until the next level
    try { fn(); } catch (err) {
      if (!n) console.error('renderer: could not draw ' + id, err);
      failed.set(id, n + 1); for (let i = 0; i < 16; i++) ctx.restore(); beginWorld(); // drop any half-finished clip or transform
    }
  }
  let g = ctx, viewer = null, cur = null; // g: where entities are drawn (a scratch canvas while something is revealed by light)
  const other = (who) => viewer !== null && who && (viewer === 0) !== (who === 'fire'); // private to the partner
  const LIT_BY = { fire: [0], water: [1], both: [0, 1] };
  function rectsOf(k, d) { // where an entity is now, with room for badges
    const e = cur.e[k] || {}, R = (x, y, w, h, m = 34) => ({ x: x - m, y: y - m, w: w + m * 2, h: h + m * 2 });
    if (d.type === 'portal') return [[d.px, d.py], [d.px2, d.py2], ...(d.px3 === undefined ? [] : [[d.px3, d.py3]])].map(([x, y]) => R(x, y, 32, 64));
    if (d.type === 'laser') { const xs = [d.px, d.px + 32], ys = [d.py, d.py + 32]; (e.pts || []).forEach((v, i) => (i & 1 ? ys : xs).push(v)); const x = Math.min(...xs), y = Math.min(...ys); return [R(x, y, Math.max(...xs) - x, Math.max(...ys) - y, 22)]; }
    if (d.type === 'code') { const q = P.codeRect(d); return [R(q.x, q.y, q.w, q.h)]; }
    return [R(e.x ?? d.px, e.y ?? d.py, d.pw || T, d.ph || T)];
  }
  function each(type, fn) {
    for (const k of lv[type]) {
      const d = L.ents[k]; if (other(d.see)) continue;
      const who = lv.dark && LIT_BY[d.glow];
      if (who) safe(type + ' ' + k, () => { for (const q of rectsOf(k, d)) night.reveal(ctx, Math.min(2, cam.s), q, who, (c) => { g = c; try { fn(k, d); } finally { g = ctx; } }); });
      else safe(type + ' ' + k, () => fn(k, d));
    }
  }
  function resize() {
    const cw = canvas.clientWidth || window.innerWidth || W, ch = canvas.clientHeight || window.innerHeight || H;
    const dpr = Math.min(window.devicePixelRatio || 1, quality === 'low' ? 1.25 : 2);
    const pw = Math.max(1, Math.round(cw * dpr)), ph = Math.max(1, Math.round(ch * dpr));
    if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
    cam.cw = pw; cam.ch = ph; cam.s = Math.min(pw / W, ph / H); cam.ox = Math.round((pw - W * cam.s) / 2); cam.oy = Math.round((ph - H * cam.s) / 2);
    dirtyAt = performance.now();
  }
  function bake() {
    bakedS = clamp(cam.s, 0.5, quality === 'low' ? 1.25 : 2.4); sp.reset(Math.max(1, bakedS));
    layers = bakeLayers(L, th, bakedS, lv.lamps, (c) => {
      const part = (fn) => { c.save(); try { fn(); } catch (err) { console.error('renderer: bake', err); } c.restore(); };
      L.ents.forEach((d, k) => { if (d.type === 'platform' && !hiddenAtTimes(d)) part(() => E.bakeTrack(c, d, lv.ci[k])); });
      L.doors.forEach((d, i) => d && part(() => E.bakeDoorFrame(c, d, i, th)));
    });
  }
  const hiddenAtTimes = (d) => d.see || (L.level.dark && d.glow); // nothing about these may be baked in
  function poolRuns() { // pools are cut where a freezing part begins or ends
    return runsOf(L, isPool).flatMap((r) => {
      const fz = L.ents.flatMap((d, k) => (d.type === 'freeze' && d.y === r.r && d.x < r.c + r.n && d.x + d.w > r.c ? [k] : [])); if (!fz.length) return [r];
      const cuts = [...new Set([r.c, r.c + r.n, ...fz.flatMap((k) => [L.ents[k].x, L.ents[k].x + L.ents[k].w])])].filter((c) => c >= r.c && c <= r.c + r.n).sort((a, b) => a - b);
      return cuts.slice(1).map((e, i) => { const c = cuts[i], n = e - c; return { ...r, c, n, x: c * T, w: n * T, bx: r.x, bw: r.w, fz: fz.filter((k) => L.ents[k].x <= c && L.ents[k].x + L.ents[k].w >= e) }; });
    });
  }
  function setLevel(level) {
    L = level; th = getTheme(L.level.theme);
    const g = gridOf(L), ci = channelInfo(L.ents);
    failed.clear();
    lv = {
      ci, dark: !!L.level.dark, lamps: L.level.dark ? [] : placeLamps(L, g), pools: poolRuns().map((r) => E.makePool(ctx, r)), belts: runsOf(L, (c) => c === '<' || c === '>'), ice: runsOf(L, (c) => c === 'I'),
      gate: portalInfo(L.ents, ci),
      an: new Float32Array(L.ents.length).fill(-1), an2: new Float32Array(L.ents.length), px: new Float32Array(L.ents.length).fill(NaN), spin: new Float32Array(L.ents.length),
    };
    for (const n of ['platform', 'crumble', 'fan', 'portal', 'button', 'lever', 'spring', 'laser', 'mirror', 'receiver', 'heart', 'box', 'lantern', 'balance', 'bell', 'freeze', 'code', 'sign', 'note']) lv[n] = L.ents.flatMap((d, k) => (d.type === n ? [k] : []));
    // looks shared by several entities: twins, bells and the crates they reset, balances, code slots
    const twins = [...new Set(L.ents.filter((d) => d.type === 'box' && d.twin !== undefined).map((d) => d.twin))]; lv.twins = twins.map((id) => ({ ids: lv.box.filter((k) => L.ents[k].twin === id), k: 0 }));
    lv.crate = L.ents.map((d) => { if (d.type !== 'box') return null; const b = d.id === undefined ? -1 : lv.bell.findIndex((k) => (L.ents[k].boxes || []).includes(d.id)), o = {}; if (d.twin !== undefined) { o.twin = twins.indexOf(d.twin); o.flip = !!d.flip; } if (d.mirror) o.mirror = d.mirror; if (b >= 0) o.bell = b; return Object.keys(o).length ? o : null; });
    lv.rigs = new Map(lv.balance.map((k, n) => [k, { rig: P.rigBalance(L, L.ents[k], g), col: P.BAL_COLORS[n % P.BAL_COLORS.length], n, sides: L.ents.flatMap((d, j) => (d.bal === k ? [j] : [])) }]));
    lv.slots = new Map(lv.code.map((k) => [k, (L.ents[k].seq || []).map((c) => { const b = L.ents.find((d) => d.type === 'button' && d.sym && (d.chs || []).includes(c)); return b ? { sym: b.sym } : { ci: channelInfo.badge(c) }; })]));
    lv.ceil = new Map(lv.bell.map((k) => { const d = L.ents[k]; let r = clamp(d.y | 0, 0, 21); while (r > 0 && !g.solid(d.x | 0, r)) r--; return [k, (r + 1) * T]; }));
    lv.lights = []; for (const p of lv.pools) lv.lights.push([p.x + p.w / 2, p.y + 6, p.w / 2 + 62, 62, 0.8]); for (const d of L.doors) if (d) lv.lights.push([d.x + d.w / 2, d.y + 30, 86, 86, 0.85]);
    // a "?" that shares its place with a real symbol only means something to the one who cannot see it: a shared screen skips it
    lv.cover = new Set(lv.sign.filter((k) => { const d = L.ents[k]; return d.sym === 'question' && d.see && L.ents.some((o) => o.type === 'sign' && o !== d && o.sym !== 'question' && o.x === d.x && o.y === d.y); }));
    lv.notes = new Map(lv.note.map((k) => [k, N3.noteBox(L.ents[k])]));
    lv.links = L.level.links ? N3.findLinks(L, (d) => d.see || d.glow) : [];
    lv.priv = L.ents.flatMap((d, k) => (d.see ? [k] : []));
    fx.clear(); emotes[0] = emotes[1] = null; t0 = null; shake = 0; fadeIn = 0; lastStatus = 'play';
    resize(); bake(); dirtyAt = 0;
  }

  // ---------- events ----------
  const low = () => quality === 'low';
  const N = (n) => (low() ? Math.ceil(n * 0.4) : n);
  const HUSH = { button: 1, lever: 1, beam: 1, crumble: 1, spring: 1, bell: 1, heart: 1 };
  const TINT = [['#ffb13d', '#ff6a2b', '#ffe59a'], ['#8fdcff', '#38a8ff', '#e2f7ff']];
  function onEvents(events, s) {
    if (!events || !L) return;
    for (const v of events) {
      const p = v.p !== undefined && s ? s.p[v.p] : null, x = v.x ?? (p ? p.x + PW / 2 : W / 2), y = v.y ?? (p ? p.y + PH : H / 2), c = TINT[v.p === 1 ? 1 : 0];
      if (lv.priv.length && HUSH[v.e] && lv.priv.some((k) => other(L.ents[k].see) && Math.abs(L.ents[k].px + (L.ents[k].pw || T) / 2 - x) < 3 && Math.abs(L.ents[k].py + 16 - y) < 20)) continue; // sparks must not give away what only the partner sees
      switch (v.e) {
        case 'jump': for (let i = N(7); i--;) fx.add('smoke', x + rnd(-8, 8), y - 2, rnd(-45, 45), rnd(-22, 4), rnd(0.25, 0.45), rnd(2, 4), th.cap, 0, 0.45, 3); break;
        case 'land': for (let i = N(10); i--;) { const d = i & 1 ? 1 : -1; fx.add('smoke', x + d * 6, y - 2, d * rnd(30, 95), rnd(-24, -2), rnd(0.25, 0.5), rnd(2, 4.5), th.cap, 0, 0.5, 4); } break;
        case 'step': if (!low()) fx.add('smoke', x, y - 1, rnd(-12, 12), rnd(-16, -4), 0.3, 2.2, th.cap, 0, 0.32); break;
        case 'push': fx.add('smoke', x, y - 1, rnd(-18, 18), rnd(-14, -4), 0.35, 3, th.stoneHi, 0, 0.4); break;
        case 'gem': {
          const col = v.kind === 'r' ? '#ff7a4a' : v.kind === 'b' ? '#5db4ff' : '#ffffff';
          for (let i = N(16); i--;) { const a = (i / N(16)) * 6.283, q = rnd(60, 150); fx.add(i % 3 ? 'glow' : 'star', x, y, Math.cos(a) * q, Math.sin(a) * q, rnd(0.35, 0.7), rnd(4, 7), col, 60, 1, 2.5); } break;
        }
        case 'heart': for (let i = N(22); i--;) { const a = rnd(0, 6.283), q = rnd(40, 150); fx.add('heart', x, y, Math.cos(a) * q, Math.sin(a) * q - 40, rnd(0.8, 1.5), rnd(4, 8), i & 1 ? '#ff7a5c' : '#5db4ff', -20, 1, 1.6); } break;
        case 'button': case 'lever': case 'beam': for (let i = N(8); i--;) fx.add('glow', x + rnd(-9, 9), y - 6, rnd(-60, 60), rnd(-90, -20), rnd(0.25, 0.5), 4, '#ffe9a8', 140); break;
        case 'crumble': for (let i = N(9); i--;) fx.add('chip', x + rnd(-26, 26), y + 12, rnd(-22, 22), rnd(0, 40), rnd(0.4, 0.8), rnd(1.6, 3), th.stone, 420); break;
        case 'spring': for (let i = N(9); i--;) fx.add('star', x + rnd(-12, 12), y - 18, rnd(-60, 60), rnd(-170, -60), rnd(0.3, 0.55), 6, '#ffc4dc', 180); break;
        case 'portal': for (let i = N(20); i--;) { const a = rnd(0, 6.283), q = rnd(40, 130); fx.add('glow', x, y, Math.cos(a) * q, Math.sin(a) * q * 1.4, rnd(0.3, 0.6), 6, i % 3 ? '#c9a2ff' : '#ffffff', 0, 1, 3); } break;
        case 'die': // fire goes out in steam, water boils off in droplets
          shake = 1;
          for (let i = N(24); i--;) fx.add('smoke', x + rnd(-10, 10), y + rnd(-18, 18), rnd(-55, 55), rnd(-110, -15), rnd(0.5, 1), rnd(5, 10), v.p === 1 ? '#dff4ff' : '#6b6268', -30, 0.6, 2);
          for (let i = N(18); i--;) fx.add(v.p === 1 ? 'drop' : 'glow', x, y, rnd(-150, 150), rnd(-230, -40), rnd(0.5, 0.9), v.p === 1 ? 3.4 : 6, c[i % 3], 430); break;
        case 'lantern': for (let i = N(34); i--;) { const a = rnd(0, 6.283), q = rnd(50, 210); fx.add(i % 4 ? 'glow' : 'star', x, y - 28, Math.cos(a) * q, Math.sin(a) * q - 30, rnd(0.5, 1.1), rnd(5, 9), i3('#ffb13d', '#fff0b0', '#ff7a45', '#7fd0ff'), 30, 1, 2.2); } break;
        case 'bell': for (let i = N(14); i--;) { const a = rnd(0, 6.283); fx.add('star', x, y, Math.cos(a) * 110, Math.sin(a) * 110, rnd(0.4, 0.7), 6, '#ffe59a', 0, 1, 2.5); }
          for (const k of lv.bell) { const d = L.ents[k]; if (Math.abs(d.px + 16 - x) < 2 && Math.abs(d.py + 16 - y) < 2) for (const j of lv.box) if ((d.boxes || []).includes(L.ents[j].id)) for (let i = N(9); i--;) fx.add('smoke', L.ents[j].px + rnd(0, 30), L.ents[j].py + rnd(6, 30), rnd(-40, 40), rnd(-40, 0), rnd(0.35, 0.7), rnd(3, 6), '#fff0c8', 0, 0.55, 3); } break;
        case 'codeBad': case 'codeOk': case 'codeDone': for (const k of lv.code) { const d = L.ents[k]; if (Math.abs(d.px + 16 - x) > 2 || Math.abs(d.py + 16 - y) > 2 || other(d.see)) continue; const q = P.codeRect(d); if (v.e === 'codeBad') lv.an2[k] = 1;
          for (let i = N(v.e === 'codeDone' ? 26 : 7); i--;) fx.add(v.e === 'codeDone' ? 'star' : 'glow', q.x + rnd(4, q.w - 4), q.y + rnd(4, q.h), rnd(-70, 70), rnd(-120, -20), rnd(0.3, 0.8), rnd(4, 7), v.e === 'codeBad' ? '#ff6a5a' : v.e === 'codeDone' ? '#a8ff94' : '#fff0b0', 120); } break;
        case 'freeze': case 'thaw': for (const k of lv.freeze) { const d = L.ents[k]; if (Math.abs(d.py - y) > 2 || Math.abs(d.px + (d.w * T) / 2 - x) > 2) continue; for (let i = N(d.w * 6); i--;) { const q = d.px + rnd(2, d.w * T - 2);
          if (v.e === 'freeze') fx.add(i & 1 ? 'star' : 'dot', q, y + rnd(-4, 6), rnd(-14, 14), rnd(-46, -8), rnd(0.5, 1), rnd(2, 5), '#e2f8ff', 20, 0.9); else fx.add(i % 3 ? 'smoke' : 'drop', q, y + rnd(-2, 6), rnd(-10, 10), rnd(-52, -14), rnd(0.4, 0.8), rnd(2.4, 5), '#d5f0ff', i % 3 ? -10 : 220, 0.5); } } break;
        case 'respawn': fadeIn = 0.35; if (s) for (let i = 0; i < 2; i++) for (let k = N(12); k--;) fx.add('glow', s.p[i].x + rnd(0, PW), s.p[i].y + PH, rnd(-14, 14), rnd(-120, -30), rnd(0.4, 0.8), 5, TINT[i][k % 3]); break;
        case 'win': for (const d of L.doors) for (let i = N(26); i--;) fx.add('heart', d.x + d.w / 2 + rnd(-20, 20), d.y + rnd(10, 50), rnd(-80, 80), rnd(-190, -50), rnd(1, 2.2), rnd(4, 9), ['#ff7a5c', '#5db4ff', '#ff8fc0'][i % 3], 40, 1, 0.8); break;
      }
    }
  }
  function ambient(dt, s, pos) {
    ambientT -= dt;
    if (ambientT <= 0) {
      ambientT = low() ? 0.6 : 0.16; const x = rnd(40, W - 40), y = rnd(40, H - 40);
      switch (th.ambient) {
        case 'snow': fx.add('dot', x, rnd(0, H * 0.6), rnd(-12, 12), rnd(18, 36), 5, rnd(1, 2.2), '#ffffff', 0, 0.5); break;
        case 'leaves': fx.add('chip', -10, rnd(40, H * 0.8), rnd(60, 130), rnd(4, 24), 6, rnd(1.8, 3), i3('#b9cf7c', '#e6d38a', '#86b07a'), 0, 0.45); break;
        case 'firefly': fx.add('glow', x, y, rnd(-14, 14), rnd(-14, 14), 3, 3.6, '#d9ff8a', 0, 0.6); break;
        case 'sparkle': fx.add('star', x, y, 0, -4, 1.3, rnd(3, 5), '#e8c6ff', 0, 0.5); break;
        case 'motes': fx.add('glow', x, y, rnd(-6, 6), rnd(-16, -5), 4, 3, '#ffe9b0', 0, 0.5); break;
        default: fx.add('dot', x, y, rnd(-7, 7), rnd(-7, 4), 4, rnd(0.8, 1.6), '#ffdca0', 0, 0.3);
      }
      for (const p of lv.pools) if (p.ch === 'L' && Math.random() < 0.3) fx.add('glow', p.x + rnd(6, p.w - 6), p.y + 6, rnd(-8, 8), rnd(-55, -25), rnd(0.6, 1.2), 3.6, '#ffae4a');
    }
    for (let i = 0; i < 2; i++) { // embers and drops that trail the characters
      const p = s.p[i]; if (p.dead || p.door >= 1) continue;
      trail[i] -= dt * (1 + Math.hypot(p.vx, p.vy) * 0.7); if (trail[i] > 0) continue;
      trail[i] = low() ? 0.6 : 0.24; const x = pos[i].x + PW / 2 + rnd(-8, 8), y = pos[i].y + rnd(2, PH - 8);
      if (i === 0) fx.add('glow', x, y, rnd(-10, 10) - p.vx * 6, rnd(-52, -22), rnd(0.35, 0.7), rnd(3, 5), TINT[0][(Math.random() * 3) | 0]);
      else fx.add('drop', x, y, rnd(-12, 12) - p.vx * 6, rnd(-18, 8), rnd(0.35, 0.6), rnd(1.8, 2.8), TINT[1][(Math.random() * 3) | 0], 240, 0.85);
    }
  }
  const i3 = (...a) => a[(Math.random() * a.length) | 0];

  // ---------- frame ----------
  const posP = [{ x: 0, y: 0 }, { x: 0, y: 0 }], tmp = { x: 0, y: 0 };
  function at(cur, old, a, out) {
    if (old && Math.abs(cur.x - old.x) <= 60 && Math.abs(cur.y - old.y) <= 60) { out.x = lerp(old.x, cur.x, a); out.y = lerp(old.y, cur.y, a); } else { out.x = cur.x; out.y = cur.y; }
    return out;
  }
  function ease(k, target, dt, rate = 16) { const a = lv.an; a[k] = a[k] < 0 ? target : a[k] + (target - a[k]) * Math.min(1, dt * rate); return a[k]; }

  function draw(s, { time = 0, me = null, prev = null, alpha = 1 } = {}) {
    if (!L || !s) return;
    if (dirtyAt && performance.now() - dirtyAt > 140) { dirtyAt = 0; if (Math.abs(clamp(cam.s, 0.5, low() ? 1.25 : 2.4) - bakedS) > 0.01) bake(); }
    const dt = last === null ? 0 : clamp(time - last, 0, 0.05), t = time; last = time; if (t0 === null) t0 = time;
    const old = prev && prev !== s && prev.t <= s.t && prev.status === s.status ? prev : null, lo = low();
    if (lastStatus === 'dead' && s.status === 'play' && !fadeIn) fadeIn = 0.35; lastStatus = s.status;
    for (let i = 0; i < 2; i++) at(s.p[i], old && old.p[i], alpha, posP[i]);
    ambient(dt, s, posP); fx.update(dt); shake = Math.max(0, shake - dt * 3); fadeIn = Math.max(0, fadeIn - dt);

    const S = cam.s, q = shake * shake * 7 * S;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = th.bar; ctx.fillRect(0, 0, cam.cw, cam.ch);
    frameX = cam.ox + Math.sin(t * 71) * q; frameY = cam.oy + Math.cos(t * 83) * q; beginWorld();
    const se = s.e, ci = lv.ci; viewer = me === 0 || me === 1 ? me : null; cur = s; g = ctx;
    const pos = (k) => at(se[k], old && old.e[k], alpha, tmp), stands = (i, x, y, w) => { const p = s.p[i]; return !p.dead && p.ground && Math.abs(p.y + PH - y) < 3 && p.x + PW > x && p.x < x + w; };
    const near = (i, d) => !s.p[i].dead && Math.hypot(posP[i].x + PW / 2 - d.px - 16, posP[i].y + PH / 2 - d.py - 16) < 1.6 * T;
    if (lv.dark) night.update(s, posP, t);
    ctx.drawImage(layers.back, 0, 0, W, H);
    safe('lamps', () => { for (const l of lv.lamps) E.drawLampLight(ctx, l, th, t); });
    for (let i = 0; i < 2; i++) safe('door ' + i, () => E.drawDoor(ctx, sp, L.doors[i], i, s.status === 'won' ? 1 : s.p[i].door, t));
    each('sign', (k, d) => { if (viewer !== null || !lv.cover.has(k)) P.drawSign(g, sp, d); });
    each('note', (k, d) => N3.drawNote(g, sp, d, lv.notes.get(k)));
    each('fan', (k, d) => { const on = ease(k, se[k].on ? 1 : 0, dt, 6); lv.spin[k] += dt * 22 * on; if (d.dir === 'left' || d.dir === 'right') P.drawSideFan(g, sp, d, ci[k], on, lv.spin[k], t, lo); else { E.drawFan(g, sp, d, ci[k], on, lv.spin[k], t, lo); if (d.boxes) P.drawLiftMarks(g, d, on, t); } });
    each('portal', (k, d) => { const v = lv.gate[k]; if (d.px3 === undefined) { E.drawPortal(g, d.px + 16, d.py + 32, v.col, t, lo); E.drawPortal(g, d.px2 + 16, d.py2 + 32, v.col, t, lo); return; }
      const q = ease(k, se[k].on ? 1 : 0, dt, 9); E.drawPortal(g, d.px + 16, d.py + 32, v.col, t, lo);
      for (const [x, y, shut] of [[d.px2, d.py2, q], [d.px3, d.py3, 1 - q]]) { if (shut < 0.6) E.drawPortal(g, x + 16, y + 32, v.col, t, lo); if (shut > 0.02) P.drawClosedPortal(g, x + 16, y + 32, v.col, Math.min(1, shut * 1.4)); } });
    each('platform', (k, d) => { if (hiddenAtTimes(d) && d.bal === undefined) E.bakeTrack(g, d, ci[k]); });
    each('balance', (k, d) => { const r = lv.rigs.get(k), pl = r.sides.map((j) => { const p = pos(j); return { x: p.x, y: p.y, w: L.ents[j].pw }; }), vy = r.sides.length ? se[r.sides[0]].vy || 0 : 0;
      lv.an2[k] += (vy - lv.an2[k]) * Math.min(1, dt * 5); P.drawBalance(g, sp, r.rig, r.col, pl, pl[0] ? pl[0].y - d.py : 0, Math.sin(t * 9) * lv.an2[k] * 1.6); });
    each('platform', (k, d) => { const p = pos(k), b = d.bal !== undefined && lv.rigs.get(d.bal);
      if (b) { P.drawPan(g, sp, p.x, p.y, d.pw, d.ph, b.col, b.n); return; }
      E.drawPlatform(g, sp, k, d, p.x, p.y, ci[k], se[k].on); if (d.both) P.drawBothMark(g, p.x, p.y, d.pw, d.ph, stands(0, se[k].x, se[k].y, d.pw), stands(1, se[k].x, se[k].y, d.pw), t); });
    each('crumble', (k, d) => { const p = pos(k); E.drawCrumble(g, sp, d, se[k], th, p.x, p.y, t); });
    ctx.drawImage(layers.front, 0, 0, W, H);
    each('freeze', (k) => { ease(k, se[k].on ? 1 : 0, dt, 7); });
    for (const p of lv.pools) safe('pool ' + p.c + ',' + p.r, () => { const k = p.fz ? p.fz.reduce((a, j) => Math.max(a, lv.an[j]), 0) : 0; E.drawPool(ctx, p, t, lo, k); if (k > 0) P.drawFrost(ctx, p, k, t); });
    each('freeze', (k, d) => P.drawFreezeBadge(g, sp, d.chs && d.chs.length ? ci[k] : null, d.px + (d.w * T) / 2, Math.min(d.py + T + 12, H - 13), lv.an[k])); // in the bottom row: on the pool itself
    each('fan', (k, d) => { if (d.dir || d.boxes) P.drawFanBadges(g, sp, d, ci[k]); else if (ci[k]) E.plaque(g, sp, ci[k], d.px + 16, d.py + d.ph + 16, 8); }); // left end, clear of a pool emblem below
    each('portal', (k, d) => { const v = lv.gate[k], three = d.px3 !== undefined; E.drawPortalBadge(g, sp, d.px + 16, d.py + 32, v.col, v.name); // over the stone, so low ceilings never cut it off
      if (!three) E.drawPortalBadge(g, sp, d.px2 + 16, d.py2 + 32, v.col, v.name);
      else { P.drawExitBadge(g, sp, d.px2 + 16, d.py2 + 32, v.col, v.name + '1', !se[k].on); P.drawExitBadge(g, sp, d.px3 + 16, d.py3 + 32, v.col, v.name + '2', se[k].on); P.drawRoute(g, sp, d.px + 16, d.py + 64 + 14, v.col, d.chs && d.chs.length ? ci[k] : null, se[k].on ? 2 : 1); }
      if (d.boxes) for (const [x, y] of [[d.px, d.py], [d.px2, d.py2], ...(three ? [[d.px3, d.py3]] : [])]) P.crateIcon(g, sp, x + 16, y + 55); });
    safe('belts', () => { for (const r of lv.belts) E.drawBelt(ctx, r, t); });
    safe('ice', () => { for (const r of lv.ice) E.drawIce(ctx, r, t); });
    each('code', (k, d) => { lv.an2[k] = Math.max(0, lv.an2[k] - dt * 1.7); P.drawCode(g, sp, d, d.chs && d.chs.length ? ci[k] : null, lv.slots.get(k), se[k].on ? 99 : se[k].i, ease(k, se[k].on ? 1 : 0, dt, 6), lv.an2[k], t); });
    each('button', (k, d) => E.drawButton(g, sp, d, d.sym ? { ...ci[k], color: P.SIGN_COLORS[d.sym] || P.SIGN_COLORS.question } : ci[k], ease(k, se[k].on ? 1 : 0, dt, 22), t, d.sym ? P.drawSymPlate : null));
    each('lever', (k, d) => E.drawLever(g, sp, d, ci[k], ease(k, se[k].on ? 1 : 0, dt, 14)));
    each('spring', (k, d) => E.drawSpring(g, sp, d, se[k].t));
    each('mirror', (k, d) => E.drawMirror(g, sp, d, ci[k], (ease(k, se[k].a === '/' ? 0 : 1, dt, 12) - 0.5) * Math.PI * 0.5));
    each('receiver', (k, d) => E.drawReceiver(g, sp, d, ci[k], ease(k, se[k].on ? 1 : 0, dt, 12), t));
    each('bell', (k, d) => P.drawBell(g, sp, d, lv.bell.indexOf(k), lv.ceil.get(k), se[k].t, t));
    each('lantern', (k, d) => P.drawLantern(g, sp, d, ease(k, se[k].lit ? 1 : 0, dt, 5), near(0, d), near(1, d), t));
    safe('links', () => { for (const l of lv.links) { // shown while somebody is near either end, and for a moment after switching
      const a = L.ents[l.a], b = L.ents[l.b], p = N3.linkEnd(a, se[l.a]), q = N3.linkEnd(b, se[l.b]), on = !!se[l.a].on;
      if (l.on !== null && l.on !== on) l.hot = 1.6; l.on = on; l.hot = Math.max(0, l.hot - dt);
      const close = (i, [x, y], w) => !s.p[i].dead && Math.abs(posP[i].x + PW / 2 - x) < 2 * T + w && Math.abs(posP[i].y + PH / 2 - y) < 1.6 * T, want = l.hot > 0 || [0, 1].some((i) => close(i, p, 0) || close(i, q, b.type === 'freeze' || b.type === 'platform' ? (b.pw || b.w * T) / 2 : 0));
      l.k += ((want ? 1 : 0) - l.k) * Math.min(1, dt * 8); const c = ci[l.a], n = b.chs.find((v) => a.chs.includes(v)), m = a.chs.indexOf(n); if (l.k > 0.02) N3.drawLink(ctx, p, q, c.colors[m] || c.color, l.k, on, t);
    } });
    const crates = () => each('box', (k) => { const p = pos(k), o = lv.crate[k]; if (!o) { E.drawBox(g, sp, p.x, p.y); return; } let hit = 0;
      if (o.mirror) for (const j of lv.laser) { const q = se[j].on ? se[j].pts || [] : []; for (let i = 2; i < q.length - 2; i += 2) if (q[i] > p.x && q[i] < p.x + 30 && q[i + 1] > p.y - 1 && q[i + 1] < p.y + 31) hit = 1; } P.drawCrate(g, sp, p.x, p.y, o, ease(k, hit, dt, 14)); });
    if (lv.dark) crates(); // under the night
    each('laser', (k) => { if (se[k].on) E.drawBeam(g, se[k].pts, t, lo); });
    each('laser', (k, d) => E.drawLaser(g, sp, d, ci[k], se[k].on));
    if (lv.dark) safe('night', () => { // everything up to here is dimmed away from the lights
      const lift = s.status === 'won' ? clamp(s.st / 60, 0, 0.75) : 0, lights = lv.lights.slice();
      L.gems.forEach((q, k) => { if (!s.gems[k]) lights.push([q.x, q.y, 40, 40, 0.8]); });
      for (const k of lv.heart) if (!se[k].got) lights.push([L.ents[k].px + 16, L.ents[k].py + 16, 76, 76, 0.85]);
      for (const k of lv.lantern) { const d = L.ents[k], q = Math.max(0, lv.an[k]); lights.push([d.px + 16, d.py - 12, 58 + 120 * q, 58 + 120 * q, 0.7 + 0.25 * q]); }
      for (const k of lv.receiver) if (se[k].on && !hiddenAtTimes(L.ents[k])) lights.push([L.ents[k].px + 16, L.ents[k].py + 16, 60, 60, 0.7]);
      for (const k of lv.portal) { const d = L.ents[k]; if (!hiddenAtTimes(d)) for (const [x, y] of [[d.px, d.py], [d.px2, d.py2], ...(d.px3 === undefined ? [] : [[d.px3, d.py3]])]) lights.push([x + 16, y + 32, 66, 66, 0.7]); }
      for (const k of lv.laser) if (se[k].on && !hiddenAtTimes(L.ents[k])) { const q = se[k].pts || []; for (let i = 2; i < q.length; i += 2) lights.push([(q[i - 2] + q[i]) / 2, (q[i - 1] + q[i + 1]) / 2, Math.abs(q[i] - q[i - 2]) / 2 + 26, Math.abs(q[i + 1] - q[i - 1]) / 2 + 26, 0.8]); }
      night.draw(ctx, th, lights, lift);
    });
    for (let k = 0; k < L.gems.length; k++) if (!s.gems[k]) safe('gem ' + k, () => E.drawGem(ctx, sp, L.gems[k], k, t));
    each('heart', (k, d) => { if (!se[k].got) E.drawHeart(g, d, t, near(0, d), near(1, d)); });
    if (!lv.dark) crates();
    safe('twins', () => { // the thread shows for a moment whenever a push is passed on
      for (const w of lv.twins) { let moved = 0; for (const k of w.ids) { const v = Math.abs(se[k].x - lv.px[k]); lv.px[k] = se[k].x; if (v > 0.2 && v < 12) moved++; } w.k = moved && dt > 0 ? 1 : Math.max(0, w.k - dt * 2);
        if (w.k > 0) for (let i = 1; i < w.ids.length; i++) { if (w.ids.some((k) => hiddenAtTimes(L.ents[k]))) break; const a = se[w.ids[i - 1]], b = se[w.ids[i]]; P.drawTwinThread(ctx, a.x + 15, a.y + 15, b.x + 15, b.y + 15, lv.crate[w.ids[0]].twin, w.k, t); } }
    });
    for (const k of lv.priv) safe('private ' + k, () => { const d = L.ents[k], e = se[k];
      if (other(d.see)) { if ((d.type === 'platform' || d.type === 'crumble' || d.type === 'box') && e.s !== 2) { const p = pos(k), w = d.pw; if (stands(0, e.x, e.y, w) || stands(1, e.x, e.y, w)) P.drawShimmer(ctx, p.x, p.y, w, d.ph, t); } return; }
      if (viewer === null && !lv.cover.has(k) && !(d.type === 'heart' && e.got)) { const top = d.type === 'code' ? P.codeRect(d) : { x: e.x ?? d.px, y: e.y ?? d.py, w: d.pw || T }; P.drawPrivateMark(ctx, sp, d.see, top.x + top.w - 1, top.y - 2); } });

    if (s.status === 'won') { const a = clamp(s.st / 40, 0, 1); for (const d of L.doors) glow(ctx, d.x + d.w / 2, d.y + 32, 190, '#ffc98a', a * 0.4); } // behind the players
    // the local player is drawn last so it is never hidden behind the partner
    for (let n = 0; n < 2; n++) {
      const i = me === 0 ? 1 - n : n, p = s.p[i], pose = p.dead ? 'dead' : s.status === 'won' ? 'win' : p.push ? 'push' : 'auto';
      if (!p.dead && p.ground && p.door < 0.5) { ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(posP[i].x + PW / 2, posP[i].y + PH, 13, 2.6, 0, 0, 6.283); ctx.fill(); }
      safe('player ' + i, () => drawCharacter(ctx, WHO[i], { x: posP[i].x + PW / 2, y: posP[i].y + PH, vx: p.vx, vy: p.vy, face: p.face, ground: p.ground, t, scale: 1, pose, st: s.st / 60,
        door: s.status === 'play' ? Math.min(p.door, 0.6) : p.door })); // someone waiting in a door stays visible
    }
    safe('particles', () => fx.draw(ctx));

    const age = t - t0;
    if (me !== null && me !== undefined && age < YOU_S && !s.p[me].dead && !emotes[me]) E.drawYou(ctx, sp, posP[me].x + PW / 2, Math.max(36, posP[me].y - 28), me, clamp((YOU_S - age) * 2.5, 0, 1), t);
    for (let i = 0; i < 2; i++) if (emotes[i]) { if (emotes[i].at < 0) emotes[i].at = t; const a = t - emotes[i].at; if (a > EMOTE_S || s.p[i].dead) emotes[i] = null; else { // beside the head when the ceiling is too close
      const x = posP[i].x + PW / 2, y = posP[i].y - 28, side = y < 56; E.drawBubble(ctx, sp, clamp(side ? x + (x > W / 2 ? -46 : 46) : x, 30, W - 30), side ? 62 : y, emotes[i].e, a);
    } }

    if (s.status === 'dead' || fadeIn > 0) { // dip to dark around the 55-step respawn
      const a = s.status === 'dead' ? clamp((s.st - 32) / 22, 0, 1) * 0.85 : (fadeIn / 0.35) * 0.85; ctx.fillStyle = rgba(th.bar, a); ctx.fillRect(-20, -20, W + 40, H + 40);
    }
    ctx.restore();
  }

  return {
    resize, draw, onEvents,
    setLevel(level) { setLevel(level); },
    addEmote(i, emoji) { if (i === 0 || i === 1) emotes[i] = { e: String(emoji), at: -1 }; },
    setQuality(v) { quality = v === 'low' ? 'low' : 'high'; fx.setLimit(quality === 'low' ? 140 : 420); if (L) { resize(); bake(); dirtyAt = 0; } },
  };
}
