// Chapter 2 pieces. Same rules as entities.js: plain numbers in, nothing in the sim state is touched.
import { TILE as T, WORLD_W as W } from '../const.js';
import { TAU, clamp, hash, lighten, darken, rgba, rr, flamePath, dropPath, heartPath, starPath, symbol, glow } from './util.js';
import { FIRE, WATER, plaque, whoIcon } from './entities.js';
import { basinPath } from './bake.js';

const INK = '#1b1720';
const line = (c, pts) => { c.beginPath(); for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); };
const inked = (c, col, w, pts) => { c.lineCap = 'round'; c.lineJoin = 'round'; line(c, pts); c.strokeStyle = INK; c.lineWidth = w + 3; c.stroke(); c.strokeStyle = col; c.lineWidth = w; c.stroke(); };

// ---------- wall symbols (signs, code plates) ----------
export const SIGN_COLORS = { sun: '#ffd02e', moon: '#b9a6ff', star: '#ffffff', leaf: '#86e25a', wave: '#46d4f0', flame: '#ff7a35', heart: '#ff74ae', key: '#e2ab4c', eye: '#5ff0bd', question: '#cdd3e2' };
export function wallSymbol(c, name, x, y, r) { // filled with its own colour, readable by shape alone
  const col = SIGN_COLORS[name] || SIGN_COLORS.question;
  c.save(); c.translate(x, y); c.fillStyle = c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = r * 0.26;
  switch (name) {
    case 'sun': c.beginPath(); c.arc(0, 0, r * 0.48, 0, TAU); c.fill(); c.lineWidth = r * 0.2; c.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8; c.moveTo(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.stroke(); break;
    case 'moon': c.beginPath(); c.arc(0, 0, r * 0.95, 0.75, TAU - 0.75); c.arc(r * 0.46, 0, r * 0.7, TAU - 1.18, 1.18, true); c.closePath(); c.fill(); break;
    case 'star': starPath(c, 0, r * 0.06, r * 1.05); c.fill(); break;
    case 'leaf':
      c.rotate(0.65); c.beginPath(); c.moveTo(0, -r); c.bezierCurveTo(r * 0.95, -r * 0.5, r * 0.75, r * 0.5, 0, r * 0.7); c.bezierCurveTo(-r * 0.75, r * 0.5, -r * 0.95, -r * 0.5, 0, -r); c.fill();
      c.lineWidth = r * 0.17; line(c, [0, r * 0.6, 0, r * 1.05]); c.stroke(); c.strokeStyle = INK; c.lineWidth = r * 0.11; line(c, [0, -r * 0.55, 0, r * 0.6]); c.stroke(); line(c, [-r * 0.32, -r * 0.18, 0, r * 0.08, r * 0.32, -r * 0.18]); c.stroke(); break;
    case 'wave': for (const q of [-0.5, 0.02, 0.54]) { c.beginPath(); c.moveTo(-r * 0.95, q * r + r * 0.1); c.bezierCurveTo(-r * 0.5, q * r - r * 0.46, -r * 0.42, q * r - r * 0.4, 0, q * r); c.bezierCurveTo(r * 0.42, q * r + r * 0.4, r * 0.5, q * r + r * 0.36, r * 0.95, q * r - r * 0.1); c.stroke(); } break;
    case 'flame': flamePath(c, 0, r * 0.08, r * 0.98); c.fill(); flamePath(c, 0, r * 0.42, r * 0.46); c.fillStyle = '#ffe08a'; c.fill(); break;
    case 'heart': heartPath(c, 0, 0, r * 0.95); c.fill(); break;
    case 'key': c.lineWidth = r * 0.25; c.beginPath(); c.arc(-r * 0.5, 0, r * 0.38, 0, TAU); c.stroke(); line(c, [-r * 0.12, 0, r * 0.92, 0]); c.stroke(); line(c, [r * 0.42, 0, r * 0.42, r * 0.42]); c.stroke(); line(c, [r * 0.84, 0, r * 0.84, r * 0.5]); c.stroke(); break;
    case 'eye': c.lineWidth = r * 0.2; c.beginPath(); c.moveTo(-r, 0); c.quadraticCurveTo(0, -r * 1.15, r, 0); c.quadraticCurveTo(0, r * 1.15, -r, 0); c.closePath(); c.stroke(); c.beginPath(); c.arc(0, 0, r * 0.32, 0, TAU); c.fill(); break;
    default: c.lineWidth = r * 0.3; c.beginPath(); c.arc(0, -r * 0.42, r * 0.46, Math.PI * 0.95, Math.PI * 2.32); c.quadraticCurveTo(0, r * 0.05, 0, r * 0.32); c.stroke(); c.beginPath(); c.arc(0, r * 0.84, r * 0.19, 0, TAU); c.fill();
  }
  c.restore();
}
function tablet(c, name, w, r) { // dark slate with a coloured rim
  const col = SIGN_COLORS[name] || SIGN_COLORS.question;
  c.fillStyle = INK; rr(c, 0, 0, w, w, w * 0.24); c.fill(); c.fillStyle = '#2b2735'; rr(c, 2, 2, w - 4, w - 4, w * 0.2); c.fill();
  c.strokeStyle = rgba(col, 0.75); c.lineWidth = 1.5; rr(c, 3, 3, w - 6, w - 6, w * 0.17); c.stroke(); wallSymbol(c, name, w / 2, w / 2, r);
}
export function drawSign(ctx, sp, d) { sp.draw(ctx, 'sign' + d.sym, d.px + 16 - 21, d.py + 16 - 21, 42, 42, (c) => tablet(c, d.sym, 42, 13.5)); }
export function drawSymPlate(ctx, sp, name, x, y) { sp.draw(ctx, 'symp' + name, x - 13, y - 13, 26, 26, (c) => tablet(c, name, 26, 8.4)); }

// ---------- lantern checkpoint ----------
export function drawLantern(ctx, sp, d, lit, near0, near1, t) {
  const x = d.px + 16, y = d.py + T, hy = y - 44, f = 0.9 + 0.1 * Math.sin(t * 7 + d.px);
  if (lit > 0.02) { glow(ctx, x, hy, 118, '#ffb04a', lit * 0.5 * f); glow(ctx, x, hy, 44, '#fff0b0', lit * 0.75 * f); }
  sp.draw(ctx, 'lanpost', x - 14, y - 66, 28, 66, (c) => {
    inked(c, '#8d7650', 4, [14, 60, 14, 36]); c.fillStyle = INK; rr(c, 3, 58, 22, 8, 3); c.fill(); c.fillStyle = '#b89a63'; rr(c, 4.5, 59.2, 19, 3, 1.5); c.fill();
    c.fillStyle = INK; rr(c, 1, 9, 26, 28, 7); c.fill(); c.fillStyle = '#c9a869'; rr(c, 2.5, 10.5, 23, 4.5, 2); c.fill(); rr(c, 2.5, 31, 23, 4.5, 2); c.fill();
    c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.arc(14, 8, 4.5, Math.PI, 0); c.stroke(); c.strokeStyle = '#c9a869'; c.lineWidth = 2.4; c.stroke();
    c.fillStyle = '#241f33'; rr(c, 4, 15.5, 20, 15.5, 3); c.fill();
  });
  if (lit < 0.98) { // one flame made of two halves: each player brings one
    ctx.save(); flamePath(ctx, x, hy + 1.4, 8);
    ctx.clip(); ctx.globalAlpha = (1 - lit) * (near0 ? 1 : 0.28); ctx.fillStyle = FIRE; ctx.fillRect(x - 10, hy - 12, 10, 24);
    ctx.globalAlpha = (1 - lit) * (near1 ? 1 : 0.28); ctx.fillStyle = WATER; ctx.fillRect(x, hy - 12, 10, 24); ctx.restore();
    ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    ctx.globalAlpha = (1 - lit) * (near0 ? 1 : 0.35); ctx.strokeStyle = FIRE; ctx.beginPath(); ctx.arc(x, hy, 23, Math.PI * 0.62, Math.PI * 1.38); ctx.stroke();
    ctx.globalAlpha = (1 - lit) * (near1 ? 1 : 0.35); ctx.strokeStyle = WATER; ctx.beginPath(); ctx.arc(x, hy, 23, -Math.PI * 0.38, Math.PI * 0.38); ctx.stroke(); ctx.globalAlpha = 1;
  }
  if (lit > 0.02) {
    ctx.globalAlpha = lit; flamePath(ctx, x + Math.sin(t * 6) * 0.6, hy + 1.6, 8.2 * f); ctx.fillStyle = '#ff9d2e'; ctx.fill(); flamePath(ctx, x, hy + 4, 4.6 * f); ctx.fillStyle = '#fff3bd'; ctx.fill();
    ctx.strokeStyle = '#ffe3a0'; ctx.lineWidth = 1.6; rr(ctx, x - 10, hy - 7, 20, 15.5, 3); ctx.stroke(); ctx.globalAlpha = 1;
  }
}

// ---------- balance ----------
export const BAL_COLORS = ['#ffcf6a', '#8fe0d0', '#f2a0c8', '#b7a6ff', '#c8e878', '#ff9e78'];
// Where the pulleys hang: under the ceiling when it is close, otherwise from a beam on the wall.
export function rigBalance(L, d, g) {
  const trav = (d.travel || 0) * T, side = (x, y, w) => {
    const cx = x * T + (w * T) / 2, high = y * T - trav, c = clamp(Math.floor(cx / T), 0, 35); let r = clamp(Math.floor((high - 1) / T), 0, 21);
    while (r > 0 && !g.solid(c, r)) r--;
    const ceil = (r + 1) * T; return { cx, high, ceil, y: Math.min(high - 18, Math.max(ceil + 17, high - 3.4 * T)) };
  };
  const a = side(d.x, d.y, d.w || 2), b = side(d.x2, d.y2, d.w2 || d.w || 2), top = Math.max(a.y, b.y);
  if (top <= a.high - 44 && top <= b.high - 44) a.y = b.y = top; // level pulleys look right whenever there is room
  for (const p of [a, b]) p.hung = p.y - p.ceil < 24;
  return [a, b];
}
export function drawBalance(ctx, sp, rig, col, plates, o, sway) { // rope, beam, pulleys and the slings that hold the plates
  const [a, b] = rig, rope = (pts, w = 2.6) => { ctx.lineCap = 'round'; ctx.lineJoin = 'round'; line(ctx, pts); ctx.strokeStyle = INK; ctx.lineWidth = w + 2.4; ctx.stroke(); ctx.strokeStyle = '#e6cf9f'; ctx.lineWidth = w; ctx.stroke(); ctx.setLineDash([3, 5]); ctx.lineDashOffset = -o; ctx.strokeStyle = '#9a7a48'; ctx.lineWidth = w * 0.55; ctx.stroke(); ctx.setLineDash([]); };
  if (!a.hung || !b.hung) { ctx.lineCap = 'round'; line(ctx, [a.cx, a.y, b.cx, b.y]); ctx.strokeStyle = INK; ctx.lineWidth = 11; ctx.stroke(); ctx.strokeStyle = '#6d5236'; ctx.lineWidth = 7.5; ctx.stroke(); }
  rope([a.cx, a.y - 10, b.cx, b.y - 10]);
  [a, b].forEach((p, i) => {
    const q = plates[i]; if (!q) return;
    const out = i === (a.cx <= b.cx ? 0 : 1) ? -10 : 10, px = p.cx + out, cx = q.x + q.w / 2 + sway * (i ? -1 : 1), apex = Math.max(p.y + 14, Math.min(q.y - 20, q.y - 74));
    rope([px, p.y, px, Math.min(p.y + 8, apex), cx, apex]);
    rope([q.x + 5, q.y + 3, cx, apex, q.x + q.w - 5, q.y + 3], 2); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(cx, apex, 5, 0, TAU); ctx.fill(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cx, apex, 3.2, 0, TAU); ctx.fill();
    if (p.hung) { ctx.fillStyle = INK; ctx.fillRect(p.cx - 4, p.ceil - 1, 8, p.y - p.ceil); ctx.fillStyle = '#8a93a5'; ctx.fillRect(p.cx - 2.4, p.ceil - 1, 4.8, p.y - p.ceil); }
    ctx.save(); ctx.translate(p.cx, p.y); ctx.rotate((o / 10) % TAU);
    sp.draw(ctx, 'pulley' + col, -13, -13, 26, 26, (c) => { c.fillStyle = INK; c.beginPath(); c.arc(13, 13, 13, 0, TAU); c.fill(); c.fillStyle = darken(col, 0.15); c.beginPath(); c.arc(13, 13, 10.6, 0, TAU); c.fill(); c.fillStyle = INK; for (let k = 0; k < 4; k++) { const v = (k * TAU) / 4 + 0.785; c.beginPath(); c.arc(13 + Math.cos(v) * 6.2, 13 + Math.sin(v) * 6.2, 2.5, 0, TAU); c.fill(); } c.fillStyle = '#fff4d6'; c.beginPath(); c.arc(13, 13, 2.6, 0, TAU); c.fill(); });
    ctx.restore();
  });
}
export function drawPan(ctx, sp, x, y, w, h, col, n) { // shallow dish; the pips tell two balances apart
  sp.draw(ctx, `pan${w}_${h}${col}${n}`, x - 1, y - 1, w + 2, h + 10, (c) => {
    c.translate(1, 1); c.fillStyle = INK; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w, h * 0.45); c.quadraticCurveTo(w - 4, h + 8, w * 0.68, h + 8); c.lineTo(w * 0.32, h + 8); c.quadraticCurveTo(4, h + 8, 0, h * 0.45); c.closePath(); c.fill();
    const g = c.createLinearGradient(0, 0, 0, h + 8); g.addColorStop(0, '#d2ab62'); g.addColorStop(0.45, '#97713a'); g.addColorStop(1, '#5c4222'); c.fillStyle = g;
    c.beginPath(); c.moveTo(2, 2); c.lineTo(w - 2, 2); c.lineTo(w - 2, h * 0.45); c.quadraticCurveTo(w - 6, h + 5.6, w * 0.67, h + 5.8); c.lineTo(w * 0.33, h + 5.8); c.quadraticCurveTo(6, h + 5.6, 2, h * 0.45); c.closePath(); c.fill();
    c.fillStyle = col; rr(c, 1.5, 1, w - 3, 4.2, 2); c.fill(); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(4, 1.6, w - 8, 1.2);
    for (let i = 0; i <= n; i++) { const px = w / 2 + (i - n / 2) * 10; c.fillStyle = INK; c.beginPath(); c.arc(px, h * 0.72 + 1, 4, 0, TAU); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(px, h * 0.72 + 1, 2.6, 0, TAU); c.fill(); }
  });
}

// ---------- "needs both" platform ----------
export function drawBothMark(ctx, x, y, w, h, on0, on1, t) {
  const cx = x + w / 2, cy = y + h / 2, full = on0 && on1, r = 7.4 + (full ? Math.sin(t * 8) * 0.7 : 0);
  if (full) glow(ctx, cx, cy, 54, '#ff9fd0', 0.6);
  for (let i = 0; i < 2; i++) { // a lit strip and a pair of footprints for each player
    const on = i ? on1 : on0, col = i ? WATER : FIRE, x0 = i ? cx + 13 : x + 4, w0 = w / 2 - 17;
    if (w0 <= 4) continue;
    ctx.globalAlpha = on ? 1 : 0.55; ctx.fillStyle = on ? lighten(col, 0.3) : col; rr(ctx, x0, y + 1, w0, 3.6, 1.8); ctx.fill();
    const fx = x0 + w0 / 2; ctx.globalAlpha = 1;
    if (w0 >= 18) for (const q of [-5, 5]) { ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(fx + q, y + h * 0.62, 4.6, 5, 0, 0, TAU); ctx.fill(); ctx.fillStyle = on ? lighten(col, 0.45) : darken(col, 0.12); ctx.beginPath(); ctx.ellipse(fx + q, y + h * 0.55, 2.5, 2.7, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(fx + q, y + h * 0.84, 1.8, 1.5, 0, 0, TAU); ctx.fill(); }
    if (on) glow(ctx, fx, y, 24, col, 0.5);
  }
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(cx, cy, 12.4, 0, TAU); ctx.fill(); ctx.strokeStyle = full ? '#ffd9ea' : '#8d93a6'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.save(); heartPath(ctx, cx, cy, r); ctx.clip(); ctx.fillStyle = on0 ? '#ff7a4a' : '#6b3526'; ctx.fillRect(cx - 14, cy - 14, 14, 28); ctx.fillStyle = on1 ? '#4fb2ff' : '#24486b'; ctx.fillRect(cx, cy - 14, 14, 28); ctx.restore();
  heartPath(ctx, cx, cy, r); ctx.strokeStyle = full ? '#ffffff' : 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.2; ctx.stroke();
}

// ---------- crates ----------
export const TWIN_COLORS = ['#ff5d8f', '#3fd6c4', '#ffc53a', '#9d7bff', '#7ddc4a', '#5aa8ff', '#ff8b3d', '#e9edf7'];
const RUNES = [[[-1, -1, 0, 0, 1, -1], [0, 0, 0, 1]], [[-0.8, 1, -0.8, -1, 0.8, 1, 0.8, -1]], [[-1, 0.8, 0, -0.9, 1, 0.8], [-0.5, 0.1, 0.5, 0.1]], [[0, -1, 0, 1], [-0.9, -0.3, 0, -1, 0.9, -0.3], [-0.9, 1, 0.9, 1]],
  [[-0.9, -1, 0.9, -1, -0.9, 1, 0.9, 1]], [[-0.8, -1, -0.8, 1], [0.8, -1, 0.8, 1], [-0.8, 0, 0.8, 0]], [[-1, -0.9, -0.5, 0.9, 0, -0.3, 0.5, 0.9, 1, -0.9]], [[0, -1, 0.9, 0, 0, 1, -0.9, 0, 0, -1]]];
function rune(c, id, x, y, r) { for (const s of RUNES[id % RUNES.length]) { line(c, s.map((v, i) => v * r + (i & 1 ? y : x))); c.stroke(); } }
export const BELL_COLORS = ['#ffd35c', '#8fe0ff', '#ffa8d4', '#b9ef86'];
export function drawCrate(ctx, sp, x, y, o, lit) { // o: {twin, flip, mirror, bell}; twin and bell are small indices
  const cx = x + 15, cy = y + 15;
  sp.draw(ctx, `crt${o.twin ?? ''}_${o.flip ? 1 : 0}${o.mirror || ''}${o.bell ?? ''}`, x - 1, y - 1, 32, 32, (c) => {
    c.translate(1, 1); const tw = o.twin !== undefined, col = tw ? TWIN_COLORS[o.twin % TWIN_COLORS.length] : null;
    if (o.mirror) { // steel frame around a glass pane, silvered along the true diagonal
      c.fillStyle = INK; rr(c, 0, 0, 30, 30, 4); c.fill(); c.fillStyle = tw ? col : '#a7b3c6'; rr(c, 1.5, 1.5, 27, 27, 3); c.fill(); c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(3, 2, 24, 1.6);
      c.fillStyle = '#17233a'; rr(c, 4.5, 4.5, 21, 21, 2); c.fill(); c.save(); c.clip(); c.fillStyle = 'rgba(140,205,240,.42)'; c.beginPath(); if (o.mirror === '/') { c.moveTo(4, 4); c.lineTo(26, 4); c.lineTo(4, 26); } else { c.moveTo(4, 4); c.lineTo(26, 4); c.lineTo(26, 26); } c.fill();
      c.restore(); const g = o.mirror === '/' ? [5, 25, 25, 5] : [5, 5, 25, 25]; inked(c, '#eefaff', 4, g); c.fillStyle = INK; for (const [a, b] of [[4, 4], [26, 4], [4, 26], [26, 26]]) { c.beginPath(); c.arc(a, b, 1.3, 0, TAU); c.fill(); }
    } else {
      c.fillStyle = '#33200f'; rr(c, 0, 0, 30, 30, 3); c.fill(); c.fillStyle = '#c08a4c'; c.fillRect(2, 2, 26, 26); c.strokeStyle = '#8f5f2e'; c.lineWidth = 1.2; for (const q of [9, 15, 21]) { line(c, [q, 3, q, 27]); c.stroke(); }
      c.strokeStyle = '#e2b273'; c.lineWidth = 4; c.strokeRect(3.5, 3.5, 23, 23); c.strokeStyle = '#6e4420'; c.lineWidth = 1; c.strokeRect(5.8, 5.8, 18.4, 18.4);
      if (!tw) { c.strokeStyle = '#6e4420'; c.lineWidth = 6.5; line(c, [7, 23, 23, 7]); c.stroke(); c.strokeStyle = '#dba968'; c.lineWidth = 4.2; c.stroke(); }
      c.fillStyle = '#4c515e'; for (const [a, b] of [[1, 1], [23, 1], [1, 23], [23, 23]]) { rr(c, a, b, 6, 6, 1.5); c.fill(); }
      if (tw) { c.fillStyle = INK; c.fillRect(0, 7, 30, 16); c.fillStyle = col; c.fillRect(0, 8.4, 30, 13.2); }
    }
    if (tw) {
      const my = o.mirror ? 0 : 15, disc = o.mirror ? null : 8.6;
      if (disc) { c.fillStyle = o.flip ? '#fff6e4' : INK; c.strokeStyle = o.flip ? INK : '#fff6e4'; c.lineWidth = 1.4; c.beginPath(); c.arc(15, my, disc, 0, TAU); c.fill(); c.stroke(); c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = o.flip ? darken(col, 0.35) : lighten(col, 0.35); c.lineWidth = 2; rune(c, o.twin, 15, my, 4.4); }
      else { c.fillStyle = INK; rr(c, 0, 0, 13, 13, 3); c.fill(); c.strokeStyle = lighten(col, 0.25); c.lineWidth = 1.7; c.lineJoin = 'round'; rune(c, o.twin, 6.5, 6.5, 3.2); }
      c.fillStyle = INK; const ay = o.mirror ? 27.4 : 15, h = o.mirror ? 2 : 4; // same way: both arrows point one way. Reversed: they point apart
      for (const [ax, dir] of o.flip ? [[2.6, -1], [27.4, 1]] : [[2.6, 1], [27.4, 1]]) { c.beginPath(); c.moveTo(ax - 1.7 * dir, ay - h); c.lineTo(ax + 1.9 * dir, ay); c.lineTo(ax - 1.7 * dir, ay + h); c.fill(); }
    }
    if (o.bell !== undefined) { const b = BELL_COLORS[o.bell % BELL_COLORS.length]; c.fillStyle = INK; c.beginPath(); c.arc(25, 5, 5.4, 0, TAU); c.fill(); c.fillStyle = b; bellPath(c, 25, 5, 3.4); c.fill(); }
  });
  if (o.mirror && lit > 0.02) { glow(ctx, cx, cy, 34, '#fff0a8', lit * 0.8); ctx.globalAlpha = lit; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.6; ctx.lineCap = 'round'; line(ctx, o.mirror === '/' ? [x + 6, y + 24, x + 24, y + 6] : [x + 6, y + 6, x + 24, y + 24]); ctx.stroke(); ctx.globalAlpha = 1; }
}
export function drawTwinThread(ctx, x1, y1, x2, y2, id, k, t) { // only while a push is being passed on
  const col = TWIN_COLORS[id % TWIN_COLORS.length];
  ctx.save(); ctx.lineCap = 'round'; ctx.globalAlpha = k * 0.5; ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.setLineDash([2, 9]); ctx.lineDashOffset = -t * 50; line(ctx, [x1, y1, x2, y2]); ctx.stroke(); ctx.restore();
  const q = (t * 1.6) % 1; glow(ctx, x1 + (x2 - x1) * q, y1 + (y2 - y1) * q, 15, col, k * 0.9); glow(ctx, x1, y1, 32, col, k * 0.45); glow(ctx, x2, y2, 32, col, k * 0.45);
}

// ---------- bell ----------
function bellPath(c, x, y, r) { c.beginPath(); c.moveTo(x - r, y + r * 0.7); c.quadraticCurveTo(x - r * 0.62, y + r * 0.3, x - r * 0.6, y - r * 0.2); c.bezierCurveTo(x - r * 0.55, y - r * 1.15, x + r * 0.55, y - r * 1.15, x + r * 0.6, y - r * 0.2); c.quadraticCurveTo(x + r * 0.62, y + r * 0.3, x + r, y + r * 0.7); c.closePath(); }
export function drawBell(ctx, sp, d, idx, ceil, st, t) {
  const x = d.px + 16, y = d.py - 1, k = st < 240 ? Math.exp(-st * 0.02) : 0, a = k * Math.sin(st * 0.3) * 0.6 + Math.sin(t * 1.3 + d.px) * 0.025, col = BELL_COLORS[idx % BELL_COLORS.length];
  if (y - ceil < 84) { ctx.fillStyle = INK; rr(ctx, x - 9, ceil - 1, 18, 6, 2); ctx.fill(); inked(ctx, '#c7b083', 2.2, [x, ceil + 3, x, y]); }
  else { inked(ctx, '#7a5c3a', 4.5, [x - 19, y + 9, x - 19, y - 10, x + 1, y - 10]); inked(ctx, '#7a5c3a', 3, [x - 18, y + 2, x - 7, y - 9]); inked(ctx, '#c7b083', 2, [x, y - 9, x, y]); }
  if (k > 0.05) { glow(ctx, x, y + 15, 58, col, k * 0.6); ctx.strokeStyle = col; ctx.lineWidth = 2; for (let i = 0; i < 2; i++) { const q = ((st + i * 14) % 28) / 28; ctx.globalAlpha = k * (1 - q); ctx.beginPath(); ctx.arc(x, y + 15, 18 + q * 26, 0, TAU); ctx.stroke(); } ctx.globalAlpha = 1; }
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-a * 9, 28, 4.6, 0, TAU); ctx.fill(); ctx.fillStyle = '#f0e2bd'; ctx.beginPath(); ctx.arc(-a * 9, 28, 2.8, 0, TAU); ctx.fill();
  sp.draw(ctx, 'bell' + col, -17, -3, 34, 32, (c) => {
    bellPath(c, 17, 17, 13.5); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); const g = c.createLinearGradient(4, 0, 30, 0); g.addColorStop(0, darken(col, 0.25)); g.addColorStop(0.35, lighten(col, 0.45)); g.addColorStop(1, darken(col, 0.35)); c.fillStyle = g; c.fill();
    c.fillStyle = darken(col, 0.45); c.fillRect(5, 22.6, 24, 2.2); c.fillStyle = INK; rr(c, 11, 10, 12, 12, 2); c.fill(); c.fillStyle = '#d79c58'; c.fillRect(12.4, 11.4, 9.2, 9.2); c.strokeStyle = '#6e4420'; c.lineWidth = 1.5; line(c, [13, 20, 21, 12]); c.stroke(); // what it brings back: crates
  });
  ctx.restore();
}

// ---------- freezing pools ----------
export function drawFrost(ctx, p, k, t) { // over a pool: the liquid stays visible below the crust
  if (k <= 0.01) return;
  const { x, y, w, c: col, n } = p, half = (w / 2) * k;
  ctx.save(); basinPath(ctx, p.bx ?? x, y, p.bw ?? w); ctx.clip(); ctx.beginPath(); ctx.rect(x, y - 1, half + 0.5, 34); ctx.rect(x + w - half - 0.5, y - 1, half + 0.5, 34); ctx.clip(); // grows in from both banks
  ctx.fillStyle = 'rgba(196,236,255,.3)'; ctx.fillRect(x, y, w, 32);
  ctx.fillStyle = 'rgba(206,240,255,.88)'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + 11); for (let i = n * 2; i >= 0; i--) ctx.lineTo(x + i * 16 - 8, y + 9 + hash(i, col, 61) * 6); ctx.lineTo(x, y + 11); ctx.fill();
  ctx.strokeStyle = 'rgba(88,160,205,.75)'; ctx.lineWidth = 1.3; for (let i = 0; i < n * 2; i++) { const q = x + 6 + i * 16 + hash(i, col, 62) * 6; line(ctx, [q, y + 3, q + 4, y + 7, q + 1, y + 11]); ctx.stroke(); }
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, w, 3.2); const s = ((t * 0.3 + col * 0.13) % 1.7) * (w + 40) - 20; ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.moveTo(x + s, y); ctx.lineTo(x + s + 12, y); ctx.lineTo(x + s - 4, y + 30); ctx.lineTo(x + s - 16, y + 30); ctx.fill();
  ctx.restore();
  if (k < 0.98) for (const q of [x + half, x + w - half]) glow(ctx, q, y + 4, 22, '#dff8ff', 0.8);
}
export function drawFreezeBadge(ctx, sp, ci, x, y, k) { // snowflake + the channel that works it
  sp.draw(ctx, `frz${ci ? ci.key : ''}`, x - 19, y - 9, 38, 18, (c) => {
    c.fillStyle = INK; rr(c, 0, 0, 38, 18, 9); c.fill(); c.strokeStyle = ci ? ci.color : '#bfe9ff'; c.lineWidth = 1.4; rr(c, 1, 1, 36, 16, 8); c.stroke(); snow(c, ci ? 11 : 19, 9, 5.4, '#d6f4ff'); if (ci) { c.fillStyle = ci.color; symbol(c, ci.sym, 27, 9, 4.8); }
  });
  if (k > 0.05) glow(ctx, x - 8, y, 16, '#bdeeff', k * 0.7);
}
function snow(c, x, y, r, col) { c.strokeStyle = col; c.lineWidth = r * 0.27; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6 + TAU / 12, u = Math.cos(a), v = Math.sin(a); c.moveTo(x, y); c.lineTo(x + u * r, y + v * r); c.moveTo(x + u * r * 0.6 - v * r * 0.28 + u * r * 0.22, y + v * r * 0.6 + u * r * 0.28 + v * r * 0.22); c.lineTo(x + u * r * 0.55, y + v * r * 0.55); c.lineTo(x + u * r * 0.6 + v * r * 0.28 + u * r * 0.22, y + v * r * 0.6 - u * r * 0.28 + v * r * 0.22); } c.stroke(); }

// ---------- wind ----------
export function crateIcon(ctx, sp, x, y) { sp.draw(ctx, 'crateicon', x - 9, y - 9, 18, 18, (c) => { c.fillStyle = INK; c.beginPath(); c.arc(9, 9, 9, 0, TAU); c.fill(); c.fillStyle = '#d79c58'; c.fillRect(4.2, 4.2, 9.6, 9.6); c.strokeStyle = '#6e4420'; c.lineWidth = 1.5; c.strokeRect(5, 5, 8, 8); line(c, [5.4, 12.6, 12.6, 5.4]); c.stroke(); }); }
export function drawSideFan(ctx, sp, d, ci, on, spin, t, low) { // the housing stands at the side the wind comes from
  const { px, py, pw, ph } = d, dir = d.dir === 'left' ? -1 : 1, hx = dir > 0 ? px : px + pw, strong = !!d.boxes, y0 = py + ph / 2, X = (q) => hx + dir * q;
  if (on > 0.02) {
    ctx.save(); ctx.beginPath(); ctx.rect(px, py, pw, ph); ctx.clip();
    ctx.globalAlpha = (strong ? 0.17 : 0.11) * on; ctx.fillStyle = strong ? '#ffe2ae' : '#bfeeff'; ctx.fillRect(px, py + 1, pw, ph - 2);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = strong ? '#fff1d2' : '#eafaff'; ctx.lineWidth = strong ? 3.6 : 2.6;
    const n = Math.round((ph / T) * (low ? 2 : 4) * Math.max(1, pw / 160) * (strong ? 1.3 : 1));
    for (let i = 0; i < n; i++) {
      const q = (t * ((strong ? 0.75 : 0.55) + hash(i, d.y, 1) * 0.3) * Math.min(1.6, 190 / pw + 0.4) + hash(i, d.x, 2)) % 1, y = py + 6 + ((i + 0.5) / n) * (ph - 12), l = 24 + hash(i, 3, 3) * 26, x = X(12 + q * (pw - 16)), sw = Math.sin(t * 3 + i * 1.7) * 3;
      ctx.globalAlpha = on * 0.5 * Math.sin(q * Math.PI); ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + (dir * l) / 2, y + sw, x + dir * l, y); ctx.stroke();
    }
    if (pw < 120) { const r = Math.min(13, ph * 0.26), x = X(pw / 2 + 5 + Math.sin(t * 5) * 3); ctx.lineWidth = strong ? 5.5 : 4.5; ctx.globalAlpha = on * 0.85; for (const e of strong ? [-6, 6] : [0]) { line(ctx, [x + dir * (e - r * 0.5), y0 - r, x + dir * (e + r * 0.5), y0, x + dir * (e - r * 0.5), y0 + r]); ctx.stroke(); } } // too short for drifting arrows
    else { ctx.lineWidth = strong ? 6 : 4.5; const step = 76, m = Math.ceil(pw / step) + 1; // big drifting chevrons: the direction at a glance
    for (let i = 0; i < m; i++) { const q = (i * step + t * 58) % (m * step), x = X(q), y = py + ph / 2, r = Math.min(15, ph * 0.26); ctx.globalAlpha = on * 0.85 * clamp(Math.min(q - 14, pw - q) / 34, 0, 1); for (const e of strong ? [0, 13] : [0]) { line(ctx, [x + dir * (e - r * 0.6), y - r, x + dir * (e + r * 0.4), y, x + dir * (e - r * 0.6), y + r]); ctx.stroke(); } } }
    ctx.restore();
  }
  if (ci && on < 0.98) { // a lane that is off still shows where it would blow
    ctx.save(); ctx.globalAlpha = 0.34 * (1 - on); ctx.strokeStyle = ci.color; ctx.lineWidth = 2; ctx.setLineDash([7, 9]); ctx.beginPath(); ctx.moveTo(X(16), py + 1); ctx.lineTo(X(pw), py + 1); ctx.moveTo(X(16), py + ph - 1); ctx.lineTo(X(pw), py + ph - 1); ctx.stroke(); ctx.setLineDash([]);
    ctx.lineWidth = 3.5; ctx.lineCap = 'round'; const r = Math.min(11, ph * 0.2), m = Math.max(1, Math.round(pw / 150)); for (let i = 0; i < m; i++) { const x = X(((i + 0.5) / m) * pw + 6); line(ctx, [x - dir * r * 0.5, y0 - r, x + dir * r * 0.5, y0, x - dir * r * 0.5, y0 + r]); ctx.stroke(); }
    ctx.restore();
  }
  for (let q = 0; q < ph; q += T) { const cy = py + q + 16; for (let i = 0; i < 3; i++) { const a = spin + (i * TAU) / 3, l = Math.cos(a) * 12; ctx.fillStyle = Math.sin(a) > 0 ? '#e9eef5' : '#98a2b3'; ctx.beginPath(); ctx.ellipse(X(10), cy + l / 2, 2.4, Math.abs(l) / 2 + 1, 0, 0, TAU); ctx.fill(); } }
  sp.draw(ctx, `sfan${ph}${dir}${ci ? ci.key : ''}${strong ? 'b' : ''}`, dir > 0 ? px : px + pw - 14, py, 14, ph, (c) => {
    if (dir < 0) { c.translate(14, 0); c.scale(-1, 1); } c.fillStyle = INK; rr(c, 0, 0, 8, ph, 2.5); c.fill(); c.fillStyle = strong ? '#a5793f' : '#6f7a8e'; rr(c, 1, 1.5, 5.4, ph - 3, 2); c.fill(); c.fillStyle = ci ? ci.color : '#dfe8f2'; c.fillRect(4.8, 3, 1.8, ph - 6); c.fillStyle = INK; c.fillRect(5, 0, 9, 4); c.fillRect(5, ph - 4, 9, 4);
  });
}
export function drawFanBadges(ctx, sp, d, ci) {
  if (d.dir === 'left' || d.dir === 'right') { const x = d.dir === 'right' ? d.px + 5 : d.px + d.pw - 5, y = d.py + d.ph / 2, two = ci && d.boxes; if (ci) plaque(ctx, sp, ci, x, y + (two ? 10 : 0), 8); if (d.boxes) crateIcon(ctx, sp, x, y - (two ? 10 : 0)); return; }
  if (ci) plaque(ctx, sp, ci, d.px + 16, d.py + d.ph + 16, 8);
  if (d.boxes) crateIcon(ctx, sp, d.px + (ci || d.pw > 40 ? d.pw - 16 : 16) + (ci && d.pw <= 40 ? 11 : 0), d.py + d.ph + 16);
}
export function drawLiftMarks(ctx, d, on, t) { // up-draught that carries crates: warm double chevrons
  if (on < 0.02) return;
  ctx.save(); ctx.beginPath(); ctx.rect(d.px, d.py, d.pw, d.ph); ctx.clip(); ctx.strokeStyle = '#fff1d2'; ctx.lineWidth = 5.5; ctx.lineCap = ctx.lineJoin = 'round'; const step = 84, m = Math.ceil(d.ph / step) + 1, x = d.px + d.pw / 2, r = Math.min(13, d.pw * 0.3);
  for (let i = 0; i < m; i++) { const q = (i * step + t * 58) % (m * step), y = d.py + d.ph - q; ctx.globalAlpha = on * 0.75 * clamp(Math.min(q - 14, d.ph - q) / 34, 0, 1); for (const e of [0, 12]) { line(ctx, [x - r, y - e + r * 0.6, x, y - e - r * 0.4, x + r, y - e + r * 0.6]); ctx.stroke(); } }
  ctx.restore();
}

// ---------- switchable portals ----------
export function drawClosedPortal(ctx, x, y, col, k) { // k: 1 fully closed
  ctx.save(); ctx.globalAlpha = k; ctx.translate(x, y); ctx.save(); ctx.scale(0.5, 1); ctx.fillStyle = 'rgba(14,11,20,.72)'; ctx.beginPath(); ctx.arc(0, 0, 30, 0, TAU); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 6.5; ctx.stroke(); ctx.strokeStyle = darken(col, 0.45); ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
  ctx.strokeStyle = darken(col, 0.3); ctx.lineWidth = 2.4; ctx.lineCap = 'round'; for (const q of [-13, 0, 13]) { const h = 14 * Math.sqrt(1 - (q / 32) ** 2); line(ctx, [-h, q, h, q]); ctx.stroke(); } ctx.restore();
}
export function drawExitBadge(ctx, sp, x, y, col, text, open) { // A, A1, A2: a letter for the set, a number for the exit
  const w = text.length > 1 ? 28 : 20;
  sp.draw(ctx, `ext${text}${col}${open ? 1 : 0}`, x - w / 2, y - 43, w, 20, (c) => { c.fillStyle = INK; rr(c, 0.5, 0.5, w - 1, 19, 6); c.fill(); c.fillStyle = open ? col : darken(col, 0.55); rr(c, 2, 2, w - 4, 16, 4.5); c.fill(); c.fillStyle = open ? INK : lighten(col, 0.2); c.font = '900 13px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, w / 2, 10.8); });
}
export function drawRoute(ctx, sp, x, y, col, ci, exit) { // under the entrance: what switches it and where it leads now
  const w = ci ? 46 : 28;
  sp.draw(ctx, `rte${col}${ci ? ci.key : ''}${exit}`, x - w / 2, y - 9, w, 18, (c) => { c.fillStyle = INK; rr(c, 0, 0, w, 18, 9); c.fill(); c.strokeStyle = col; c.lineWidth = 1.3; rr(c, 1, 1, w - 2, 16, 8); c.stroke(); if (ci) { c.fillStyle = ci.color; symbol(c, ci.sym, 11, 9, 4.6); } const o = w - 28; c.strokeStyle = col; c.lineWidth = 2; c.lineCap = 'round'; c.lineJoin = 'round'; line(c, [o + 6, 9, o + 13, 9]); c.stroke(); line(c, [o + 10, 6, o + 13, 9, o + 10, 12]); c.stroke(); c.fillStyle = '#fff'; c.font = '900 12px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(exit), o + 20, 9.8); });
}

// ---------- code lock ----------
export function codeRect(d) { const n = (d.seq || []).length, w = n * 27 + 13; return { x: clamp(d.px + 16 - w / 2, 34, W - 34 - w), y: d.py - 3, w, h: 38 }; }
export function drawCode(ctx, sp, d, ci, slots, filled, done, bad, t) { // slots: [{sym}|{ci}] in order; only those already right are shown
  const r = codeRect(d), dx = bad > 0 ? Math.sin(bad * 42) * 6 * bad : 0, x = r.x + dx, y = r.y, rim = bad > 0.05 ? '#ff5a52' : done > 0.5 ? '#8df07a' : ci ? ci.color : '#c9a869';
  if (done > 0.02) glow(ctx, x + r.w / 2, y + 19, r.w * 0.8, '#9dff8a', done * 0.45); else if (bad > 0.05) glow(ctx, x + r.w / 2, y + 19, r.w * 0.8, '#ff5a52', bad * 0.6);
  sp.draw(ctx, `code${slots.length}${rim}`, x, y, r.w, r.h, (c) => { c.fillStyle = INK; rr(c, 0, 0, r.w, r.h, 8); c.fill(); c.fillStyle = '#4b4659'; rr(c, 2, 2, r.w - 4, r.h - 4, 6.5); c.fill(); c.strokeStyle = rim; c.lineWidth = 2; rr(c, 3, 3, r.w - 6, r.h - 6, 5.5); c.stroke(); for (let i = 0; i < slots.length; i++) { c.fillStyle = INK; rr(c, 8 + i * 27, 7, 24, 24, 6); c.fill(); c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(15 + i * 27, 25, 10, 2); } });
  slots.forEach((q, i) => {
    const cx = x + 20 + i * 27, cy = y + 19;
    if (i < filled) { if (q.sym) wallSymbol(ctx, q.sym, cx, cy, 8.4); else if (q.ci) { ctx.fillStyle = q.ci.color; symbol(ctx, q.ci.sym, cx, cy, 7.6); } ctx.strokeStyle = done > 0.5 ? '#8df07a' : '#fff3c4'; ctx.lineWidth = 1.6; rr(ctx, cx - 11, cy - 11, 22, 22, 5); ctx.stroke(); } else if (i === filled) { ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * 4); ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = 1.6; rr(ctx, cx - 11, cy - 11, 22, 22, 5); ctx.stroke(); ctx.globalAlpha = 1; }
  });
  const lx = x + r.w / 2, ly = y - 8, up = done * 5; // padlock on top; its shackle lifts when solved
  ctx.strokeStyle = INK; ctx.lineWidth = 5.4; ctx.beginPath(); ctx.arc(lx + up * 0.6, ly - 4 - up, 5, Math.PI, 0); ctx.lineTo(lx + 5 + up * 0.6, ly - up); ctx.stroke(); ctx.strokeStyle = '#d6dbe4'; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.fillStyle = INK; rr(ctx, lx - 10, ly - 5, 20, 15, 4); ctx.fill(); ctx.fillStyle = rim; rr(ctx, lx - 8.4, ly - 3.4, 16.8, 11.8, 3); ctx.fill(); if (ci) { ctx.fillStyle = INK; symbol(ctx, ci.sym, lx, ly + 2.6, 4.4); } // the padlock carries the channel it opens
}

// ---------- private sight ----------
export function drawPrivateMark(ctx, sp, who, x, y) { whoIcon(ctx, sp, who, x, y, 6); }
export function drawShimmer(ctx, x, y, w, h, t) { // the partner stands on something this player cannot see
  ctx.save(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.globalAlpha = 0.24 + 0.1 * Math.sin(t * 5); ctx.setLineDash([6, 10]); ctx.lineDashOffset = -t * 26; rr(ctx, x + 1, y + 1, w - 2, h - 2, 4); ctx.stroke(); ctx.restore(); glow(ctx, x + w / 2, y + 2, Math.min(60, w * 0.6), '#dfe9ff', 0.16 + 0.05 * Math.sin(t * 5));
}
