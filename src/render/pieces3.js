// Chapter 3 aids: text on the wall and lines between a switch and what it works. Drawing only.
import { TILE as T } from '../const.js';
import { TAU, clamp, rr } from './util.js';

const INK = '#1b1720', FONT = '700 15px system-ui,-apple-system,"Segoe UI",sans-serif', LH = 17.6, PAD = 5.6;
let ruler = null;
function wrap(text, w) { // greedy, by measured width
  ruler ||= document.createElement('canvas').getContext('2d'); ruler.font = FONT; const lines = []; let cur = '';
  for (const word of String(text).split(/\s+/)) { const next = cur ? cur + ' ' + word : word; if (cur && ruler.measureText(next).width > w) { lines.push(cur); cur = word; } else cur = next; }
  if (cur) lines.push(cur); return { lines, w: Math.max(...lines.map((l) => ruler.measureText(l).width)) };
}
export const noteBox = (d) => { const q = wrap(d.text, d.w * T - PAD * 3); return { lines: q.lines, w: Math.ceil(q.w + PAD * 3), h: q.lines.length * LH + PAD * 2 }; };
export function drawNote(ctx, sp, d, box) { // a dark slate, so it can be read on every wall
  const { lines, w, h } = box;
  sp.draw(ctx, `note${d.px},${d.py}`, d.px, d.py, w, h, (c) => {
    c.fillStyle = 'rgba(17,13,22,.78)'; rr(c, 0.5, 0.5, w - 1, h - 1, 6); c.fill(); c.strokeStyle = 'rgba(255,238,206,.35)'; c.lineWidth = 1.2; c.stroke();
    c.fillStyle = '#fff1d6'; c.font = FONT; c.textAlign = 'left'; c.textBaseline = 'middle'; lines.forEach((l, i) => c.fillText(l, PAD * 1.5, PAD + LH * (i + 0.5) + 0.5));
  });
}

// ---------- links ----------
const SRC = { button: 1, lever: 1, receiver: 1, code: 1 };
export function findLinks(L, hidden) { // one entry per pair
  const out = [];
  L.ents.forEach((a, i) => { if (!SRC[a.type] || hidden(a)) return;
    (a.chs || []).forEach((ch) => L.ents.forEach((b, j) => { if (SRC[b.type] || !b.chs || hidden(b) || !b.chs.includes(ch) || out.some((o) => o.a === i && o.b === j)) return; out.push({ a: i, b: j, k: 0, hot: 0, on: null }); })); });
  return out;
}
export function linkEnd(d, e) { // the point a line starts or ends at
  const x = e.x ?? d.px, y = e.y ?? d.py;
  if (d.type === 'button') return [d.px + 16, d.py + 27];
  if (d.type === 'freeze') return [d.px + (d.w * T) / 2, d.py + 14];
  if (d.type === 'portal') return [d.px + 16, d.py + 32];
  if (d.type === 'fan') return d.dir === 'left' ? [d.px + d.pw - 10, d.py + d.ph / 2] : d.dir === 'right' ? [d.px + 10, d.py + d.ph / 2] : [d.px + d.pw / 2, d.py + d.ph - 10];
  return [x + (d.pw || T) / 2, y + (d.ph || T) / 2];
}
export function drawLink(ctx, p, q, col, k, on, t) {
  const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy); if (len < 30) return;
  ctx.save(); ctx.lineCap = 'round'; ctx.globalAlpha = clamp(k, 0, 1) * (on ? 0.95 : 0.7);
  ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.setLineDash([7, 10]); ctx.lineDashOffset = -(t * (on ? 46 : 16)) % 17; // runs from the switch to what it works
  ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 2.8; ctx.stroke(); ctx.setLineDash([]);
  ctx.beginPath(); ctx.arc(q[0], q[1], 9 + Math.sin(t * 5) * 1.2, 0, TAU); ctx.strokeStyle = INK; ctx.lineWidth = 5.5; ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 2.8; ctx.stroke();
  ctx.restore();
}
