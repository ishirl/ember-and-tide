// World renderer: letterboxed canvas 2D. Reads sim state, never writes to it.
import { TILE as T, WORLD_W as W, WORLD_H as H, PW, PH, WHO } from '../const.js';
import { drawCharacter } from './characters.js';
import { getTheme, CH_COLORS, PORTAL_COLORS } from './themes.js';
import { clamp, lerp, rgba, glow, colorDist } from './util.js';
import { bakeLayers, gridOf, runsOf, isPool, placeLamps } from './bake.js';
import { createParticles } from './particles.js';
import * as E from './entities.js';

const NEUTRAL = '#dfe4ee', EMOTE_S = 2.5, YOU_S = 3;
const rnd = (a, b) => a + Math.random() * (b - a);

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const sp = E.createSprites(), fx = createParticles();
  const cam = { s: 1, ox: 0, oy: 0, cw: 1, ch: 1 };
  const emotes = [null, null];
  let quality = 'high', L = null, th = getTheme(), lv = null, layers = null, bakedS = 0, dirtyAt = 0;
  let last = null, t0 = null, shake = 0, fadeIn = 0, lastStatus = 'play', ambientT = 0;
  const trail = [0, 0];

  // stable channel -> colour + symbol, by order of appearance in the level
  function channelInfo(ents) {
    const ids = new Map();
    for (const d of ents) for (const c of d.chs || []) if (!ids.has(c)) ids.set(c, ids.size);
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
  const each = (type, fn) => { for (const k of lv[type]) safe(type + ' ' + k, () => fn(k, L.ents[k])); };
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
      L.ents.forEach((d, k) => { if (d.type === 'platform') part(() => E.bakeTrack(c, d, lv.ci[k])); });
      L.doors.forEach((d, i) => d && part(() => E.bakeDoorFrame(c, d, i, th)));
    });
  }
  function setLevel(level) {
    L = level; th = getTheme(L.level.theme);
    const g = gridOf(L), ci = channelInfo(L.ents);
    failed.clear();
    lv = {
      ci, lamps: placeLamps(L, g), pools: runsOf(L, isPool).map((r) => E.makePool(ctx, r)), belts: runsOf(L, (c) => c === '<' || c === '>'), ice: runsOf(L, (c) => c === 'I'),
      gate: portalInfo(L.ents, ci),
      an: new Float32Array(L.ents.length).fill(-1), spin: new Float32Array(L.ents.length),
    };
    for (const n of ['platform', 'crumble', 'fan', 'portal', 'button', 'lever', 'spring', 'laser', 'mirror', 'receiver', 'heart', 'box']) lv[n] = L.ents.flatMap((d, k) => (d.type === n ? [k] : []));
    fx.clear(); emotes[0] = emotes[1] = null; t0 = null; shake = 0; fadeIn = 0; lastStatus = 'play';
    resize(); bake(); dirtyAt = 0;
  }

  // ---------- events ----------
  const low = () => quality === 'low';
  const N = (n) => (low() ? Math.ceil(n * 0.4) : n);
  const TINT = [['#ffb13d', '#ff6a2b', '#ffe59a'], ['#8fdcff', '#38a8ff', '#e2f7ff']];
  function onEvents(events, s) {
    if (!events || !L) return;
    for (const v of events) {
      const p = v.p !== undefined && s ? s.p[v.p] : null, x = v.x ?? (p ? p.x + PW / 2 : W / 2), y = v.y ?? (p ? p.y + PH : H / 2), c = TINT[v.p === 1 ? 1 : 0];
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
    const se = s.e, ci = lv.ci;
    ctx.drawImage(layers.back, 0, 0, W, H);
    safe('lamps', () => { for (const l of lv.lamps) E.drawLampLight(ctx, l, th, t); });
    for (let i = 0; i < 2; i++) safe('door ' + i, () => E.drawDoor(ctx, sp, L.doors[i], i, s.status === 'won' ? 1 : s.p[i].door, t));
    each('fan', (k, d) => { const on = ease(k, se[k].on ? 1 : 0, dt, 6); lv.spin[k] += dt * 22 * on; E.drawFan(ctx, sp, d, ci[k], on, lv.spin[k], t, lo); });
    each('portal', (k, d) => { const v = lv.gate[k]; E.drawPortal(ctx, d.px + 16, d.py + 32, v.col, t, lo); E.drawPortal(ctx, d.px2 + 16, d.py2 + 32, v.col, t, lo); });
    each('platform', (k, d) => { const p = at(se[k], old && old.e[k], alpha, tmp); E.drawPlatform(ctx, sp, k, d, p.x, p.y, ci[k], se[k].on); });
    each('crumble', (k, d) => { const p = at(se[k], old && old.e[k], alpha, tmp); E.drawCrumble(ctx, sp, d, se[k], th, p.x, p.y, t); });
    ctx.drawImage(layers.front, 0, 0, W, H);
    for (const p of lv.pools) safe('pool ' + p.c + ',' + p.r, () => E.drawPool(ctx, p, t, lo));
    each('fan', (k, d) => { if (ci[k]) E.plaque(ctx, sp, ci[k], d.px + 16, d.py + d.ph + 16, 8); }); // left end, clear of a pool emblem below
    each('portal', (k, d) => { const v = lv.gate[k]; E.drawPortalBadge(ctx, sp, d.px + 16, d.py + 32, v.col, v.name); E.drawPortalBadge(ctx, sp, d.px2 + 16, d.py2 + 32, v.col, v.name); }); // over the stone, so low ceilings never cut it off
    safe('belts', () => { for (const r of lv.belts) E.drawBelt(ctx, r, t); });
    safe('ice', () => { for (const r of lv.ice) E.drawIce(ctx, r, t); });
    each('button', (k, d) => E.drawButton(ctx, sp, d, ci[k], ease(k, se[k].on ? 1 : 0, dt, 22), t));
    each('lever', (k, d) => E.drawLever(ctx, sp, d, ci[k], ease(k, se[k].on ? 1 : 0, dt, 14)));
    each('spring', (k, d) => E.drawSpring(ctx, sp, d, se[k].t));
    each('mirror', (k, d) => E.drawMirror(ctx, sp, d, ci[k], (ease(k, se[k].a === '/' ? 0 : 1, dt, 12) - 0.5) * Math.PI * 0.5));
    each('receiver', (k, d) => E.drawReceiver(ctx, sp, d, ci[k], ease(k, se[k].on ? 1 : 0, dt, 12), t));
    each('laser', (k) => { if (se[k].on) E.drawBeam(ctx, se[k].pts, t, lo); });
    each('laser', (k, d) => E.drawLaser(ctx, sp, d, ci[k], se[k].on));
    for (let k = 0; k < L.gems.length; k++) if (!s.gems[k]) safe('gem ' + k, () => E.drawGem(ctx, sp, L.gems[k], k, t));
    each('heart', (k, d) => { if (se[k].got) return; const near = (i) => !s.p[i].dead && Math.hypot(posP[i].x + PW / 2 - d.px - 16, posP[i].y + PH / 2 - d.py - 16) < 1.6 * T; E.drawHeart(ctx, d, t, near(0), near(1)); });
    each('box', (k) => { const p = at(se[k], old && old.e[k], alpha, tmp); E.drawBox(ctx, sp, p.x, p.y); });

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
