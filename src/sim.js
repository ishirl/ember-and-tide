// Deterministic game simulation. Uses only + - * / sqrt floor, so every browser computes identical states.
import { TILE as T, COLS, ROWS, PW, PH, LEFT, RIGHT, UP } from './const.js';

const GRAV = 0.5, MAXFALL = 10, RUN = 3.6, JUMP = 9.2, PUSH = 2, BELT = 1.6, EPS = 0.01, STEPUP = 8, BOX = 30;
const SOLID = { '#': 1, 'I': 1, 'L': 1, 'W': 1, 'G': 1, '<': 1, '>': 1 };
const HAZ = { L: [0, 1], W: [1, 0], G: [1, 1] };
export const DEAD_STEPS = 55;

export function compileLevel(level) {
  const tiles = [], gems = [], spawn = [null, null], doors = [null, null];
  if (level.map.length !== ROWS) throw new Error(`level ${level.id}: ${level.map.length} rows, need ${ROWS}`);
  for (let r = 0; r < ROWS; r++) {
    const line = level.map[r];
    if (line.length !== COLS) throw new Error(`level ${level.id} row ${r}: ${line.length} cols, need ${COLS}`);
    const row = [];
    for (let c = 0; c < COLS; c++) {
      const ch = line[c];
      if (ch === '1' || ch === '2') { spawn[+ch - 1] = { x: c * T + (T - PW) / 2, y: (r + 1) * T - PH }; row.push('.'); }
      else if (ch === '3' || ch === '4') { doors[+ch - 3] = { x: c * T - 6, y: (r - 1) * T, w: 44, h: 64 }; row.push('.'); }
      else if (ch === 'r' || ch === 'b' || ch === 'd') { gems.push({ x: c * T + 16, y: r * T + 16, kind: ch }); row.push('.'); }
      else if (SOLID[ch] || ch === '.' || ch === '/' || ch === '\\') row.push(ch);
      else throw new Error(`level ${level.id}: unknown tile '${ch}' at ${c},${r}`);
    }
    tiles.push(row);
  }
  if (!spawn[0] || !spawn[1] || !doors[0] || !doors[1]) throw new Error(`level ${level.id}: missing spawn or door`);
  const ents = (level.entities || []).map((e) => {
    const o = { ...e, px: e.x * T, py: e.y * T, pw: T, ph: T };
    switch (e.type) {
      case 'platform': o.pw = e.w * T; o.ph = e.h * T; break;
      case 'crumble': o.pw = e.w * T; o.ph = 16; break;
      case 'fan': o.pw = e.w * T; o.ph = e.h * T; break;
      case 'box': o.px = e.x * T + 1; o.py = e.y * T + 2; o.pw = BOX; o.ph = BOX; break;
      case 'portal': o.py = (e.y - 1) * T; o.ph = 64; o.px2 = e.x2 * T; o.py2 = (e.y2 - 1) * T; break;
      case 'button': case 'lever': case 'laser': case 'mirror': case 'receiver': case 'spring': case 'heart': break;
      default: throw new Error(`level ${level.id}: unknown entity ${e.type}`);
    }
    if (e.ch !== undefined) o.chs = Array.isArray(e.ch) ? e.ch : [e.ch];
    return o;
  });
  return { level, tiles, ents, gems, spawn, doors };
}

function newEnt(d) {
  switch (d.type) {
    case 'button': return { on: false, t: 0 };
    case 'lever': return { on: !!d.on };
    case 'platform': return { x: d.px, y: d.py, vx: 0, vy: 0, on: false, u: 1, w: d.wait || 0 };
    case 'box': return { x: d.px, y: d.py, vx: 0, vy: 0, ground: false };
    case 'fan': return { on: true };
    case 'laser': return { on: true, pts: [] };
    case 'mirror': return { a: d.a };
    case 'receiver': return { on: false };
    case 'spring': return { t: 999 };
    case 'crumble': return { s: 0, t: 0, x: d.px, y: d.py };
    case 'heart': return { got: false };
    default: return {};
  }
}
const newPlayer = (sp, i) => ({ x: sp.x, y: sp.y, vx: 0, vy: 0, face: i ? -1 : 1, ground: true, dead: false, door: 0,
  push: false, wind: false, tele: 0, gd: false, co: 0, jb: 0, up: false, st: 0 });

export function createState(L) {
  const s = { t: 0, total: 0, deaths: 0, status: 'play', st: 0, p: [newPlayer(L.spawn[0], 0), newPlayer(L.spawn[1], 1)],
    gems: L.gems.map(() => 0), e: L.ents.map(newEnt), events: [] };
  applyChannels(L, s); traceBeams(L, s, true);
  return s;
}
export function cloneState(s) {
  return { t: s.t, total: s.total, deaths: s.deaths, status: s.status, st: s.st, p: [{ ...s.p[0] }, { ...s.p[1] }],
    gems: s.gems.slice(), e: s.e.map((e) => ({ ...e })), events: s.events };
}
const f64 = new Float64Array(1), u32 = new Uint32Array(f64.buffer);
export function hashState(s) {
  let h = 2166136261;
  const num = (v) => { f64[0] = v + 0; h = Math.imul(h ^ u32[0], 16777619); h = Math.imul(h ^ u32[1], 16777619); };
  const obj = (o) => { for (const k in o) { const v = o[k]; if (typeof v === 'number') num(v); else if (typeof v === 'boolean') num(v ? 1 : 0); else if (typeof v === 'string') num(v.charCodeAt(0)); } };
  num(s.t); num(s.total); num(s.deaths); num(s.st); num(s.status.charCodeAt(0));
  obj(s.p[0]); obj(s.p[1]); for (const g of s.gems) num(g); for (const e of s.e) obj(e);
  return h >>> 0;
}

// ---------------------------------------------------------------- helpers
const tileAt = (L, c, r) => (r < 0 || c < 0 || r >= ROWS || c >= COLS) ? '#' : L.tiles[r][c];
const hit = (ax, ay, aw, ah, bx, by, bw, bh) => ax < bx + bw - EPS && ax + aw > bx + EPS && ay < by + bh - EPS && ay + ah > by + EPS;
// The face of a tile covered by a slope is never exposed.
const shielded = (L, c, r) => tileAt(L, c - 1, r) === '/' || tileAt(L, c + 1, r) === '\\';

function active(d, on) {
  if (!d.chs) return !d.invert;
  let a;
  if (d.mode === 'and') { a = true; for (const c of d.chs) if (!on[c]) a = false; }
  else { a = false; for (const c of d.chs) if (on[c]) a = true; }
  return d.invert ? !a : a;
}
function applyChannels(L, s) {
  const on = {};
  for (let k = 0; k < L.ents.length; k++) {
    const d = L.ents[k];
    if ((d.type === 'button' || d.type === 'lever' || d.type === 'receiver') && s.e[k].on) for (const c of d.chs) on[c] = true;
  }
  for (let k = 0; k < L.ents.length; k++) {
    const d = L.ents[k], e = s.e[k];
    if (d.type === 'fan' || d.type === 'laser') e.on = active(d, on);
    else if (d.type === 'mirror') e.a = d.chs && active(d, on) ? (d.a === '/' ? '\\' : '/') : d.a;
    else if (d.type === 'platform' && !d.auto) e.on = d.chs ? active(d, on) : false;
    else if (d.type === 'platform') e.on = d.chs ? active(d, on) : true;
  }
}

// Calls fn(x,y,w,h,entIndex) for each dynamic solid; stops when fn returns true.
function eachSolid(L, s, skip, fn) {
  for (let k = 0; k < L.ents.length; k++) {
    if (k === skip) continue;
    const d = L.ents[k], e = s.e[k];
    if (d.type === 'platform' || d.type === 'box') { if (fn(e.x, e.y, d.pw, d.ph, k)) return true; }
    else if (d.type === 'crumble' && e.s !== 2) { if (fn(e.x, e.y, d.pw, 16, k)) return true; }
  }
  return false;
}
// Is a rectangle blocked by tiles? Boxes treat slopes as full blocks.
function tilesHit(L, x, y, w, h, slopes) {
  const c0 = Math.floor((x + EPS) / T), c1 = Math.floor((x + w - EPS) / T), r0 = Math.floor((y + EPS) / T), r1 = Math.floor((y + h - EPS) / T);
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
    const t = tileAt(L, c, r);
    if (SOLID[t] || (slopes && (t === '/' || t === '\\'))) return true;
  }
  return false;
}
function boxBlocked(L, s, k, x, y, ignoreP) {
  if (tilesHit(L, x, y, BOX, BOX, true)) return true;
  if (eachSolid(L, s, k, (a, b, w, h) => hit(x, y, BOX, BOX, a, b, w, h))) return true;
  for (let i = 0; i < 2; i++) if (i !== ignoreP && !s.p[i].dead && hit(x, y, BOX, BOX, s.p[i].x, s.p[i].y, PW, PH)) return true;
  return false;
}
// Moves a box sideways as far as allowed; returns the distance moved. Anything resting on it goes along.
function shiftBox(L, s, k, dx, ignoreP) {
  const b = s.e[k];
  if (boxBlocked(L, s, k, b.x + dx, b.y, ignoreP)) {
    // close the remaining gap one unit at a time
    const u = dx > 0 ? 1 : -1; let m = 0;
    while (Math.abs(m + u) < Math.abs(dx) && !boxBlocked(L, s, k, b.x + u, b.y, ignoreP)) { b.x += u; m += u; }
    return m;
  }
  const top = b.y; const x0 = b.x;
  b.x += dx;
  for (let i = 0; i < 2; i++) if (i !== ignoreP && restsOn(s.p[i].x, s.p[i].y, PW, PH, x0, top, BOX) && s.p[i].vy >= 0) playerX(L, s, i, dx, false);
  for (let j = 0; j < L.ents.length; j++) if (j !== k && L.ents[j].type === 'box' && restsOn(s.e[j].x, s.e[j].y, BOX, BOX, x0, top, BOX)) shiftBox(L, s, j, dx, -1);
  return dx;
}
const restsOn = (x, y, w, h, px, py, pw) => Math.abs(y + h - py) < 1 && x < px + pw - EPS && x + w > px + EPS;

function playerBlockedUp(L, s, i, ny, skip) {
  const p = s.p[i];
  if (tilesHit(L, p.x, ny, PW, PH - 12, false)) return true;
  return eachSolid(L, s, skip, (a, b, w, h) => hit(p.x, ny, PW, PH, a, b, w, h));
}
function slopeY(L, cx, r) { // surface height of the slope tile at column of cx, row r; or null
  const c = Math.floor(cx / T), t = tileAt(L, c, r);
  if (t === '/') return (r + 1) * T - (cx - c * T);
  if (t === '\\') return r * T + (cx - c * T);
  return null;
}

// ---------------------------------------------------------------- player movement
function playerX(L, s, i, dx, canPush) {
  const p = s.p[i];
  if (dx === 0) return;
  let nx = p.x + dx, blocked = false;
  const r0 = Math.floor((p.y + EPS) / T), r1 = Math.floor((p.y + PH - EPS) / T);
  const c = dx > 0 ? Math.floor((nx + PW - EPS) / T) : Math.floor((nx + EPS) / T);
  for (let r = r0; r <= r1; r++) {
    if (SOLID[tileAt(L, c, r)] && !(r === r1 && shielded(L, c, r))) {
      // a crate resting in a pit sits 2 units low: step over that lip instead of tripping on it
      if (r === r1 && p.ground && p.y + PH - r * T <= 4 && !tilesHit(L, nx, r * T - PH, PW, PH, false) && !eachSolid(L, s, -1, (a, b, w, h) => hit(nx, r * T - PH, PW, PH, a, b, w, h))) { p.y = r * T - PH; continue; }
      const lim = dx > 0 ? c * T - PW : (c + 1) * T;
      if (dx > 0 ? (p.x <= lim + EPS && nx > lim) : (p.x >= lim - EPS && nx < lim)) { nx = lim; blocked = true; }
    }
  }
  eachSolid(L, s, -1, (a, b, w, h, k) => {
    if (!hit(nx, p.y, PW, PH, a, b, w, h) || hit(p.x, p.y, PW, PH, a, b, w, h)) return false;
    // tiny ledges are walked over
    if (p.ground && p.y + PH - b <= STEPUP && !tilesHit(L, nx, b - PH, PW, PH - 12, false) && !eachSolid(L, s, k, (a2, b2, w2, h2) => hit(nx, b - PH, PW, PH, a2, b2, w2, h2))) { p.y = b - PH; return false; }
    if (L.ents[k].type === 'box' && canPush && p.ground) {
      const want = dx > 0 ? nx + PW - a : nx - (a + w), v = want > PUSH ? PUSH : want < -PUSH ? -PUSH : want;
      const m = shiftBox(L, s, k, v, i);
      if (m !== 0) { s.e[k].vx = m; p.push = true; if (s.t % 18 === 0) s.events.push({ e: 'push', p: i, x: a + 15, y: b + 30 }); }
      nx = dx > 0 ? s.e[k].x - PW : s.e[k].x + w;
      if (dx > 0 ? nx < p.x : nx > p.x) nx = p.x;
      return false;
    }
    nx = dx > 0 ? a - PW : a + w; blocked = true;
    return false;
  });
  p.x = nx;
  if (blocked && canPush) p.vx = 0;
}

function playerY(L, s, i) {
  const p = s.p[i], was = p.ground, y0 = p.y, vy = p.vy;
  p.ground = false; p.gd = false;
  let ny = p.y + vy;
  const cx = p.x + PW / 2, c0 = Math.floor((p.x + EPS) / T), c1 = Math.floor((p.x + PW - EPS) / T), cc = Math.floor(cx / T);
  if (vy < 0) {
    const r = Math.floor((ny + EPS) / T);
    for (let c = c0; c <= c1; c++) if (SOLID[tileAt(L, c, r)] && y0 >= (r + 1) * T - 4) { ny = (r + 1) * T; p.vy = 0; }
    eachSolid(L, s, -1, (a, b, w, h) => { if (hit(p.x, ny, PW, PH, a, b, w, h) && y0 >= b + h - 4) { ny = b + h; p.vy = 0; } return false; });
    // rising through a slope surface (running uphill while jumping) keeps the feet above it
    for (const r of [Math.floor((ny + PH - EPS) / T)]) { const sy = slopeY(L, cx, r); if (sy !== null && ny + PH > sy) ny = sy - PH; }
    p.y = ny; return;
  }
  let top = Infinity, dyn = false;
  const rA = Math.floor((y0 + PH - EPS) / T), rB = Math.floor((ny + PH - EPS) / T);
  for (let r = rA; r <= rB; r++) {
    const sy = slopeY(L, cx, r);
    if (sy !== null && ny + PH >= sy) top = Math.min(top, sy);
    for (let c = c0; c <= c1; c++) if (SOLID[tileAt(L, c, r)] && !(sy !== null && c !== cc && shielded(L, c, r))) {
      if (y0 + PH <= r * T + 12) top = Math.min(top, r * T); // only when coming from above
    }
  }
  if (was) for (let r = rA; r <= Math.floor((ny + PH + STEPUP) / T); r++) { // stick to the ground when walking downhill
    const sy = slopeY(L, cx, r);
    if (sy !== null && sy - (ny + PH) <= STEPUP && sy < top) { top = sy; break; }
  }
  eachSolid(L, s, -1, (a, b, w, h) => {
    if (p.x < a + w - EPS && p.x + PW > a + EPS && y0 + PH <= b + STEPUP && ny + PH >= b && b <= top) { top = b; dyn = true; }
    return false;
  });
  if (top < Infinity) {
    p.y = top - PH; p.vy = 0; p.ground = true; p.gd = dyn;
    if (!was && vy > 3) s.events.push({ e: 'land', p: i, x: cx, y: top });
  } else p.y = ny;
}

// ---------------------------------------------------------------- movers
function canLift(L, s, isP, id, dy, plat) { // may this entity (and whatever stands on it) rise by -dy?
  if (isP) return !playerBlockedUp(L, s, id, s.p[id].y + dy, plat);
  const b = s.e[id];
  if (tilesHit(L, b.x, b.y + dy, BOX, BOX, true)) return false;
  for (let i = 0; i < 2; i++) if (restsOn(s.p[i].x, s.p[i].y, PW, PH, b.x, b.y, BOX) && playerBlockedUp(L, s, i, s.p[i].y + dy, id)) return false;
  for (let j = 0; j < L.ents.length; j++) if (j !== id && L.ents[j].type === 'box' && restsOn(s.e[j].x, s.e[j].y, BOX, BOX, b.x, b.y, BOX) && !canLift(L, s, false, j, dy, plat)) return false;
  return true;
}
function lift(L, s, isP, id, dy) {
  if (isP) { s.p[id].y += dy; return; }
  const b = s.e[id], y = b.y;
  for (let i = 0; i < 2; i++) if (restsOn(s.p[i].x, s.p[i].y, PW, PH, b.x, y, BOX) && s.p[i].vy >= 0) s.p[i].y += dy;
  for (let j = 0; j < L.ents.length; j++) if (j !== id && L.ents[j].type === 'box' && restsOn(s.e[j].x, s.e[j].y, BOX, BOX, b.x, y, BOX)) lift(L, s, false, j, dy);
  b.y += dy;
}
function movePlatform(L, s, k) {
  const d = L.ents[k], e = s.e[k], sp = d.speed || 2;
  e.vx = 0; e.vy = 0;
  let goal = e.on ? 1 : 0;
  if (d.auto) {
    if (!e.on) return;
    if (e.w > 0) { e.w--; return; }
    goal = e.u;
  }
  const tx = d.px + (goal ? (d.dx || 0) * T : 0), ty = d.py + (goal ? (d.dy || 0) * T : 0);
  let dx = tx - e.x, dy = ty - e.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  if (dist === 0) { if (d.auto) { e.u = 1 - e.u; e.w = d.wait || 0; } return; }
  if (dist > sp) { dx = dx / dist * sp; dy = dy / dist * sp; }
  const ox = e.x, oy = e.y;
  const list = []; // [isPlayer, id, rider]
  for (let i = 0; i < 2; i++) { const p = s.p[i]; if (p.dead) continue; const r = restsOn(p.x, p.y, PW, PH, ox, oy, d.pw) && p.vy >= 0; list.push([true, i, r]); }
  for (let j = 0; j < L.ents.length; j++) if (L.ents[j].type === 'box') list.push([false, j, restsOn(s.e[j].x, s.e[j].y, BOX, BOX, ox, oy, d.pw)]);
  const rect = ([isP, id]) => isP ? [s.p[id].x, s.p[id].y, PW, PH] : [s.e[id].x, s.e[id].y, BOX, BOX];
  if (dy !== 0) {
    const ny = oy + dy; let ok = true;
    const mv = [];
    for (const it of list) {
      const [x, y, w, h] = rect(it);
      if (it[2]) { if (dy < 0 && !canLift(L, s, it[0], it[1], dy, k)) ok = false; mv.push([it, dy]); }
      else if (hit(x, y, w, h, ox, ny, d.pw, d.ph)) {
        if (dy < 0 && y + h <= oy + 6) { const m = ny - (y + h); if (!canLift(L, s, it[0], it[1], m, k)) ok = false; mv.push([it, m]); }
        else if (!hit(x, y, w, h, ox, oy, d.pw, d.ph)) ok = false;
      }
    }
    if (ok) { e.y = ny; e.vy = dy; for (const [it, m] of mv) lift(L, s, it[0], it[1], m); }
  }
  if (dx !== 0) {
    const nx = ox + dx; let ok = true;
    e.x = nx; // move first so that riders and pushed things see the new position
    for (const it of list) {
      const [x, y, w, h] = rect(it);
      if (!it[2] && hit(x, y, w, h, nx, e.y, d.pw, d.ph) && !hit(x, y, w, h, ox, e.y, d.pw, d.ph)) {
        const m = dx > 0 ? nx + d.pw - x : nx - (x + w);
        const free = it[0] ? !tilesHit(L, x + m, y, PW, PH - 12, false) && !eachSolid(L, s, k, (a, b, w2, h2) => hit(x + m, y, PW, PH, a, b, w2, h2)) : !boxBlocked(L, s, it[1], x + m + (m > 0 ? EPS : -EPS), y, -1);
        if (!free) { ok = false; break; }
        if (it[0]) s.p[it[1]].x += m; else s.e[it[1]].x += m;
      }
    }
    if (!ok) e.x = ox;
    else { e.vx = dx; for (const it of list) if (it[2]) { if (it[0]) playerX(L, s, it[1], dx, false); else shiftBox(L, s, it[1], dx, -1); } }
  }
}

function moveBox(L, s, k) {
  const b = s.e[k];
  const r = Math.floor((b.y + BOX + 1) / T), under = tileAt(L, Math.floor((b.x + BOX / 2) / T), r);
  if (b.ground && under === 'I') { if (Math.abs(b.vx) > 0.05) { const m = shiftBox(L, s, k, b.vx * 0.985, -1); b.vx = m === 0 ? 0 : b.vx * 0.985; } else b.vx = 0; }
  else { b.vx = 0; if (b.ground && (under === '<' || under === '>') && Math.abs(b.y + BOX - r * T) < 1) shiftBox(L, s, k, under === '>' ? BELT : -BELT, -1); }
  b.vy = Math.min(b.vy + GRAV, MAXFALL);
  const ny = b.y + b.vy; let top = Infinity;
  const rr = Math.floor((ny + BOX - EPS) / T);
  for (let c = Math.floor((b.x + EPS) / T); c <= Math.floor((b.x + BOX - EPS) / T); c++) { const t = tileAt(L, c, rr); if (SOLID[t] || t === '/' || t === '\\') top = rr * T; }
  const land = (a, y, w) => { if (b.x < a + w - EPS && b.x + BOX > a + EPS && b.y + BOX <= y + STEPUP && ny + BOX >= y && y < top) top = y; return false; };
  eachSolid(L, s, k, land);
  for (let i = 0; i < 2; i++) if (!s.p[i].dead) land(s.p[i].x, s.p[i].y, PW);
  if (top < Infinity) { b.y = top - BOX; b.vy = 0; b.ground = true; } else { b.y = ny; b.ground = false; }
}

// ---------------------------------------------------------------- light
const DIRS = { right: [1, 0], left: [-1, 0], up: [0, -1], down: [0, 1] };
function traceBeams(L, s, quiet) {
  const lit = {};
  for (let k = 0; k < L.ents.length; k++) if (L.ents[k].type === 'laser') {
    const d = L.ents[k], e = s.e[k];
    if (!e.on) { e.pts = []; continue; }
    let c = d.x, r = d.y, [dx, dy] = DIRS[d.dir], x = c * T + 16, y = r * T + 16;
    const pts = [x, y];
    for (let n = 0; n < 300; n++) {
      const nc = c + dx, nr = r + dy, nx = nc * T + 16, ny = nr * T + 16;
      let lim = T; const t = tileAt(L, nc, nr);
      if (SOLID[t] || t === '/' || t === '\\') lim = 16;
      const cx = c * T + 16, cy = r * T + 16;
      eachSolid(L, s, -1, (a, b, w, h) => {
        let q = Infinity;
        if (dx !== 0 && cy > b && cy < b + h) { q = dx > 0 ? a - cx : cx - (a + w); if ((dx > 0 ? a + w - cx : cx - a) < 0) q = Infinity; }
        if (dy !== 0 && cx > a && cx < a + w) { q = dy > 0 ? b - cy : cy - (b + h); if ((dy > 0 ? b + h - cy : cy - b) < 0) q = Infinity; }
        if (q < lim) lim = q < 0 ? 0 : q;
        return false;
      });
      if (lim < T) { x = cx + dx * lim; y = cy + dy * lim; break; }
      c = nc; r = nr; x = nx; y = ny;
      let stop = false;
      for (let j = 0; j < L.ents.length; j++) {
        const m = L.ents[j]; if (m.x !== c || m.y !== r) continue;
        if (m.type === 'receiver') { lit[j] = true; stop = true; }
        else if (m.type === 'mirror') { pts.push(x, y); const a = s.e[j].a; const t2 = dx; if (a === '/') { dx = -dy; dy = -t2; } else { dx = dy; dy = t2; } }
      }
      if (stop) break;
    }
    pts.push(x, y); e.pts = pts;
  }
  for (let j = 0; j < L.ents.length; j++) if (L.ents[j].type === 'receiver') {
    const on = !!lit[j];
    if (on !== s.e[j].on) { s.e[j].on = on; if (on && !quiet) s.events.push({ e: 'beam', x: L.ents[j].px + 16, y: L.ents[j].py + 16 }); }
  }
}

function kill(s, i) {
  if (s.status !== 'play') return;
  const p = s.p[i]; p.dead = true; s.status = 'dead'; s.st = 0; s.deaths++;
  s.events.push({ e: 'die', p: i, x: p.x + PW / 2, y: p.y + PH / 2 });
}

// ---------------------------------------------------------------- one step
export function step(L, s, in0, in1) {
  s.total++; s.events = [];
  if (s.status === 'won') { s.st++; return s; }
  if (s.status === 'dead') {
    if (++s.st >= DEAD_STEPS) {
      const n = createState(L);
      s.t = 0; s.status = 'play'; s.st = 0; s.p = n.p; s.gems = n.gems; s.e = n.e;
      s.p[0].up = true; s.p[1].up = true;
      s.events.push({ e: 'respawn' });
    }
    return s;
  }
  s.t++;
  const E = L.ents, ev = s.events;
  applyChannels(L, s);
  for (let k = 0; k < E.length; k++) if (E[k].type === 'platform') movePlatform(L, s, k);
  for (let k = 0; k < E.length; k++) if (E[k].type === 'box') moveBox(L, s, k);

  for (let i = 0; i < 2; i++) {
    const p = s.p[i], inp = i ? in1 : in0, cx0 = p.x + PW / 2;
    const dir = (inp & RIGHT ? 1 : 0) - (inp & LEFT ? 1 : 0), up = (inp & UP) !== 0;
    if (dir) p.face = dir;
    const foot = p.ground && !p.gd ? tileAt(L, Math.floor(cx0 / T), Math.floor((p.y + PH + 1) / T)) : '';
    let acc = p.ground ? 0.6 : 0.4, fr = p.ground ? 0.7 : 0.25;
    if (foot === 'I') { acc = 0.13; fr = 0.035; }
    const want = dir * RUN, a = dir ? acc : fr;
    if (p.vx < want) p.vx = Math.min(want, p.vx + a); else if (p.vx > want) p.vx = Math.max(want, p.vx - a);
    // jump with a short input buffer and coyote time
    if (up && !p.up) p.jb = 6; else if (p.jb > 0) p.jb--;
    p.up = up;
    if (p.ground) p.co = 5; else if (p.co > 0) p.co--;
    if (p.jb > 0 && p.co > 0) { p.vy = -JUMP; p.jb = 0; p.co = 0; p.ground = false; ev.push({ e: 'jump', p: i, x: cx0, y: p.y + PH }); }
    // fans
    p.wind = false;
    for (let k = 0; k < E.length; k++) if (E[k].type === 'fan' && s.e[k].on) {
      const d = E[k], my = p.y + PH / 2;
      if (cx0 > d.px && cx0 < d.px + d.pw && my > d.py && my < d.py + d.ph) p.wind = true;
    }
    if (p.wind) { p.vy = p.vy > -4.5 ? Math.max(-4.5, p.vy - 0.6) : p.vy + GRAV; if (p.vy < 0) p.ground = false; }
    else p.vy = Math.min(p.vy + GRAV, MAXFALL);
    p.push = false;
    let dx = p.vx;
    if (foot === '>') dx += BELT; else if (foot === '<') dx -= BELT;
    playerX(L, s, i, dx, true);
    playerY(L, s, i);
    if (p.ground && Math.abs(p.vx) > 1 && s.t % 16 === i * 8) ev.push({ e: 'step', p: i, x: p.x + PW / 2, y: p.y + PH });
  }

  // triggers
  let doorsIn = 0;
  for (let i = 0; i < 2; i++) {
    const p = s.p[i], feet = p.y + PH;
    let cx = p.x + PW / 2;
    // portals
    let inPortal = false;
    for (let k = 0; k < E.length; k++) if (E[k].type === 'portal') {
      const d = E[k];
      const a = hit(p.x, p.y, PW, PH, d.px, d.py, 32, 64), b = hit(p.x, p.y, PW, PH, d.px2, d.py2, 32, 64);
      if (!a && !b) continue;
      inPortal = true;
      const sx = a ? d.px : d.px2, sy = a ? d.py : d.py2, tx = a ? d.px2 : d.px, ty = a ? d.py2 : d.py;
      if (p.tele === 0 && Math.abs(cx - (sx + 16)) < 9 && feet <= sy + 64 + 1) {
        ev.push({ e: 'portal', p: i, x: cx, y: p.y + PH / 2 });
        p.x = tx + 16 - PW / 2; p.y = Math.max(ty, ty + (p.y - sy)); p.tele = 1; p.ground = false; cx = p.x + PW / 2;
        ev.push({ e: 'portal', p: i, x: cx, y: p.y + PH / 2 });
        break;
      }
    }
    if (!inPortal) p.tele = 0;
    // springs
    for (let k = 0; k < E.length; k++) if (E[k].type === 'spring') {
      const d = E[k];
      if (p.vy >= 0 && cx > d.px + 1 && cx < d.px + 31 && p.y + PH > d.py + 20 && p.y + PH <= d.py + 33) {
        p.vy = -(d.power || 14); p.ground = false; p.co = 0; s.e[k].t = 0; ev.push({ e: 'spring', p: i, x: d.px + 16, y: d.py + 32 });
      }
    }
    // gems
    for (let g = 0; g < L.gems.length; g++) if (!s.gems[g]) {
      const q = L.gems[g];
      if ((q.kind === 'r' && i) || (q.kind === 'b' && !i)) continue;
      if (hit(p.x, p.y, PW, PH, q.x - 12, q.y - 12, 24, 24)) { s.gems[g] = 1; ev.push({ e: 'gem', p: i, x: q.x, y: q.y, kind: q.kind }); }
    }
    // levers
    for (let k = 0; k < E.length; k++) if (E[k].type === 'lever') {
      const d = E[k];
      if (hit(p.x, p.y, PW, PH, d.px, d.py, 32, 32) && Math.abs(cx - d.px - 16) < 8 && Math.abs(p.vx) > 0.5) {
        const on = p.vx > 0; if (on !== s.e[k].on) { s.e[k].on = on; ev.push({ e: 'lever', p: i, x: d.px + 16, y: d.py + 16 }); }
      }
    }
    // pools
    if (p.ground && !p.gd) {
      const hz = HAZ[tileAt(L, Math.floor(cx / T), Math.floor((p.y + PH + 1) / T))];
      if (hz && hz[i]) kill(s, i);
    }
    // doors
    const D = L.doors[i], inside = p.ground && cx > D.x + 4 && cx < D.x + D.w - 4 && p.y + PH > D.y + 32 && p.y + PH <= D.y + D.h + 1;
    p.door = inside ? Math.min(1, p.door + 0.05) : Math.max(0, p.door - 0.1);
    if (p.door >= 1) doorsIn++;
  }
  for (let k = 0; k < E.length; k++) {
    const d = E[k], e = s.e[k];
    if (d.type === 'button') {
      const fy = d.py + 32; let dn = false;
      for (let i = 0; i < 2; i++) { const p = s.p[i]; if (d.who && d.who !== (i ? 'water' : 'fire')) continue; if (p.x < d.px + 26 && p.x + PW > d.px + 6 && p.y + PH > fy - 6 && p.y + PH <= fy + 1) dn = true; }
      if (!d.who) for (let j = 0; j < E.length; j++) if (E[j].type === 'box') { const b = s.e[j]; if (b.x < d.px + 26 && b.x + BOX > d.px + 6 && b.y + BOX > fy - 6 && b.y + BOX <= fy + 1) dn = true; }
      const was = e.on;
      if (dn) { e.on = true; e.t = d.hold || 0; } else if (e.t > 0) e.t--; else e.on = false;
      if (e.on !== was) ev.push({ e: e.on ? 'button' : 'buttonOff', x: d.px + 16, y: fy });
    } else if (d.type === 'spring') { if (e.t < 999) e.t++; }
    else if (d.type === 'crumble') {
      if (e.s === 0) { for (const p of s.p) if (p.ground && restsOn(p.x, p.y, PW, PH, d.px, d.py, d.pw)) { e.s = 1; e.t = 30; ev.push({ e: 'crumble', x: d.px + d.pw / 2, y: d.py }); break; } }
      else if (--e.t <= 0) {
        if (e.s === 1) { e.s = 2; e.t = 180; }
        else if (!s.p.some((p) => hit(p.x, p.y, PW, PH, d.px, d.py, d.pw, 16)) && !E.some((b, j) => b.type === 'box' && hit(s.e[j].x, s.e[j].y, BOX, BOX, d.px, d.py, d.pw, 16))) { e.s = 0; e.t = 0; } else e.t = 1;
      }
    } else if (d.type === 'heart' && !e.got) {
      let near = 0;
      for (const p of s.p) { const ax = p.x + PW / 2 - d.px - 16, ay = p.y + PH / 2 - d.py - 16; if (ax * ax + ay * ay < 51.2 * 51.2) near++; }
      if (near === 2) { e.got = true; ev.push({ e: 'heart', x: d.px + 16, y: d.py + 16 }); }
    }
  }
  traceBeams(L, s, false);
  if (doorsIn === 2 && s.status === 'play') { s.status = 'won'; s.st = 0; ev.push({ e: 'win' }); }
  return s;
}
