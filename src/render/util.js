// Small drawing helpers shared by the renderer files.
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;

export function hash(x, y = 0, k = 0) { // stable 0..1 noise for decoration
  let h = (x * 374761393 + y * 668265263 + k * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

let probe;
const rgbCache = new Map();
export function rgb(c) {
  let v = rgbCache.get(c);
  if (v) return v;
  let s = c;
  if (!/^#[0-9a-f]{6}$/i.test(s)) { // let the canvas parse any other CSS colour
    probe ||= document.createElement('canvas').getContext('2d');
    probe.fillStyle = '#ffffff'; probe.fillStyle = String(c); s = probe.fillStyle;
  }
  v = s[0] === '#' ? [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)) : (s.match(/[\d.]+/g) || [255, 255, 255]).slice(0, 3).map(Number);
  rgbCache.set(c, v);
  return v;
}
const mixCache = new Map();
export function mix(a, b, t) {
  const key = a + b + t;
  let v = mixCache.get(key);
  if (!v) {
    const p = rgb(a), q = rgb(b);
    v = '#' + p.map((n, i) => Math.round(lerp(n, q[i], t)).toString(16).padStart(2, '0')).join('');
    mixCache.set(key, v);
  }
  return v;
}
export const lighten = (c, t) => mix(c, '#ffffff', t);
export const darken = (c, t) => mix(c, '#000000', t);
export function rgba(c, a) { const v = rgb(c); return `rgba(${v[0] | 0},${v[1] | 0},${v[2] | 0},${a})`; }

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
  return c;
}

export function rr(ctx, x, y, w, h, r) { // rounded rect path
  w = Math.max(0, w); h = Math.max(0, h); r = Math.max(0, Math.min(r, w / 2, h / 2)); // very thin movers must not throw
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export function flamePath(ctx, x, y, r) { // teardrop with a licking tip
  ctx.beginPath();
  ctx.moveTo(x + r * 0.15, y - r * 1.15);
  ctx.bezierCurveTo(x + r * 0.35, y - r * 0.5, x + r * 0.95, y - r * 0.2, x + r * 0.8, y + r * 0.42);
  ctx.bezierCurveTo(x + r * 0.65, y + r * 1.1, x - r * 0.65, y + r * 1.1, x - r * 0.8, y + r * 0.42);
  ctx.bezierCurveTo(x - r * 0.9, y - r * 0.1, x - r * 0.55, y - r * 0.3, x - r * 0.5, y - r * 0.72);
  ctx.bezierCurveTo(x - r * 0.2, y - r * 0.5, x - r * 0.15, y - r * 0.35, x - r * 0.12, y - r * 0.2);
  ctx.bezierCurveTo(x + r * 0.1, y - r * 0.5, x + r * 0.2, y - r * 0.8, x + r * 0.15, y - r * 1.15);
  ctx.closePath();
}
export function dropPath(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y - r * 1.15);
  ctx.bezierCurveTo(x + r * 0.35, y - r * 0.55, x + r * 0.85, y - r * 0.1, x + r * 0.8, y + r * 0.35);
  ctx.arc(x, y + r * 0.25, r * 0.8, 0.1, Math.PI - 0.1);
  ctx.bezierCurveTo(x - r * 0.85, y - r * 0.1, x - r * 0.35, y - r * 0.55, x, y - r * 1.15);
  ctx.closePath();
}
export function heartPath(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y + r * 0.95);
  ctx.bezierCurveTo(x - r * 1.6, y - r * 0.1, x - r * 0.9, y - r * 1.25, x, y - r * 0.45);
  ctx.bezierCurveTo(x + r * 0.9, y - r * 1.25, x + r * 1.6, y - r * 0.1, x, y + r * 0.95);
  ctx.closePath();
}
export function starPath(ctx, x, y, r, n = 5, inner = 0.45, rot = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const q = i & 1 ? r * inner : r, a = rot + (i * Math.PI) / n;
    ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  ctx.closePath();
}
function poly(ctx, x, y, r, n, rot) {
  ctx.beginPath();
  for (let i = 0; i < n; i++) ctx.lineTo(x + Math.cos(rot + (i * TAU) / n) * r, y + Math.sin(rot + (i * TAU) / n) * r);
  ctx.closePath();
}
export function colorDist(a, b) { // perceptual-ish RGB distance (redmean)
  const p = rgb(a), q = rgb(b), m = (p[0] + q[0]) / 2, r = p[0] - q[0], g = p[1] - q[1], u = p[2] - q[2];
  return Math.sqrt((2 + m / 256) * r * r + 4 * g * g + (2 + (255 - m) / 256) * u * u);
}
export const SYMBOLS = 16;
// one of 16 channel symbols, filled with the current fillStyle
export function symbol(ctx, id, x, y, r) {
  const pts = (a) => { ctx.beginPath(); for (let i = 0; i < a.length; i += 2) ctx.lineTo(x + a[i] * r, y + a[i + 1] * r); ctx.closePath(); };
  switch (id % SYMBOLS) {
    case 0: ctx.beginPath(); ctx.arc(x, y, r * 0.82, 0, TAU); break;
    case 1: poly(ctx, x, y + r * 0.15, r * 1.08, 3, -Math.PI / 2); break;
    case 2: ctx.beginPath(); ctx.rect(x - r * 0.75, y - r * 0.75, r * 1.5, r * 1.5); break;
    case 3: poly(ctx, x, y, r * 1.08, 4, 0); break;
    case 4: starPath(ctx, x, y, r * 1.15); break;
    case 5: { const a = r * 0.32, b = r * 0.95; ctx.beginPath(); ctx.rect(x - b, y - a, b * 2, a * 2); ctx.rect(x - a, y - b, a * 2, b * 2); break; }
    case 6: poly(ctx, x, y, r, 6, 0); break;
    case 7: ctx.beginPath(); ctx.arc(x, y, r, 0.9, TAU - 0.9); ctx.arc(x + r * 0.62, y, r * 0.78, TAU - 1.55, 1.55, true); ctx.closePath(); break;
    case 8: ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.arc(x, y, r * 0.5, TAU, 0, true); break; // ring
    case 9: ctx.beginPath(); for (const q of [-0.95, -0.25, 0.45]) ctx.rect(x + q * r, y - r * 0.9, r * 0.45, r * 1.8); break; // bars
    case 10: pts([-0.95, -0.5, -0.5, -0.95, 0, -0.45, 0.5, -0.95, 0.95, -0.5, 0.45, 0, 0.95, 0.5, 0.5, 0.95, 0, 0.45, -0.5, 0.95, -0.95, 0.5, -0.45, 0]); break; // cross
    case 11: pts([-1, 0.15, 0, -0.85, 1, 0.15, 1, 0.8, 0, -0.2, -1, 0.8]); break; // chevron
    case 12: pts([-0.85, -1, 0.85, -1, 0.15, 0, 0.85, 1, -0.85, 1, -0.15, 0]); break; // hourglass
    case 13: { // spiral band
      ctx.beginPath(); for (let a = 0; a <= 9.6; a += 0.4) ctx.lineTo(x + Math.cos(a) * r * (0.1 + a * 0.098), y + Math.sin(a) * r * (0.1 + a * 0.098));
      ctx.lineWidth = r * 0.34; ctx.lineCap = 'round'; ctx.strokeStyle = ctx.fillStyle; ctx.stroke(); return;
    }
    case 14: pts([0.35, -1.05, -0.75, 0.2, -0.05, 0.2, -0.35, 1.05, 0.75, -0.25, 0.05, -0.25]); break; // bolt
    default: ctx.beginPath(); ctx.rect(x - r * 0.9, y - r * 0.9, r * 0.9, r * 0.9); ctx.rect(x, y, r * 0.9, r * 0.9); // checker
  }
  ctx.fill();
}

const glows = new Map();
export function glowSprite(color) {
  let g = glows.get(color);
  if (!g) {
    g = makeCanvas(96, 96);
    const c = g.getContext('2d'), gr = c.createRadialGradient(48, 48, 0, 48, 48, 48);
    gr.addColorStop(0, rgba(color, 0.9)); gr.addColorStop(0.25, rgba(color, 0.42)); gr.addColorStop(0.6, rgba(color, 0.1)); gr.addColorStop(1, rgba(color, 0));
    c.fillStyle = gr; c.fillRect(0, 0, 96, 96);
    glows.set(color, g);
  }
  return g;
}
export function glow(ctx, x, y, r, color, a) { // additive soft light
  if (a <= 0.01) return;
  const oa = ctx.globalAlpha, op = ctx.globalCompositeOperation;
  ctx.globalAlpha = Math.min(1, a); ctx.globalCompositeOperation = 'lighter';
  ctx.drawImage(glowSprite(color), x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = oa; ctx.globalCompositeOperation = op;
}
