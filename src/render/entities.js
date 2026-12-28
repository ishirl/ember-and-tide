// Entity and liquid drawing. Every function takes plain numbers and never touches sim state.
import { TILE as T } from '../const.js';
import { TAU, clamp, hash, mix, lighten, darken, rgba, makeCanvas, rr, flamePath, dropPath, heartPath, starPath, symbol, glow } from './util.js';
import { basinPath } from './bake.js';

export const FIRE = '#ff6a2b', WATER = '#38a8ff';
const INK = '#1b1720';

// ---------- sprite cache: vector art rendered once at screen resolution ----------
export function createSprites() {
  let map = new Map(), S = 2;
  return {
    reset(scale) { map = new Map(); S = scale; },
    draw(ctx, key, x, y, w, h, fn) { // art is authored in a w x h box
      let c = map.get(key);
      if (!c) { c = makeCanvas(w * S, h * S); const k = c.getContext('2d'); k.scale(S, S); fn(k); map.set(key, c); }
      ctx.drawImage(c, x, y, w, h);
    },
  };
}

// ---------- liquids ----------
export function makePool(ctx, run) {
  const g = ctx.createLinearGradient(0, run.y + 5, 0, run.y + 29);
  const stops = { L: ['#ffe27a', '#ff8a1f', '#c22a0c'], W: ['#8fe4ff', '#2f9df0', '#1450ad'], G: ['#d7f56a', '#6fb52a', '#23510f'] }[run.ch];
  g.addColorStop(0, stops[0]); g.addColorStop(0.35, stops[1]); g.addColorStop(1, stops[2]);
  return { ...run, fill: g };
}
export function drawPool(ctx, p, t, low, ice = 0) { // ice 0..1: a crust keeps the surface still
  const { x, y, w, ch, c } = p, top = y + 7;
  ctx.save(); basinPath(ctx, p.bx ?? x, y, p.bw ?? w); ctx.clip(); if (p.bx !== undefined) { ctx.beginPath(); ctx.rect(x, y - 8, w, 48); ctx.clip(); }
  const amp = (ch === 'L' ? 1.6 : ch === 'W' ? 2.2 : 0.9) * (1 - ice), len = ch === 'W' ? 0.16 : 0.1, sp = ch === 'L' ? 1.6 : ch === 'W' ? 3.4 : 0.9;
  const surf = (px, o = 0) => top + Math.sin(px * len + t * sp + o) * amp + Math.sin(px * len * 0.53 - t * sp * 0.7 + o) * amp * 0.6;
  const line = (o, dy) => { ctx.beginPath(); for (let q = 0; q <= w; q += 6) ctx.lineTo(x + q, surf(x + q, o) + dy); };
  line(0, 0); ctx.lineTo(x + w, y + 30); ctx.lineTo(x, y + 30); ctx.closePath(); ctx.fillStyle = p.fill; ctx.fill();
  if (ch === 'L') { // drifting dark crust plates over a white-hot edge
    ctx.fillStyle = 'rgba(110,22,6,.62)';
    for (let i = 0; i < p.n * 2; i++) {
      const px = x + ((i * 17 + hash(i, c, 1) * 12 + t * 5) % (w + 20)) - 10, py = top + 8 + hash(i, c, 2) * 10, q = 4 + hash(i, c, 3) * 5;
      ctx.beginPath(); ctx.moveTo(px - q, py); ctx.lineTo(px - q * 0.3, py - 2.6); ctx.lineTo(px + q, py - 1); ctx.lineTo(px + q * 0.5, py + 2.8); ctx.lineTo(px - q * 0.6, py + 2.4); ctx.fill();
    }
    line(0, 0.8); ctx.strokeStyle = '#fff6c4'; ctx.lineWidth = 2.6; ctx.stroke();
  } else if (ch === 'W') { // stacked wave lines and glints
    ctx.strokeStyle = 'rgba(214,246,255,.6)'; ctx.lineWidth = 1.6;
    line(1.7, 7); ctx.stroke(); ctx.strokeStyle = 'rgba(190,232,255,.34)'; line(3.6, 13); ctx.stroke();
    line(0, 0.8); ctx.strokeStyle = '#f3fdff'; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    for (let i = 0; i < p.n; i++) { const a = Math.sin(t * 2.2 + i * 2.3); if (a > 0) ctx.fillRect(x + 6 + i * 32 + hash(i, c, 4) * 16, top + 5 + hash(i, c, 5) * 9, 9 * a, 1.6); }
  } else { // thick slime: ringed bubbles
    for (let i = 0; i < p.n * 3; i++) {
      const ph = (t * (0.22 + hash(i, c, 6) * 0.25) + hash(i, c, 7)) % 1, px = x + 6 + hash(i, c, 8) * (w - 12), q = (2 + hash(i, c, 9) * 3.4) * (0.5 + ph * 0.6), py = y + 28 - ph * 20;
      ctx.beginPath(); ctx.arc(px, py, q, 0, TAU); ctx.fillStyle = 'rgba(28,58,8,.55)'; ctx.fill(); ctx.strokeStyle = 'rgba(238,255,150,.8)'; ctx.lineWidth = 1.2; ctx.stroke();
    }
    line(0, 0.8); ctx.strokeStyle = '#f4ffb0'; ctx.lineWidth = 2.6; ctx.stroke();
  }
  ctx.restore();
  // above the surface
  if (ice > 0.4) { /* nothing gets through the crust */ } else if (ch === 'L') {
    for (let i = 0; i < p.n * (low ? 1 : 2); i++) { // flame wisps
      const px = x + 9 + i * (low ? 32 : 16) + hash(i, c, 10) * 5, k = 0.5 + 0.5 * Math.sin(t * 5 + i * 2.1), h = 6 + k * 8, sw = Math.sin(t * 4 + i) * 2.5;
      ctx.fillStyle = 'rgba(255,150,40,.85)'; ctx.beginPath(); ctx.moveTo(px - 4.5, top + 1); ctx.quadraticCurveTo(px - 3, top - h * 0.5, px + sw, top - h); ctx.quadraticCurveTo(px + 4, top - h * 0.4, px + 4.5, top + 1); ctx.fill();
      ctx.fillStyle = 'rgba(255,240,160,.9)'; ctx.beginPath(); ctx.moveTo(px - 2, top + 1); ctx.quadraticCurveTo(px - 1, top - h * 0.3, px + sw * 0.5, top - h * 0.55); ctx.quadraticCurveTo(px + 2, top - h * 0.2, px + 2, top + 1); ctx.fill();
    }
    glow(ctx, x + w / 2, top + 2, w * 0.55 + 26, '#ff7a24', 0.3 + 0.05 * Math.sin(t * 3 + c));
  } else if (ch === 'G') {
    for (let i = 0; i < p.n; i++) { // domes that swell and pop
      const ph = (t * 0.45 + hash(i, c, 11)) % 1, px = x + 10 + i * 32 + hash(i, c, 12) * 12, q = ph < 0.85 ? 1.5 + ph * 5.5 : 0;
      if (q) { ctx.fillStyle = '#a5dc3c'; ctx.beginPath(); ctx.arc(px, top + 1, q, Math.PI, 0); ctx.fill(); ctx.strokeStyle = '#f4ffb0'; ctx.lineWidth = 1.2; ctx.stroke(); }
      else { ctx.strokeStyle = '#e9ff9a'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(px, top - 1, 5 + (ph - 0.85) * 34, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); }
    }
  }
  // emblem: who is this dangerous to, readable without colour
  const mx = x + w / 2, my = y + 20;
  if (ch === 'G') { // warning triangle
    ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(mx, my - 11); ctx.lineTo(mx + 11, my + 8); ctx.lineTo(mx - 11, my + 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe14a'; ctx.beginPath(); ctx.moveTo(mx, my - 7.5); ctx.lineTo(mx + 8, my + 6); ctx.lineTo(mx - 8, my + 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = INK; ctx.fillRect(mx - 1.2, my - 3, 2.4, 5); ctx.fillRect(mx - 1.2, my + 3, 2.4, 2);
  } else {
    ctx.fillStyle = 'rgba(20,10,20,.5)'; ctx.beginPath(); ctx.arc(mx, my, 8.5, 0, TAU); ctx.fill();
    ctx.fillStyle = ch === 'L' ? '#ffe9a0' : '#e4f8ff'; (ch === 'L' ? flamePath : dropPath)(ctx, mx, my, 5.6); ctx.fill();
  }
}

// ---------- signs ----------
export function plaque(ctx, sp, ci, x, y, r = 8) { // channel badge
  sp.draw(ctx, `plq${ci.key}${r}`, x - r - 1, y - r - 1, r * 2 + 2, r * 2 + 2, (c) => {
    c.fillStyle = INK; c.beginPath(); c.arc(r + 1, r + 1, r, 0, TAU); c.fill();
    c.strokeStyle = ci.color; c.lineWidth = 1.4; c.stroke(); c.fillStyle = ci.color; symbol(c, ci.sym, r + 1, r + 1, r * 0.58);
  });
}
export function whoIcon(ctx, sp, who, x, y, r) {
  sp.draw(ctx, `who${who}${r}`, x - r * 1.5, y - r * 1.5, r * 3, r * 3, (c) => {
    (who === 'fire' ? flamePath : dropPath)(c, r * 1.5, r * 1.5, r); c.lineWidth = 3; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke();
    c.fillStyle = who === 'fire' ? FIRE : WATER; c.fill();
    (who === 'fire' ? flamePath : dropPath)(c, r * 1.5, r * 1.75, r * 0.5); c.fillStyle = who === 'fire' ? '#ffe08a' : '#d6f3ff'; c.fill();
  });
}

// ---------- entities ----------
export function drawButton(ctx, sp, d, ci, press, t, symPlate) {
  const x = d.px + 16, y = d.py + T, h = 10 - press * 7;
  if (press > 0.3) glow(ctx, x, y - 4, 30, ci.color, press * 0.55);
  ctx.fillStyle = press > 0.5 ? lighten(ci.color, 0.35) : ci.color; rr(ctx, x - 11, y - 3 - h, 22, h + 2, 5); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.55)'; rr(ctx, x - 8, y - 2 - h, 16, 2.2, 1); ctx.fill();
  sp.draw(ctx, 'btnbase', x - 16, y - 5, 32, 6, (c) => { c.fillStyle = INK; rr(c, 0, 0, 32, 6, 2.5); c.fill(); c.fillStyle = '#8a90a0'; rr(c, 1.5, 1, 29, 2.2, 1); c.fill(); });
  if (symPlate) symPlate(ctx, sp, d.sym, x, y + 16); else plaque(ctx, sp, ci, x, y + 16, 8);
  if (d.who) whoIcon(ctx, sp, d.who, x, y - 25 + Math.sin(t * 2.6) * 1.5, 7);
}
export function drawLever(ctx, sp, d, ci, k) {
  const x = d.px + 16, y = d.py + T, a = (k - 0.5) * 1.5, ex = x + Math.sin(a) * 25, ey = y - 5 - Math.cos(a) * 25;
  if (k > 0.5) glow(ctx, ex, ey, 26, ci.color, (k - 0.5) * 1.3);
  ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x, y - 5); ctx.lineTo(ex, ey); ctx.stroke();
  ctx.strokeStyle = '#d6dbe4'; ctx.lineWidth = 3.6; ctx.stroke();
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(ex, ey, 7.5, 0, TAU); ctx.fill(); ctx.fillStyle = ci.color; ctx.beginPath(); ctx.arc(ex, ey, 5.8, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(ex - 1.8, ey - 2, 1.8, 0, TAU); ctx.fill();
  sp.draw(ctx, 'levbase', x - 15, y - 11, 30, 12, (c) => { c.fillStyle = INK; c.beginPath(); c.moveTo(0, 12); c.quadraticCurveTo(3, 0, 15, 0); c.quadraticCurveTo(27, 0, 30, 12); c.fill(); c.fillStyle = '#7d8595'; c.beginPath(); c.moveTo(3, 11); c.quadraticCurveTo(6, 2, 15, 2); c.quadraticCurveTo(24, 2, 27, 11); c.fill(); });
  plaque(ctx, sp, ci, x, y + 16, 8);
}
export function drawPlatform(ctx, sp, k, d, x, y, ci, on) {
  const w = d.pw, h = d.ph, thin = Math.min(w, h) < 10, art = (lit) => (c) => {
    const col = lit ? lighten(ci.color, 0.25) : ci.color;
    c.translate(1, 1); c.fillStyle = INK; rr(c, 0, 0, w, h, 5); c.fill();
    const g = h > w ? c.createLinearGradient(0, 0, w, 0) : c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#8b93a5'); g.addColorStop(0.5, '#5e6678'); g.addColorStop(1, '#3d4352'); c.fillStyle = g; rr(c, 1.5, 1.5, w - 3, h - 3, 4); c.fill();
    c.strokeStyle = col; c.lineWidth = lit ? 3 : 2.2; rr(c, 2.4, 2.4, w - 4.8, h - 4.8, 3.5); c.stroke();
    if (h <= w) { c.fillStyle = col; rr(c, 1.5, 1, w - 3, 3.6, 1.8); c.fill(); }
    const long = Math.max(w, h), n = Math.max(1, Math.round(long / 62), long >= ci.syms.length * 20 ? ci.syms.length : 0); // room for every key it needs
    const r = clamp(Math.min(Math.min(w, h) * 0.3, long / n / 3.4), 3.2, 8);
    for (let i = 0; i < n && !thin && ci.syms.length; i++) {
      const m = ((i + 0.5) * long) / n, cx = h > w ? w / 2 : m, cy = h > w ? m : h / 2 + (h <= 20 ? 1 : 0);
      c.fillStyle = INK; c.beginPath(); c.arc(cx, cy, r * 1.55, 0, TAU); c.fill(); c.fillStyle = ci.colors[i % ci.syms.length]; symbol(c, ci.syms[i % ci.syms.length], cx, cy, r); // each symbol keeps its own channel colour
    }
    c.fillStyle = 'rgba(255,255,255,.5)'; if (Math.min(w, h) >= 14) for (const [a, b] of [[6, 6], [w - 6, 6], [6, h - 6], [w - 6, h - 6]]) { c.beginPath(); c.arc(a, b, 1.3, 0, TAU); c.fill(); }
  };
  sp.draw(ctx, `pl${k}${on ? 1 : 0}`, x - 1, y - 1, w + 2, h + 2, art(on));
  if (thin && ci.syms.length) plaque(ctx, sp, ci, x + w / 2, y + h / 2, 7); // too thin to hold its symbols
}
export function bakeTrack(c, d, ci) { // faint rail showing where a mover travels
  if (!d.dx && !d.dy) return;
  const x = d.px + d.pw / 2, y = d.py + d.ph / 2, x2 = x + (d.dx || 0) * T, y2 = y + (d.dy || 0) * T;
  c.save(); c.lineCap = 'round'; c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 6; c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.stroke();
  c.globalAlpha = 0.6; c.strokeStyle = ci.color; c.lineWidth = 2; c.setLineDash([2, 8]); c.stroke();
  c.setLineDash([]); c.fillStyle = ci.color; for (const [a, b] of [[x, y], [x2, y2]]) { c.beginPath(); c.arc(a, b, 3.6, 0, TAU); c.fill(); }
  c.restore();
}
export function drawBox(ctx, sp, x, y) {
  sp.draw(ctx, 'box', x - 1, y - 1, 32, 32, (c) => {
    c.translate(1, 1); c.fillStyle = '#3b2413'; rr(c, 0, 0, 30, 30, 3); c.fill(); c.fillStyle = '#c08a4c'; c.fillRect(2, 2, 26, 26);
    c.strokeStyle = '#8f5f2e'; c.lineWidth = 1.2; for (const q of [9, 15, 21]) { c.beginPath(); c.moveTo(q, 3); c.lineTo(q, 27); c.stroke(); }
    c.strokeStyle = '#6e4420'; c.lineWidth = 6.5; c.beginPath(); c.moveTo(5, 25); c.lineTo(25, 5); c.stroke(); c.strokeStyle = '#dba968'; c.lineWidth = 4.2; c.stroke();
    c.strokeStyle = '#e2b273'; c.lineWidth = 4; c.strokeRect(3.5, 3.5, 23, 23); c.strokeStyle = '#6e4420'; c.lineWidth = 1; c.strokeRect(5.8, 5.8, 18.4, 18.4);
    c.fillStyle = '#4c515e'; for (const [a, b] of [[1, 1], [23, 1], [1, 23], [23, 23]]) { rr(c, a, b, 6, 6, 1.5); c.fill(); }
    c.fillStyle = '#d9dee8'; for (const [a, b] of [[4, 4], [26, 4], [4, 26], [26, 26]]) { c.beginPath(); c.arc(a, b, 1.1, 0, TAU); c.fill(); }
  });
}
export function drawFan(ctx, sp, d, ci, on, spin, t, low) {
  const { px, py, pw, ph } = d, by = py + ph;
  if (on > 0.02) {
    ctx.globalAlpha = 0.11 * on; ctx.fillStyle = '#bfeeff'; ctx.beginPath(); ctx.moveTo(px + 5, by - 8); ctx.lineTo(px + 1, py); ctx.lineTo(px + pw - 1, py); ctx.lineTo(px + pw - 5, by - 8); ctx.fill();
    ctx.strokeStyle = '#eafaff'; ctx.lineCap = 'round'; ctx.lineWidth = 2.6;
    const n = Math.round((pw / T) * (low ? 3 : 6));
    for (let i = 0; i < n; i++) {
      const ph2 = (t * (0.55 + hash(i, d.x, 1) * 0.35) + hash(i, d.y, 2)) % 1, x = px + 5 + ((i + 0.5) / n) * (pw - 10), y = by - 14 - ph2 * (ph - 20), l = 18 + hash(i, 3, 3) * 20, sw = Math.sin(t * 3 + i * 1.7) * 3;
      ctx.globalAlpha = on * 0.85 * Math.sin(ph2 * Math.PI); ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + sw, y - l / 2, x, Math.max(py, y - l)); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  for (let q = 0; q < pw; q += T) { // blades seen edge-on
    const cx = px + q + 16; for (let i = 0; i < 3; i++) { const a = spin + (i * TAU) / 3, l = Math.cos(a) * 12; ctx.fillStyle = Math.sin(a) > 0 ? '#e9eef5' : '#98a2b3'; ctx.beginPath(); ctx.ellipse(cx + l / 2, by - 10, Math.abs(l) / 2 + 1, 2.4, 0, 0, TAU); ctx.fill(); }
  }
  sp.draw(ctx, `fan${pw}${ci ? ci.key : ''}`, px, by - 14, pw, 14, (c) => {
    c.fillStyle = INK; rr(c, 0, 6, pw, 8, 2.5); c.fill(); c.fillStyle = '#6f7a8e'; rr(c, 1.5, 7, pw - 3, 5, 2); c.fill(); c.fillStyle = ci ? ci.color : '#dfe8f2'; c.fillRect(3, 7.4, pw - 6, 1.8);
    c.fillStyle = INK; c.fillRect(0, 0, 4, 9); c.fillRect(pw - 4, 0, 4, 9);
  });
}
export function drawPortal(ctx, x, y, col, t, low) { // x,y = centre of a 1x2 tile gate
  glow(ctx, x, y, 58, col, 0.5 + 0.08 * Math.sin(t * 3));
  ctx.save(); ctx.translate(x, y); ctx.scale(0.5, 1);
  ctx.fillStyle = darken(col, 0.62); ctx.beginPath(); ctx.arc(0, 0, 30, 0, TAU); ctx.fill(); ctx.lineCap = 'round';
  for (let i = 0; i < (low ? 3 : 5); i++) {
    const a = t * (2.4 + i * 0.3) + i * 1.3, r = 26 - i * 5; ctx.strokeStyle = i % 2 ? '#ffffff' : col; ctx.globalAlpha = 0.85 - i * 0.1; ctx.lineWidth = 3.4 - i * 0.35;
    ctx.beginPath(); ctx.arc(0, 0, r, a, a + 2.1); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, r, a + Math.PI, a + Math.PI + 1.6); ctx.stroke();
  }
  ctx.globalAlpha = 1; ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(0, 0, 31, 0, TAU); ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.stroke();
  ctx.restore();
}
export function drawPortalBadge(ctx, sp, x, y, col, name) { // pairs share a letter; channels use symbols
  sp.draw(ctx, `prt${name}${col}`, x - 10, y - 43, 20, 20, (c) => {
    c.fillStyle = INK; rr(c, 0.5, 0.5, 19, 19, 6); c.fill(); c.fillStyle = col; rr(c, 2, 2, 16, 16, 4.5); c.fill();
    c.fillStyle = INK; c.font = '900 13px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(name, 10, 10.8);
  });
}
const ANG = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 };
export function drawLaser(ctx, sp, d, ci, on) {
  const x = d.px + 16, y = d.py + 16;
  ctx.save(); ctx.translate(x, y); ctx.rotate(ANG[d.dir] || 0);
  sp.draw(ctx, 'laser', -15, -12, 32, 24, (c) => { c.fillStyle = INK; rr(c, 0, 0, 24, 24, 5); c.fill(); c.fillStyle = '#7e889c'; rr(c, 2, 2, 20, 20, 4); c.fill(); c.fillStyle = '#aab4c6'; c.fillRect(4, 3.5, 16, 3); c.fillStyle = INK; c.beginPath(); c.moveTo(22, 5); c.lineTo(32, 8); c.lineTo(32, 16); c.lineTo(22, 19); c.fill(); });
  ctx.fillStyle = on ? '#fff3b0' : '#5a5340'; ctx.fillRect(13, -2.6, 4, 5.2); ctx.restore();
  if (on) glow(ctx, x, y, 24, '#ffe27a', 0.6);
  if (ci) plaque(ctx, sp, ci, x - 3 * Math.cos(ANG[d.dir]), y - 3 * Math.sin(ANG[d.dir]), 7);
  else { ctx.fillStyle = on ? '#ffe27a' : '#6b6450'; ctx.beginPath(); ctx.arc(x - 3 * Math.cos(ANG[d.dir]), y - 3 * Math.sin(ANG[d.dir]), 4.5, 0, TAU); ctx.fill(); }
}
export function drawMirror(ctx, sp, d, ci, ang) {
  const x = d.px + 16, y = d.py + 16;
  ctx.fillStyle = 'rgba(16,14,24,.55)'; ctx.beginPath(); ctx.arc(x, y, 15, 0, TAU); ctx.fill(); ctx.strokeStyle = ci ? ci.color : '#aeb8c9'; ctx.lineWidth = 2; ctx.stroke();
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  sp.draw(ctx, 'mirror', -18, -5, 36, 10, (c) => { c.fillStyle = INK; rr(c, 0, 0, 36, 10, 4); c.fill(); const g = c.createLinearGradient(0, 0, 36, 0); g.addColorStop(0, '#a8d8ee'); g.addColorStop(0.45, '#ffffff'); g.addColorStop(1, '#8fb9d6'); c.fillStyle = g; rr(c, 2, 2, 32, 6, 2.5); c.fill(); });
  ctx.restore();
  if (ci) plaque(ctx, sp, ci, x + 13, y + 13, 6);
}
export function drawReceiver(ctx, sp, d, ci, k, t) {
  const x = d.px + 16, y = d.py + 16;
  if (k > 0.02) glow(ctx, x, y, 40 + Math.sin(t * 6) * 3, ci.color, k * 0.85);
  sp.draw(ctx, 'recv', x - 16, y - 16, 32, 32, (c) => { c.fillStyle = INK; starPath(c, 16, 16, 16, 8, 0.82); c.fill(); c.fillStyle = '#8791a5'; starPath(c, 16, 16, 13.6, 8, 0.82); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(16, 16, 9.5, 0, TAU); c.fill(); });
  ctx.fillStyle = k > 0.5 ? lighten(ci.color, 0.45) : darken(ci.color, 0.35); symbol(ctx, ci.sym, x, y, 6.4);
}
export function drawBeam(ctx, pts, t, low) {
  if (!pts || pts.length < 4) return;
  const path = () => { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); };
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; path();
  if (!low) { ctx.strokeStyle = 'rgba(255,205,80,.13)'; ctx.lineWidth = 19; ctx.stroke(); }
  ctx.strokeStyle = 'rgba(255,215,95,.32)'; ctx.lineWidth = 9 + Math.sin(t * 9); ctx.stroke();
  ctx.strokeStyle = '#ffe99a'; ctx.lineWidth = 3.8; ctx.stroke();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.setLineDash([3, 26]); ctx.lineDashOffset = -t * 90; ctx.lineWidth = 5; ctx.stroke(); ctx.setLineDash([]); ctx.restore();
  for (let i = 2; i < pts.length; i += 2) glow(ctx, pts[i], pts[i + 1], 20 + Math.sin(t * 11 + i) * 2, '#ffe27a', 0.8);
}
export function drawSpring(ctx, sp, d, st) {
  const x = d.px + 16, y = d.py + T, h = st < 26 ? 11 + 17 * Math.exp(-st * 0.16) * Math.cos(st * 0.62) : 11;
  ctx.strokeStyle = INK; ctx.lineWidth = 4.6; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(x - 8, y - 3); for (let i = 1; i <= 4; i++) ctx.lineTo(x + (i & 1 ? 8 : -8), y - 3 - (h * i) / 4); ctx.stroke();
  ctx.strokeStyle = '#dfe5ee'; ctx.lineWidth = 2.4; ctx.stroke();
  sp.draw(ctx, 'sprpad', x - 15, y - 9 - h, 30, 8, (c) => { c.fillStyle = INK; rr(c, 0, 0, 30, 8, 3.5); c.fill(); c.fillStyle = '#ff8fb8'; rr(c, 1.5, 1.2, 27, 5, 2.5); c.fill(); c.fillStyle = '#ffe0ec'; rr(c, 4, 1.8, 22, 1.6, 0.8); c.fill(); });
  sp.draw(ctx, 'sprbase', x - 14, y - 4, 28, 5, (c) => { c.fillStyle = INK; rr(c, 0, 0, 28, 5, 2); c.fill(); c.fillStyle = '#7d8595'; c.fillRect(2, 1, 24, 1.8); });
}
export function drawCrumble(ctx, sp, d, e, th, x, y, t) {
  const w = d.pw;
  if (e.s === 2) { // ghost outline so players know it returns
    ctx.globalAlpha = 0.35; ctx.strokeStyle = th.cap; ctx.lineWidth = 1.6; ctx.setLineDash([5, 5]); rr(ctx, d.px + 1.5, d.py + 1.5, w - 3, 13, 4); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; return;
  }
  const sx = e.s === 1 ? Math.sin(t * 74) * 1.8 : 0, sy = e.s === 1 ? Math.cos(t * 91) * 1.1 : 0;
  sp.draw(ctx, `crm${w}`, x + sx - 1, y + sy - 1, w + 2, 18, (c) => {
    c.translate(1, 1); const n = Math.max(2, Math.round(w / 20)), q = w / n;
    for (let i = 0; i < n; i++) { const h = 11 + hash(i, w, 5) * 5; c.fillStyle = INK; rr(c, i * q, 0, q, h, 3); c.fill(); c.fillStyle = mix(th.stone, '#d8a06a', 0.4); rr(c, i * q + 1.2, 1.2, q - 2.4, h - 2.4, 2.4); c.fill(); c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(i * q + 2, h - 5, q - 4, 2.4); }
    c.fillStyle = th.cap; for (let i = 0; i < n; i++) c.fillRect(i * q + 2.5, 1, q - 5, 2.6);
    c.strokeStyle = 'rgba(30,18,10,.8)'; c.lineWidth = 1.3; for (let i = 0; i < n; i++) { const m = i * q + q * 0.5; c.beginPath(); c.moveTo(m, 2); c.lineTo(m + 3, 6); c.lineTo(m - 1, 9); c.stroke(); }
  });
}
export function drawBelt(ctx, r, t) {
  const dir = r.ch === '>' ? 1 : -1, off = (((t * 46 * dir) % 16) + 16) % 16;
  ctx.save(); ctx.beginPath(); ctx.rect(r.x + 5, r.y, r.w - 10, 20); ctx.clip(); ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 3.4; ctx.lineJoin = 'miter'; ctx.beginPath();
  for (let q = -16; q < r.w + 16; q += 16) { const x = r.x + q + off; ctx.moveTo(x - 3 * dir, r.y + 4.5); ctx.lineTo(x + 3 * dir, r.y + 10); ctx.lineTo(x - 3 * dir, r.y + 15.5); }
  ctx.stroke(); ctx.restore();
}
export function drawIce(ctx, r, t) {
  const k = (t * 0.33 + r.c * 0.13) % 1.6; if (k > 1) return;
  const x = r.x + k * (r.w + 60) - 30; ctx.save(); ctx.beginPath(); ctx.rect(r.x + 1, r.y, r.w - 2, 30); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,.5)';
  ctx.beginPath(); ctx.moveTo(x, r.y); ctx.lineTo(x + 14, r.y); ctx.lineTo(x - 6, r.y + 32); ctx.lineTo(x - 20, r.y + 32); ctx.fill(); ctx.restore();
}
export function drawGem(ctx, sp, g, k, t) {
  const y = g.y + Math.sin(t * 2.4 + k * 1.3) * 2.6, col = g.kind === 'r' ? '#ff5a3c' : g.kind === 'b' ? '#3d9dff' : '#f1f4ff';
  glow(ctx, g.x, y, 25, col, 0.42 + 0.1 * Math.sin(t * 3 + k));
  sp.draw(ctx, 'gem' + g.kind, g.x - 14, y - 15, 28, 30, (c) => {
    const shape = (r) => { if (g.kind === 'r') flamePath(c, 14, 15.5, r); else if (g.kind === 'b') dropPath(c, 14, 15.5, r); else { c.beginPath(); c.moveTo(14 - r, 15 - r * 0.25); c.lineTo(14 - r * 0.5, 15 - r * 0.85); c.lineTo(14 + r * 0.5, 15 - r * 0.85); c.lineTo(14 + r, 15 - r * 0.25); c.lineTo(14, 15 + r); c.closePath(); } };
    shape(11.4); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 4; c.stroke(); c.fillStyle = col; c.fill();
    c.save(); c.clip(); c.fillStyle = g.kind === 'd' ? 'rgba(120,140,190,.55)' : 'rgba(30,0,40,.26)'; c.beginPath(); c.moveTo(14, 0); c.lineTo(30, 0); c.lineTo(30, 30); c.lineTo(14, 30); c.lineTo(18, 15); c.fill();
    c.fillStyle = 'rgba(255,255,255,.38)'; c.beginPath(); c.moveTo(2, 12); c.lineTo(14, 3); c.lineTo(12, 15); c.lineTo(5, 21); c.fill(); c.restore();
    c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.2; shape(9.6); c.stroke();
  });
  const s = Math.sin(t * 1.7 + k * 2.1); if (s > 0.72) { ctx.fillStyle = '#fff'; starPath(ctx, g.x + 5, y - 6, (s - 0.72) * 22, 4, 0.22); ctx.fill(); }
}
export function drawHeart(ctx, d, t, near0, near1) {
  const x = d.px + 16, y = d.py + 16, R = 1.6 * T, beat = 1 + 0.09 * Math.max(0, Math.sin(t * 5)) + 0.04 * Math.sin(t * 10);
  ctx.lineWidth = 2.4; ctx.setLineDash([5, 7]); ctx.lineDashOffset = -t * 9; // left half = fire is close, right half = water is close
  ctx.globalAlpha = near0 ? 1 : 0.4; ctx.strokeStyle = FIRE; ctx.beginPath(); ctx.arc(x, y, R, Math.PI / 2, Math.PI * 1.5); ctx.stroke();
  ctx.globalAlpha = near1 ? 1 : 0.4; ctx.strokeStyle = WATER; ctx.beginPath(); ctx.arc(x, y, R, -Math.PI / 2, Math.PI / 2); ctx.stroke();
  ctx.setLineDash([]); ctx.globalAlpha = 1; glow(ctx, x, y, 42, '#ff7fb6', 0.55);
  const r = 12.5 * beat; heartPath(ctx, x, y, r); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.save(); ctx.clip(); ctx.fillStyle = '#ff6a4a'; ctx.fillRect(x - 24, y - 20, 24, 40); ctx.fillStyle = '#48aaff'; ctx.fillRect(x, y - 20, 24, 40);
  ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(x - r * 0.6, y - r * 0.4, 3.6, 2.4, -0.7, 0, TAU); ctx.fill(); ctx.restore();
}
export function bakeDoorFrame(c, d, i, th) {
  const { x, y, w, h } = d, col = i ? WATER : FIRE, cx = x + w / 2;
  c.save(); c.fillStyle = darken(th.stoneLo, 0.45); c.beginPath(); c.moveTo(x - 10, y + h); c.lineTo(x - 10, y + 12); c.arc(cx, y + 12, w / 2 + 10, Math.PI, 0); c.lineTo(x + w + 10, y + h); c.fill();
  c.fillStyle = mix(th.stone, col, 0.14); c.beginPath(); c.moveTo(x - 7, y + h); c.lineTo(x - 7, y + 12); c.arc(cx, y + 12, w / 2 + 7, Math.PI, 0); c.lineTo(x + w + 7, y + h); c.fill();
  c.strokeStyle = rgba(th.stoneLo, 0.8); c.lineWidth = 1.5; for (let k = 1; k < 7; k++) { const a = Math.PI + (k * Math.PI) / 7; c.beginPath(); c.moveTo(cx + Math.cos(a) * (w / 2), y + 12 + Math.sin(a) * (w / 2)); c.lineTo(cx + Math.cos(a) * (w / 2 + 7), y + 12 + Math.sin(a) * (w / 2 + 7)); c.stroke(); }
  for (const yy of [28, 46]) { c.beginPath(); c.moveTo(x - 7, y + yy); c.lineTo(x, y + yy); c.moveTo(x + w, y + yy); c.lineTo(x + w + 7, y + yy); c.stroke(); }
  c.restore();
}
function doorHole(c, x, y, w, h) { c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + 12); c.arc(x + w / 2, y + 12, w / 2, Math.PI, 0); c.lineTo(x + w, y + h); c.closePath(); }
export function drawDoor(ctx, sp, d, i, open, t) {
  const { x, y, w, h } = d, cx = x + w / 2, col = i ? WATER : FIRE, k = open * open * (3 - 2 * open), top = 12 - w / 2;
  ctx.save(); doorHole(ctx, x, y, w, h); ctx.clip();
  ctx.fillStyle = '#0c0812'; ctx.fillRect(x, y + top, w, h - top); if (k > 0) glow(ctx, cx, y + h * 0.6, 62, i ? '#a8e2ff' : '#ffd08a', k);
  sp.draw(ctx, 'door' + i, x, y + top - k * (h - top - 8), w, h - top, (c) => {
    const H = h - top, g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, darken(col, 0.45)); g.addColorStop(0.5, darken(col, 0.2)); g.addColorStop(1, darken(col, 0.55)); c.fillStyle = g; c.fillRect(0, 0, w, H);
    c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 2; for (const q of [w * 0.25, w * 0.5, w * 0.75]) { c.beginPath(); c.moveTo(q, 0); c.lineTo(q, H); c.stroke(); }
    c.fillStyle = '#d9b25c'; c.fillRect(0, H - 14, w, 4); c.fillRect(0, 20, w, 3);
    c.fillStyle = INK; c.beginPath(); c.arc(w / 2, H * 0.55, 15, 0, TAU); c.fill(); c.strokeStyle = '#d9b25c'; c.lineWidth = 2; c.stroke();
    (i ? dropPath : flamePath)(c, w / 2, H * 0.55, 9.5); c.fillStyle = lighten(col, 0.25); c.fill();
  });
  ctx.restore();
  glow(ctx, cx, y + 26, 46, col, 0.2 + 0.06 * Math.sin(t * 2 + i) + k * 0.4);
}
export function drawLampLight(ctx, l, th, t) { // animated part of a wall lamp
  const f = 0.8 + 0.12 * Math.sin(t * 7 + l.k * 40) + 0.08 * Math.sin(t * 12.7 + l.k * 90), calm = th.lamp === 'torch' ? f : 0.8 + 0.12 * Math.sin(t * 1.6 + l.k * 30);
  if (th.lamp === 'torch') {
    const sw = Math.sin(t * 5 + l.k * 20) * 2.4, h = 19 * f;
    for (const [q, c] of [[1, '#d9691e'], [0.66, '#ffb347'], [0.34, '#fff0b8']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(l.x - 6 * q, l.y - 6); ctx.quadraticCurveTo(l.x - 7 * q, l.y - 6 - h * q * 0.5, l.x + sw * q, l.y - 6 - h * q); ctx.quadraticCurveTo(l.x + 7 * q, l.y - 6 - h * q * 0.45, l.x + 6 * q, l.y - 6); ctx.fill(); }
  }
  glow(ctx, l.x, l.y - (th.lamp === 'torch' ? 12 : 0), 62, th.lampColor, (th.lamp === 'torch' ? 0.42 : 0.26) * calm);
}
export function drawBubble(ctx, sp, x, y, emoji, age) { // emote
  const k = age < 0.18 ? age / 0.18 : age > 2.25 ? Math.max(0, (2.5 - age) / 0.25) : 1, s = k * (age < 0.3 ? 1 + 0.18 * Math.sin((age / 0.3) * Math.PI) : 1);
  if (s <= 0) return;
  ctx.save(); ctx.translate(x, y + Math.sin(age * 4) * 1.6); ctx.scale(s, s);
  sp.draw(ctx, 'emo' + emoji, -26, -52, 52, 54, (c) => {
    c.beginPath(); c.arc(26, 23, 20.5, 0, TAU); c.moveTo(18, 40); c.lineTo(26, 52); c.lineTo(34, 40); c.closePath(); c.strokeStyle = INK; c.lineWidth = 4; c.lineJoin = 'round'; c.stroke(); c.fillStyle = '#fffaf2'; c.fill();
    c.font = '25px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = INK; c.fillText(emoji, 26, 24.5, 36);
  });
  ctx.restore();
}
export function drawYou(ctx, sp, x, y, i, a, t) {
  ctx.globalAlpha = a; const col = i ? WATER : FIRE;
  sp.draw(ctx, 'you' + i, x - 24, y - 34 + Math.sin(t * 6) * 3, 48, 34, (c) => {
    c.fillStyle = INK; rr(c, 4, 1, 40, 19, 7); c.fill(); c.beginPath(); c.moveTo(14, 19); c.lineTo(34, 19); c.lineTo(24, 32); c.fill();
    c.fillStyle = col; rr(c, 6, 3, 36, 15, 5.5); c.fill(); c.beginPath(); c.moveTo(18, 18); c.lineTo(30, 18); c.lineTo(24, 27); c.fill();
    c.fillStyle = '#fff'; c.font = '800 11.5px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('YOU', 24, 11.2);
  });
  ctx.globalAlpha = 1;
}
