// Static layers: the back wall (opaque) and the stone tiles (transparent), baked once per level and size.
import { TILE as T, COLS, ROWS, WORLD_W as W, WORLD_H as H } from '../const.js';
import { TAU, clamp, hash, mix, lighten, darken, rgba, makeCanvas, rr, starPath } from './util.js';

const SOLID = '#ILWG<>';
export const isPool = (ch) => ch === 'L' || ch === 'W' || ch === 'G';

export function gridOf(L) {
  const at = (c, r) => (c < 0 || r < 0 || c >= COLS || r >= ROWS ? '#' : L.tiles[r][c]);
  const solid = (c, r) => SOLID.includes(at(c, r));
  const slope = (c, r) => at(c, r) === '/' || at(c, r) === '\\';
  return { at, solid, slope, open: (c, r) => !solid(c, r) && !slope(c, r) };
}
export function runsOf(L, test) { // horizontal runs of equal tiles
  const out = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const ch = L.tiles[r][c];
    if (!test(ch)) continue;
    let n = 1;
    while (c + n < COLS && L.tiles[r][c + n] === ch) n++;
    out.push({ ch, c, r, n, x: c * T, y: r * T, w: n * T });
    c += n - 1;
  }
  return out;
}

// ---------- lamps ----------
export function placeLamps(L, g) {
  const busy = [];
  for (const e of L.ents) busy.push([e.x, e.y, e.w || 1, e.h || 1]);
  for (const d of L.doors) if (d) busy.push([d.x / T - 0.5, d.y / T - 1, d.w / T + 1, d.h / T + 1]);
  for (const m of L.gems) busy.push([Math.floor(m.x / T), Math.floor(m.y / T), 1, 1]);
  const cand = [];
  for (let r = 2; r < ROWS - 2; r++) for (let c = 2; c < COLS - 2; c++) {
    let ok = true;
    for (let a = -1; a <= 1 && ok; a++) for (let b = -1; b <= 1; b++) if (!g.open(c + a, r + b)) { ok = false; break; }
    if (ok && busy.some(([x, y, w, h]) => c >= x - 1 && c <= x + w && r >= y - 1 && r <= y + h)) ok = false;
    if (ok) cand.push({ c, r, k: hash(c, r, 7) });
  }
  cand.sort((a, b) => a.k - b.k);
  const out = [];
  for (const p of cand) {
    if (out.every((q) => Math.abs(q.c - p.c) + Math.abs(q.r - p.r) * 1.4 > 8)) out.push({ c: p.c, r: p.r, x: (p.c + 0.5) * T, y: (p.r + 0.5) * T, k: p.k });
    if (out.length >= 8) break;
  }
  return out;
}
function lampFixture(c, th, l) {
  const { x, y } = l;
  c.save(); c.translate(x, y);
  if (th.lamp === 'torch') {
    c.fillStyle = darken(th.stoneLo, 0.35); rr(c, -5, 6, 10, 14, 3); c.fill();
    c.fillStyle = '#6b4526'; c.beginPath(); c.moveTo(-3, 16); c.lineTo(3, 16); c.lineTo(5, -4); c.lineTo(-5, -4); c.fill();
    c.fillStyle = '#c79347'; c.fillRect(-7, -6, 14, 4); c.fillRect(-5, 6, 10, 2.5);
  } else if (th.lamp === 'lantern') {
    c.strokeStyle = darken(th.stoneLo, 0.3); c.lineWidth = 2; c.beginPath(); c.moveTo(0, -30); c.lineTo(0, -11); c.stroke();
    c.fillStyle = '#4b3a2a'; c.fillRect(-9, -12, 18, 4); c.fillRect(-9, 10, 18, 4);
    c.fillStyle = '#ffdf9c'; rr(c, -7, -8, 14, 18, 3); c.fill();
    c.strokeStyle = '#4b3a2a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-2.5, -8); c.lineTo(-2.5, 10); c.moveTo(2.5, -8); c.lineTo(2.5, 10); c.stroke();
  } else if (th.lamp === 'sun') {
    c.fillStyle = '#8a6420'; starPath(c, 0, 0, 17, 12, 0.72); c.fill();
    c.fillStyle = '#f4cf6a'; starPath(c, 0, 0, 14.5, 12, 0.72); c.fill();
    c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(0, 0, 7.5, 0, TAU); c.fill();
    c.strokeStyle = '#b98a2e'; c.lineWidth = 1.2; c.stroke();
  } else if (th.lamp === 'mushroom') {
    c.fillStyle = '#cfc7a4'; c.fillRect(-2, 0, 5, 14); c.fillRect(7, 6, 3, 9); c.fillRect(-10, 7, 3, 7);
    c.fillStyle = '#49c9a4'; c.beginPath(); c.arc(0, 2, 11, Math.PI, 0); c.fill();
    c.beginPath(); c.arc(8.5, 8, 6, Math.PI, 0); c.fill(); c.beginPath(); c.arc(-8.5, 9, 5, Math.PI, 0); c.fill();
    c.fillStyle = '#c9ffec'; for (const [a, b, q] of [[-4, -3, 1.8], [3, -5, 1.5], [6, -1, 1.2], [9, 5, 1.2]]) { c.beginPath(); c.arc(a, b, q, 0, TAU); c.fill(); }
    c.fillStyle = darken(th.stoneLo, 0.3); rr(c, -14, 13, 28, 5, 2); c.fill();
  } else {
    crystalCluster(c, 0, 12, 1.15, th.lampColor, 3);
    c.fillStyle = darken(th.stoneLo, 0.3); rr(c, -13, 10, 26, 6, 3); c.fill();
  }
  c.restore();
}
function shard(c, x, y, w, h, tilt, col) {
  c.save(); c.translate(x, y); c.rotate(tilt);
  c.fillStyle = mix(col, '#20103a', 0.25); c.beginPath(); c.moveTo(-w, 0); c.lineTo(-w, -h * 0.65); c.lineTo(0, -h); c.lineTo(w, -h * 0.65); c.lineTo(w, 0); c.fill();
  c.fillStyle = lighten(col, 0.45); c.beginPath(); c.moveTo(-w, 0); c.lineTo(-w, -h * 0.65); c.lineTo(0, -h); c.lineTo(-w * 0.15, -h * 0.6); c.lineTo(-w * 0.15, 0); c.fill();
  c.restore();
}
function crystalCluster(c, x, y, s, col, n = 3) {
  shard(c, x - 6 * s, y, 3 * s, 14 * s, -0.45, col);
  if (n > 2) shard(c, x + 6 * s, y, 3 * s, 16 * s, 0.4, col);
  shard(c, x, y, 4 * s, 24 * s, -0.04, col);
}

// ---------- back wall ----------
function drawWall(c, th, L, g, lamps) {
  const gr = c.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, th.wallTop); gr.addColorStop(1, th.wallBot);
  c.fillStyle = gr; c.fillRect(0, 0, W, H);
  // big worn blocks
  const bh = 44, bw = 88;
  for (let r = 0; r * bh < H; r++) for (let i = -1; i * bw < W; i++) {
    const x = i * bw + (r & 1 ? bw / 2 : 0), y = r * bh, k = hash(i, r, 3);
    c.globalAlpha = 0.05 + k * 0.1; c.fillStyle = k > 0.5 ? th.wallHi : th.wallLine; c.fillRect(x, y, bw, bh);
    c.globalAlpha = 0.5; c.fillStyle = th.wallLine; c.fillRect(x, y, bw, 1.5); c.fillRect(x, y, 1.5, bh);
    c.globalAlpha = 0.13; c.fillStyle = th.wallHi; c.fillRect(x + 2, y + 2, bw - 3, 1.2); c.fillRect(x + 2, y + 2, 1.2, bh - 3);
    if (k > 0.82) { // hairline crack
      c.globalAlpha = 0.45; c.strokeStyle = th.wallLine; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x + 20, y + 2);
      c.lineTo(x + 28, y + 14); c.lineTo(x + 24, y + 24); c.lineTo(x + 36, y + 38); c.stroke();
    }
  }
  c.globalAlpha = 1;
  // recessed arches between pillars
  const step = 192;
  for (let i = 0; i < 6; i++) {
    const cx = i * step + step / 2;
    for (const [top, h] of [[70, 250], [400, 260]]) {
      c.fillStyle = rgba(th.wallLine, 0.42); c.beginPath(); c.moveTo(cx - 44, top + h); c.lineTo(cx - 44, top + 44); c.arc(cx, top + 44, 44, Math.PI, 0); c.lineTo(cx + 44, top + h); c.fill();
      c.strokeStyle = rgba(th.wallHi, 0.22); c.lineWidth = 3; c.stroke();
      emblem(c, th, cx, top + 86, 21, rgba(th.wallHi, 0.24));
    }
  }
  for (let i = 0; i <= 6; i++) { // pillars
    const x = clamp(i * step, 14, W - 14), w = 30;
    const pg = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    pg.addColorStop(0, darken(th.pillar, 0.4)); pg.addColorStop(0.35, th.pillar); pg.addColorStop(1, darken(th.pillar, 0.55));
    c.fillStyle = pg; c.fillRect(x - w / 2, 0, w, H);
    c.fillStyle = rgba(th.wallLine, 0.45); for (const q of [-7, 0, 7]) c.fillRect(x + q - 1, 0, 2, H);
    for (const y of [40, 346, 664]) {
      c.fillStyle = darken(th.pillar, 0.15); rr(c, x - w / 2 - 6, y, w + 12, 16, 3); c.fill();
      c.fillStyle = rgba(th.wallHi, 0.4); c.fillRect(x - w / 2 - 4, y + 1, w + 8, 2);
    }
  }
  wallDressing(c, th);
  // soft contact shadow of the masonry onto the wall
  c.save(); c.shadowColor = 'rgba(0,0,0,.75)'; c.shadowBlur = 20 * c.getTransform().a; c.shadowOffsetY = 5 * c.getTransform().a; c.fillStyle = '#000';
  c.beginPath();
  for (let r = 0; r < ROWS; r++) for (let q = 0; q < COLS; q++) if (g.solid(q, r)) c.rect(q * T, r * T, T, T);
  c.fill(); c.restore();
  for (let r = 0; r < ROWS - 1; r++) for (let q = 0; q < COLS; q++) if (g.solid(q, r) && g.open(q, r + 1)) hangDeco(c, th, q * T, (r + 1) * T, q * 40 + r); // on the wall layer: never covers gates or doors
  for (const l of lamps) {
    const lg = c.createRadialGradient(l.x, l.y, 4, l.x, l.y, 130);
    lg.addColorStop(0, rgba(th.lampColor, 0.26)); lg.addColorStop(0.4, rgba(th.lampColor, 0.1)); lg.addColorStop(1, rgba(th.lampColor, 0));
    c.fillStyle = lg; c.fillRect(l.x - 130, l.y - 130, 260, 260);
    c.globalAlpha = th.lamp === 'sun' || th.lamp === 'crystal' ? 0.5 : 0.9; lampFixture(c, th, l); c.globalAlpha = 1; // dimmer than any collectible
  }
}
function emblem(c, th, x, y, r, col) { // carved motif, unique to each theme
  c.save(); c.translate(x, y); c.strokeStyle = c.fillStyle = col; c.lineWidth = r * 0.14; c.lineCap = 'round'; c.beginPath();
  switch (th.glyph) {
    case 'spiral': for (let a = 0; a < 15; a += 0.3) c.lineTo(Math.cos(a) * r * a / 15, Math.sin(a) * r * a / 15); c.stroke(); break;
    case 'flake': for (let i = 0; i < 6; i++) { c.save(); c.rotate(i * TAU / 6); c.moveTo(0, 0); c.lineTo(0, -r); c.moveTo(-r * 0.25, -r * 0.85); c.lineTo(0, -r * 0.58); c.lineTo(r * 0.25, -r * 0.85); c.restore(); } c.stroke(); break;
    case 'sun': c.arc(0, 0, r * 0.45, 0, TAU); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; c.moveTo(Math.cos(a) * r * 0.65, Math.sin(a) * r * 0.65); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.stroke(); break;
    case 'swirl': for (let i = -1; i <= 1; i++) { c.moveTo(-r, i * r * 0.5); c.bezierCurveTo(-r * 0.3, i * r * 0.5 - r * 0.45, r * 0.2, i * r * 0.5 + r * 0.45, r, i * r * 0.5); } c.stroke(); break;
    case 'gem': c.moveTo(-r * 0.8, -r * 0.3); c.lineTo(-r * 0.4, -r * 0.8); c.lineTo(r * 0.4, -r * 0.8); c.lineTo(r * 0.8, -r * 0.3); c.lineTo(0, r * 0.9); c.closePath(); c.moveTo(-r * 0.8, -r * 0.3); c.lineTo(r * 0.8, -r * 0.3); c.stroke(); break;
    default: c.moveTo(0, r); c.quadraticCurveTo(-r, 0, 0, -r); c.quadraticCurveTo(r, 0, 0, r); c.moveTo(0, r); c.lineTo(0, -r * 0.5); c.stroke();
  }
  c.restore();
}
function wallDressing(c, th) {
  if (th.lamp === 'sun') { // light shafts
    for (let i = 0; i < 5; i++) {
      const x = 90 + i * 235, g = c.createLinearGradient(x, 0, x - 120, H);
      g.addColorStop(0, 'rgba(255,232,160,.17)'); g.addColorStop(1, 'rgba(255,232,160,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(x - 24, 0); c.lineTo(x + 34, 0); c.lineTo(x - 90, H); c.lineTo(x - 220, H); c.fill();
    }
  }
  if (th.deco === 'grass') for (let i = 0; i < 6; i++) { // hanging cloth strips
    const x = i * 192 + 96, y = 40 + (i % 2) * 26, col = i % 2 ? '#3f7470' : '#5d6b52';
    c.fillStyle = rgba(col, 0.55); c.beginPath(); c.moveTo(x - 20, y); c.lineTo(x + 20, y); c.quadraticCurveTo(x + 27, y + 60, x + 17, y + 116); c.lineTo(x, y + 98); c.lineTo(x - 21, y + 116); c.quadraticCurveTo(x - 13, y + 60, x - 20, y); c.fill();
  }
  if (th.deco === 'vine' || th.deco === 'moss') for (let i = 0; i < (th.deco === 'vine' ? 22 : 9); i++) {
    const x = hash(i, 1, 5) * W, len = 70 + hash(i, 2, 5) * (th.deco === 'vine' ? 300 : 130), y0 = hash(i, 3, 5) > 0.6 ? 350 : 0;
    c.strokeStyle = rgba(th.underLo, 0.5); c.lineWidth = 2.5; c.beginPath(); c.moveTo(x, y0);
    for (let y = 0; y < len; y += 8) c.lineTo(x + Math.sin(y * 0.05 + i) * 7, y0 + y);
    c.stroke(); c.fillStyle = rgba(th.under, 0.33);
    for (let y = 10; y < len; y += 13) { const s = (y / 13) & 1 ? 1 : -1; c.beginPath(); c.ellipse(x + Math.sin(y * 0.05 + i) * 7 + s * 6, y0 + y, 6, 3, s * 0.6, 0, TAU); c.fill(); }
  }
  if (th.deco === 'crystal' || th.deco === 'icicle') {
    c.globalAlpha = 0.3;
    for (let i = 0; i < 12; i++) crystalCluster(c, hash(i, 4, 5) * W, 120 + hash(i, 5, 5) * 560, 1.4 + hash(i, 6, 5) * 1.8, i % 3 ? th.wallHi : th.lampColor, 3);
    c.globalAlpha = 1;
  }
}

// ---------- stone ----------
let grain;
function grainCanvas() {
  if (grain) return grain;
  grain = makeCanvas(160, 160);
  const c = grain.getContext('2d'), im = c.createImageData(160, 160);
  for (let i = 0; i < 25600; i++) {
    const v = hash(i % 160, (i / 160) | 0, 11), coarse = hash((i % 160) >> 2, ((i / 160) | 0) >> 2, 12);
    const d = v * 0.6 + coarse * 0.4 > 0.5;
    im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = d ? 255 : 0;
    im.data[i * 4 + 3] = Math.abs(v * 0.6 + coarse * 0.4 - 0.5) * 70;
  }
  c.putImageData(im, 0, 0);
  return grain;
}
function block(c, th, x, y, w, h, k) {
  const base = mix(th.stone, th.stoneAlt, k), f = (k - 0.5) * 0.16;
  c.fillStyle = f > 0 ? lighten(base, f) : darken(base, -f); c.fillRect(x, y, w, h);
  c.fillStyle = rgba(th.stoneHi, 0.55); c.fillRect(x + 1.5, y + 1.5, w - 3, 2); c.fillRect(x + 1.5, y + 1.5, 2, h - 3);
  c.fillStyle = rgba(th.stoneLo, 0.6); c.fillRect(x + 1.5, y + h - 3.5, w - 3, 2); c.fillRect(x + w - 3.5, y + 1.5, 2, h - 3);
  c.strokeStyle = th.joint; c.lineWidth = 1.5; c.strokeRect(x + 0.25, y + 0.25, w - 0.5, h - 0.5);
}
function drawStone(c, th, L, g) {
  for (let r = 0; r < ROWS; r++) for (let q = 0; q < COLS;) {
    if (!g.solid(q, r)) { q++; continue; }
    let n = 1; const want = 1 + Math.floor(hash(q, r, 21) * 3);
    while (n < want && q + n < COLS && g.solid(q + n, r)) n++;
    const k = hash(q, r, 22), x = q * T, y = r * T;
    if (n === 1 && k > 0.6) { block(c, th, x, y, T, T / 2, k); block(c, th, x, y + T / 2, T, T / 2, 1 - k); } else block(c, th, x, y, n * T, T, k);
    if (n === 2 && k > 0.72) emblem(c, th, x + T, y + T / 2, 8.5, rgba(th.stoneLo, 0.6));
    if (k < 0.2) { // chips and cracks
      c.strokeStyle = rgba(th.stoneLo, 0.75); c.lineWidth = 1.2; c.beginPath(); c.moveTo(x + 8, y + 3); c.lineTo(x + 13, y + 11); c.lineTo(x + 10, y + 17); c.lineTo(x + 18, y + 26); c.stroke();
    }
    q += n;
  }
  for (let r = 0; r < ROWS; r++) for (let q = 0; q < COLS; q++) if (g.slope(q, r)) {
    const up = g.at(q, r) === '/', x = q * T, y = r * T;
    c.save(); c.beginPath();
    if (up) { c.moveTo(x, y + T); c.lineTo(x + T, y); c.lineTo(x + T, y + T + 1); c.lineTo(x, y + T + 1); } else { c.moveTo(x, y); c.lineTo(x + T, y + T); c.lineTo(x + T, y + T + 1); c.lineTo(x, y + T + 1); }
    c.clip(); block(c, th, x, y, T, T, hash(q, r, 22)); c.restore();
  }
}
function depthShade(c, g) { // interior masonry sinks into shade so edges read first
  const dist = Array.from({ length: ROWS }, (_, r) => Array.from({ length: COLS }, (_, q) => (g.solid(q, r) ? 9 : 0)));
  for (let pass = 0; pass < 4; pass++) for (let r = 0; r < ROWS; r++) for (let q = 0; q < COLS; q++) {
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const v = dist[r + a]?.[q + b]; if (v !== undefined && v + 1 < dist[r][q]) dist[r][q] = v + 1; }
  }
  const m = makeCanvas(COLS, ROWS), mc = m.getContext('2d');
  for (let r = 0; r < ROWS; r++) for (let q = 0; q < COLS; q++) { mc.fillStyle = `rgba(0,0,0,${clamp((dist[r][q] - 1) * 0.24, 0, 0.6)})`; mc.fillRect(q, r, 1, 1); }
  c.save(); c.globalCompositeOperation = 'source-atop'; c.imageSmoothingEnabled = true; c.drawImage(m, 0, 0, W, H); c.restore();
}
function capEdge(c, th, x, y, w, seed) { // bright walkable lip with an organic underside
  c.fillStyle = th.underLo; c.beginPath(); c.moveTo(x, y + 4);
  const n = Math.round(w / 8);
  for (let i = 0; i < n; i++) { const d = 8 + hash(seed, i, 31) * (th.deco === 'gold' ? 0 : 7); c.quadraticCurveTo(x + i * 8 + 4, y + d + 5, x + i * 8 + 8, y + 7); }
  c.lineTo(x + w, y + 4); c.fill();
  c.fillStyle = th.under; c.beginPath(); c.moveTo(x, y + 3);
  for (let i = 0; i < n; i++) { const d = 6 + hash(seed, i, 31) * (th.deco === 'gold' ? 0 : 6); c.quadraticCurveTo(x + i * 8 + 4, y + d + 2.5, x + i * 8 + 8, y + 5); }
  c.lineTo(x + w, y + 3); c.fill();
  c.fillStyle = th.cap; c.fillRect(x, y, w, 5); c.fillStyle = th.capHi; c.fillRect(x, y, w, 1.8);
}
function drawEdges(c, th, L, g) {
  const plain = (q, r) => g.at(q, r) === '#';
  for (let r = 0; r < ROWS; r++) for (let q = 0; q < COLS; q++) {
    if (!g.solid(q, r)) continue;
    const x = q * T, y = r * T, seed = q * 40 + r;
    if (g.open(q - 1, r)) { c.fillStyle = rgba(th.stoneHi, 0.85); c.fillRect(x, y, 2.5, T); }
    if (g.open(q + 1, r)) { c.fillStyle = rgba(th.stoneLo, 0.9); c.fillRect(x + T - 2.5, y, 2.5, T); }
    if (r < ROWS - 1 && g.open(q, r + 1)) {
      c.fillStyle = th.stoneLo; c.fillRect(x, y + T - 4, T, 4); c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(x, y + T - 1.5, T, 1.5);
    }
    if (r > 0 && g.open(q, r - 1) && plain(q, r)) capEdge(c, th, x, y, T, seed);
  }
  for (let r = 0; r < ROWS; r++) for (let q = 0; q < COLS; q++) if (g.slope(q, r)) {
    const x = q * T, y = r * T, len = T * Math.SQRT2;
    c.save();
    if (g.at(q, r) === '/') { c.translate(x, y + T); c.rotate(-Math.PI / 4); } else { c.translate(x, y); c.rotate(Math.PI / 4); }
    c.beginPath(); c.rect(-1, 0, len + 2, 22); c.clip(); capEdge(c, th, -1, 0, 48, q * 40 + r); c.restore();
  }
  for (let r = 1; r < ROWS; r++) for (let q = 0; q < COLS; q++) if (plain(q, r) && g.open(q, r - 1)) topDeco(c, th, q * T, r * T, q * 40 + r);
}
function hangDeco(c, th, x, y, seed) {
  const k = hash(seed, 1, 41);
  if (th.deco === 'icicle' && k > 0.62) for (let i = 0; i < 4; i++) {
    const h = 5 + hash(seed, i, 42) * 13, px = x + 4 + i * 8;
    c.fillStyle = 'rgba(150,200,226,.6)'; c.beginPath(); c.moveTo(px - 3, y - 1); c.lineTo(px + 3, y - 1); c.lineTo(px, y + h); c.fill();
    c.fillStyle = 'rgba(235,248,255,.5)'; c.fillRect(px - 1.6, y - 1, 1.2, h * 0.55);
  } else if ((th.deco === 'vine' && k > 0.35) || (th.deco === 'moss' && k > 0.72)) {
    const len = 10 + hash(seed, 2, 42) * 22, px = x + 6 + hash(seed, 3, 42) * 20;
    c.strokeStyle = th.underLo; c.lineWidth = 2; c.beginPath(); c.moveTo(px, y - 3); c.quadraticCurveTo(px + 4, y + len / 2, px - 1, y + len); c.stroke();
    c.fillStyle = th.under; for (let i = 0; i < len; i += 7) { c.beginPath(); c.ellipse(px + (i % 2 ? 4 : -2), y + i, 4, 2.2, i % 2 ? 0.5 : -0.5, 0, TAU); c.fill(); }
  } else if (th.deco === 'crystal' && k > 0.7) {
    c.save(); c.translate(x + 16, y - 2); c.scale(1, -1); crystalCluster(c, 0, 0, 0.6, th.under, 3); c.restore();
  } else if (th.deco === 'gold') { c.fillStyle = th.underLo; c.fillRect(x, y - 6, T, 2); }
}
function topDeco(c, th, x, y, seed) { // stays within 6 units of the surface so it never hides anything
  const k = hash(seed, 5, 51);
  if ((th.deco === 'vine' || th.deco === 'grass') && k > 0.3) {
    c.strokeStyle = th.under; c.lineWidth = 1.6; c.beginPath();
    for (let i = 0; i < 5; i++) { const px = x + hash(seed, i, 52) * T; c.moveTo(px, y + 1); c.quadraticCurveTo(px, y - 3, px + (hash(seed, i, 53) - 0.4) * 6, y - 3 - hash(seed, i, 54) * 3.5); }
    c.stroke();
  } else if (th.deco === 'moss' && k > 0.72) { c.fillStyle = th.under; c.beginPath(); c.ellipse(x + 8 + k * 14, y + 1.5, 9, 3, 0, 0, TAU); c.fill(); }
  else if (th.deco === 'icicle' && k > 0.6) { c.fillStyle = th.capHi; c.beginPath(); c.ellipse(x + 16, y + 2, 13, 3.5, 0, Math.PI, 0); c.fill(); }
}
function roundCorners(c, g) {
  c.save(); c.globalCompositeOperation = 'destination-out'; const q0 = 5;
  for (let r = 0; r < ROWS; r++) for (let q = 0; q < COLS; q++) if (g.solid(q, r)) for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    if (!g.open(q + a, r) || !g.open(q, r + b)) continue;
    const x = q * T + (a > 0 ? T : 0), y = r * T + (b > 0 ? T : 0);
    c.beginPath(); c.moveTo(x, y); c.lineTo(x - a * q0, y); c.quadraticCurveTo(x, y, x, y - b * q0); c.fill();
  }
  c.restore();
}
function specialTiles(c, th, L) {
  for (const run of runsOf(L, (ch) => ch === 'I')) {
    const { x, y, w } = run, gr = c.createLinearGradient(0, y, 0, y + T);
    gr.addColorStop(0, '#e9fdff'); gr.addColorStop(0.2, '#8fe3fb'); gr.addColorStop(1, '#3a8fc4');
    c.fillStyle = gr; rr(c, x, y, w, T, 5); c.fill();
    c.save(); c.clip(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3;
    for (let i = -1; i < run.n * 2; i++) { c.lineWidth = i % 2 ? 1.5 : 4; c.beginPath(); c.moveTo(x + i * 16 + 20, y); c.lineTo(x + i * 16, y + T); c.stroke(); }
    c.restore(); c.fillStyle = '#fff'; c.fillRect(x + 2, y, w - 4, 3); c.strokeStyle = '#24648f'; c.lineWidth = 1.5; rr(c, x + 0.75, y + 0.75, w - 1.5, T - 1.5, 5); c.stroke();
  }
  for (const { x, y, w, n } of runsOf(L, (ch) => ch === '<' || ch === '>')) {
    c.fillStyle = '#23262e'; rr(c, x, y, w, 20, 9); c.fill(); c.strokeStyle = '#c4ccd8'; c.lineWidth = 2; rr(c, x + 1, y + 1, w - 2, 18, 8); c.stroke();
    c.fillStyle = '#6c7482'; for (let i = 0; i < n * 2; i++) { c.beginPath(); c.arc(x + 8 + i * 16, y + 24, 4.5, 0, TAU); c.fill(); }
  }
  for (const { x, y, w, ch } of runsOf(L, isPool)) { // empty stone basins, the liquid is animated on top
    c.fillStyle = darken(th.stoneLo, 0.35); basinPath(c, x, y, w); c.fill();
    c.strokeStyle = ch === 'G' ? '#2b2433' : th.stoneLo; c.lineWidth = 3; c.stroke();
    c.fillStyle = th.cap; for (const px of [x - 2, x + w - 4]) { rr(c, px, y, 6, 9, 2); c.fill(); }
  }
}
export function basinPath(c, x, y, w) {
  c.beginPath(); c.moveTo(x + 2, y); c.lineTo(x + 2, y + 17); c.quadraticCurveTo(x + 2, y + 29, x + 14, y + 29);
  c.lineTo(x + w - 14, y + 29); c.quadraticCurveTo(x + w - 2, y + 29, x + w - 2, y + 17); c.lineTo(x + w - 2, y);
}

// extra(ctx) lets the caller bake things (door frames, mover tracks) into the wall layer
export function bakeLayers(L, th, S, lamps, extra) {
  const g = gridOf(L), back = makeCanvas(W * S, H * S), front = makeCanvas(W * S, H * S);
  const b = back.getContext('2d', { alpha: false }), f = front.getContext('2d');
  b.setTransform(S, 0, 0, S, 0, 0); f.setTransform(S, 0, 0, S, 0, 0);
  drawWall(b, th, L, g, lamps); extra?.(b);
  drawStone(f, th, L, g);
  f.save(); f.globalCompositeOperation = 'source-atop'; f.fillStyle = f.createPattern(grainCanvas(), 'repeat'); f.fillRect(0, 0, W, H); f.restore();
  depthShade(f, g); drawEdges(f, th, L, g); roundCorners(f, g); specialTiles(f, th, L);
  for (const [c, a, op] of [[b, 0.5, 'source-over'], [f, 0.3, 'source-atop']]) { // vignette
    const v = c.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, W * 0.62);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${a})`);
    c.globalCompositeOperation = op; c.fillStyle = v; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over';
  }
  return { back, front };
}
