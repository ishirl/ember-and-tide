// Scripted players. A solution exports `fire` and `water`: generator functions (c) => yields input bits each step.
import { compileLevel, createState, step } from '../src/sim.js';
import { TILE as T, PW, PH, LEFT, RIGHT, UP } from '../src/const.js';

export function controller(L, box, i) {
  const c = {
    L, i, get s() { return box.s; }, get p() { return box.s.p[i]; }, get o() { return box.s.p[1 - i]; },
    get x() { return (c.p.x + PW / 2) / T - 0.5; },          // centre in tile units: 5 = centre of column 5
    get row() { return (c.p.y + PH) / T - 1; },              // row of the cell the feet are in
    ox() { return (c.o.x + PW / 2) / T - 0.5; }, orow() { return (c.o.y + PH) / T - 1; },
    ent(k) { return new Proxy({}, { get: (_, f) => box.s.e[k][f] }); }, // always the current state, even when a script keeps it
    on(ch) { return L.ents.some((d, k) => d.chs && ['button', 'lever', 'receiver', 'code'].includes(d.type) && d.chs.includes(ch) && box.s.e[k].on); },
    toward(x) { const d = x - c.x; return Math.abs(d) < 0.06 ? 0 : d > 0 ? RIGHT : LEFT; },
    *hold(bits, n = 1) { for (let k = 0; k < n; k++) yield bits; },
    *wait(n = 1) { yield* c.hold(0, n); },
    *until(fn, max = 1800, bits = 0) { let n = 0; while (!fn()) { if (++n > max) throw new Error(`${i ? 'water' : 'fire'}: until() timed out: ${fn}`); yield bits; } },
    // Walk (no jump) until the centre is at x, then settle. Slides are braked.
    *go(x, max = 900) {
      let n = 0;
      for (;;) {
        const d = x - c.x, v = c.p.vx / T;
        if (Math.abs(d) < 0.12 && Math.abs(v) < 0.03) return;
        if (++n > max) throw new Error(`${i ? 'water' : 'fire'}: go(${x}) timed out at x=${c.x.toFixed(2)} row=${c.row.toFixed(2)}`);
        const stop = v * Math.abs(v) * T / (2 * 0.7); // braking distance
        yield Math.abs(d) < 0.12 ? 0 : (d > 0 ? (stop > d ? 0 : RIGHT) : (stop < d ? 0 : LEFT));
      }
    },
    // Run through x without braking.
    *run(x, max = 900) { const s = Math.sign(x - c.x); let n = 0; while ((x - c.x) * s > 0) { if (++n > max) throw new Error(`${i ? 'water' : 'fire'}: run(${x}) timed out at x=${c.x.toFixed(2)} row=${c.row.toFixed(2)}`); yield s > 0 ? RIGHT : LEFT; } },
    // Jump now and steer to x until landing. `delay` steps going straight up first (to clear a ledge corner).
    *jump(x = c.x, delay = 0, max = 240) {
      yield UP | (delay ? 0 : c.toward(x));
      let n = 0;
      do { if (++n > max) throw new Error(`${i ? 'water' : 'fire'}: jump(${x}) never landed`); yield (n < 3 ? UP : 0) | (n < delay ? 0 : c.air(x)); } while (!c.p.ground);
    },
    air(x) { const d = x - c.x, v = c.p.vx / T, stop = v * Math.abs(v) * T / (2 * 0.25); return Math.abs(d) < 0.08 ? 0 : d > 0 ? (stop > d ? 0 : RIGHT) : (stop < d ? 0 : LEFT); },
    *land(x = c.x, max = 400) { let n = 0; while (!c.p.ground) { if (++n > max) throw new Error('land() timed out'); yield c.air(x); } },
    *exit() { const D = L.doors[i]; yield* c.go((D.x + D.w / 2) / T - 0.5); for (;;) yield 0; },
    say(...a) { if (box.trace) console.log(`  [${box.s.total}] ${i ? 'water' : 'fire '} (${c.x.toFixed(1)},${c.row.toFixed(1)})`, ...a); },
  };
  return c;
}

export function dump(L, s) {
  const g = L.tiles.map((r) => r.slice());
  const put = (x, y, ch) => { if (g[y] && g[y][x] !== undefined) g[y][x] = ch; };
  L.ents.forEach((d, k) => { const e = s.e[k];
    if (d.type === 'platform' || (d.type === 'crumble' && e.s !== 2)) { const h = d.type === 'platform' ? d.ph : 16; for (let y = Math.floor(e.y / T); y <= Math.floor((e.y + h - 1) / T); y++) for (let x = Math.floor(e.x / T); x <= Math.floor((e.x + d.pw - 1) / T); x++) put(x, y, d.type === 'crumble' ? '~' : '='); }
    else if (d.type === 'box') put(Math.round(e.x / T), Math.round(e.y / T), 'B');
    else put(d.x, d.y, { button: 'n', lever: 'l', fan: 'A', portal: 'O', laser: '*', mirror: 'm', receiver: 'R', spring: 's', heart: 'h', lantern: 'i', bell: 'u', code: 'K', sign: '?', freeze: 'f', balance: '=' }[d.type] || '?'); if (d.type === 'portal') put(d.x2, d.y2, 'O'); });
  L.gems.forEach((q, k) => { if (!s.gems[k]) put(Math.floor(q.x / T), Math.floor(q.y / T), q.kind); });
  L.doors.forEach((d, i) => put(Math.floor((d.x + 22) / T), Math.floor((d.y + 40) / T), i ? '4' : '3'));
  s.p.forEach((p, i) => put(Math.floor((p.x + PW / 2) / T), Math.floor((p.y + PH - 8) / T), i ? '@' : '!'));
  return ['      ' + Array.from({ length: COLS_ }, (_, i) => i % 10).join('')].concat(g.map((r, i) => String(i).padStart(4) + '  ' + r.join(''))).join('\n') + '\n   ! fire  @ water';
}
const COLS_ = 36;

export function play(level, sol, { maxSteps = 60 * 60 * 15, trace = false, mayDie = false } = {}) {
  const L = compileLevel(level), box = { s: createState(L), trace }, inputs = [];
  const gens = [sol.fire, sol.water].map((f, i) => f(controller(L, box, i)));
  const out = { L, inputs, ok: false, reason: '' };
  for (let n = 0; n < maxSteps; n++) {
    const bits = [0, 0];
    for (let i = 0; i < 2; i++) {
      let r; try { r = gens[i].next(); } catch (e) { out.reason = e.message; break; }
      bits[i] = r.done ? 0 : (r.value | 0);
    }
    if (out.reason) break;
    inputs.push(bits[0] | (bits[1] << 3));
    step(L, box.s, bits[0], bits[1]);
    if (trace) for (const e of box.s.events) if (!['step', 'land', 'push', 'jump'].includes(e.e)) console.log(`  [${box.s.total}] ${e.e} ${e.p === undefined ? '' : e.p ? 'water' : 'fire'} ${e.kind || ''} @${(e.x / T).toFixed(1)},${(e.y / T).toFixed(1)}`);
    if (box.s.status === 'dead' && !mayDie) { out.reason = `${box.s.p[0].dead ? 'fire' : 'water'} died`; break; }
    if (box.s.status === 'won') { out.ok = true; break; }
  }
  out.s = box.s; out.steps = inputs.length;
  out.gems = box.s.gems.filter(Boolean).length; out.gemsTotal = L.gems.length;
  out.hearts = L.ents.filter((d, k) => d.type === 'heart' && box.s.e[k].got).length; out.heartsTotal = L.ents.filter((d) => d.type === 'heart').length;
  if (!out.ok && !out.reason) out.reason = 'ran out of steps';
  return out;
}
