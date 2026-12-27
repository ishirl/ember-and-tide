// Two sessions over a simulated bad link (virtual time): node tests/net-session.test.js [--quick] [--part=fake|sim|pools]
// Without --part the three parts run at the same time in child processes.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createSession, packState, unpackState } from '../src/net/session.js';
import * as realSim from '../src/sim.js';
import { level } from './net-level.js';

const part = (process.argv.find((a) => a.startsWith('--part=')) || '').slice(7);
if (!part) {
  const codes = await Promise.all(['fake', 'sim', 'pools'].map((n) => new Promise((done) => {
    const c = spawn(process.execPath, [fileURLToPath(import.meta.url), ...process.argv.slice(2), '--part=' + n]);
    let out = '';
    c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { out += d; });
    c.on('close', (code) => { console.log(`-- part ${n}\n${out.trimEnd()}`); done(code); });
  })));
  const bad = codes.filter((c) => c !== 0).length;
  console.log(bad ? `\nnet-session: ${bad} part(s) FAILED` : '\nnet-session: all good');
  process.exit(bad ? 1 : 0);
}

let vt = 0;
Object.defineProperty(globalThis, 'performance', { value: { now: () => vt }, configurable: true, writable: true });
const realWarn = console.warn;

function rng(seed) { return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// A touchy little sim with the sim.js API: any wrong input or order changes the hash for good.
const fakeSim = {
  compileLevel: (l) => l,
  createState: () => ({ t: 0, total: 0, deaths: 0, status: 'play', st: 0, mix: 1, p: [{ x: 0, y: 0, vx: 0 }, { x: 0, y: 0, vx: 0 }], gems: [0, 0, 0], e: [], events: [] }),
  cloneState: (s) => ({ ...s, p: s.p.map((q) => ({ ...q })), gems: s.gems.slice(), events: s.events }),
  hashState: (s) => (Math.imul(s.mix ^ s.t, 2654435761) ^ Math.round(s.p[0].x * 64) ^ Math.imul(Math.round(s.p[1].x * 64), 31) ^ s.deaths) >>> 0,
  step(L, s, a, b) {
    s.events = []; s.t++; s.total++;
    if (s.status === 'won') return s;
    if (s.status === 'dead') { if (++s.st >= 55) { s.status = 'play'; s.st = 0; s.gems = [0, 0, 0]; s.p.forEach((q) => { q.x = 0; }); s.events.push({ e: 'respawn' }); } return s; }
    [a, b].forEach((inp, i) => {
      const q = s.p[i];
      q.vx = q.vx * 0.9 + ((inp & 2 ? 1 : 0) - (inp & 1 ? 1 : 0)) * 0.37; q.x += q.vx;
      if (inp & 4 && s.t % 40 === 0) s.events.push({ e: 'jump', p: i, x: q.x, y: 0 });
      s.gems.forEach((g, k) => { if (!g && q.x > 30 + 25 * k) { s.gems[k] = 1; s.events.push({ e: 'gem', p: i, x: 30 + 25 * k, y: 0, kind: 'd' }); } });
      if (q.x < -60 && s.status === 'play') { s.status = 'dead'; s.st = 0; s.deaths++; s.events.push({ e: 'die', p: i, x: q.x, y: 0 }); }
    });
    s.mix = Math.imul(s.mix ^ (a * 8 + b + 1), 16777619) ^ (s.t & 0xff);
    if (s.t >= L.winAt) { s.status = 'won'; s.events.push({ e: 'win' }); }
    return s;
  },
};

function makeLink(r, { min, jitter, loss, relayMs = 0 }) {
  const queue = [];
  const rooms = [0, 1].map((side) => {
    const ls = {};
    return {
      isHost: side === 0, rtt: min * 2, via: 'p2p', blocked: false, ls, lastRel: 0, lastPkt: -1e9, held: null, bytes: 0, pkts: 0,
      on(n, f) { (ls[n] ||= new Set()).add(f); return () => ls[n].delete(f); },
      sendPacket(u) { if (relayMs && vt - this.lastPkt < relayMs) { this.held = u; return; } this.held = null; this.lastPkt = vt; this.pkts++; this.bytes += u.length; if (this.blocked || r() < loss) return; queue.push({ at: vt + min + r() * jitter, to: 1 - side, n: 'packet', d: u }); },
      send(o) { const at = Math.max(this.lastRel, vt + min + r() * jitter); this.lastRel = at; queue.push({ at, to: 1 - side, n: 'internal', d: JSON.parse(JSON.stringify(o)) }); },
    };
  });
  return { rooms, deliver() {
    for (const q of rooms) if (q.held && vt - q.lastPkt >= relayMs) q.sendPacket(q.held);
    for (let i = queue.length - 1; i >= 0; i--) if (queue[i].at <= vt) { const [q] = queue.splice(i, 1); for (const f of rooms[q.to].ls[q.n] || []) f(q.d); }
  } };
}

function player(r, chaos) { // plausible keyboard: holds keys for a while, taps jump
  let dir = 0, dirT = 0, up = 0, upT = 0;
  return () => {
    if (--dirT <= 0) { dir = [0, 1, 2, 2, 1, 0][Math.floor(r() * 6)]; dirT = 3 + r() * (chaos ? 8 : 50); }
    if (--upT <= 0) { up = up ? 0 : 4; upT = up ? 4 + r() * 14 : 5 + r() * 40; }
    return dir | up;
  };
}

let failed = 0;
const check = (ok, msg) => { if (!ok) { failed++; console.log('   FAIL', msg); } };
const CRIT = new Set(['die', 'win', 'gem', 'heart', 'respawn']);

function run(name, simMod, L, link, { frames = 4000, seed = 1, hide, poke, chaos, warmStart = 0, skew = 0 } = {}) {
  const r = rng(seed);
  vt = 1000;
  console.warn = poke ? () => {} : realWarn;
  const net = makeLink(rng(seed + 99), link);
  const mk = (me) => createSession({ L, sim: simMod, me, room: net.rooms[me], startId: 'run' + seed });
  const s = [mk(0), null];
  const keys = [player(rng(seed + 5), chaos), player(rng(seed + 6), chaos)];
  const seenEv = [[], []], hashes = [new Map(), new Map()];
  const next = [vt, vt + warmStart + 7];
  let waits = [0, 0], advanced = [0, 0], tickCount = [0, 0], maxDepth = 0, maxGap = 0, poked = false;
  const period = [1000 / 60, (1000 / 60) * (1 + skew)];
  const limit = vt + frames * 40;
  while (vt < limit) {
    vt += 1;
    net.deliver();
    for (const i of [0, 1]) {
      if (vt < next[i]) continue;
      next[i] += period[i];
      if (hide && vt > hide[0] && vt < hide[1] && i === hide[2]) continue; // rAF stops in a hidden tab
      if (!s[i]) s[i] = mk(i);
      const res = s[i].tick(keys[i]());
      tickCount[i]++; if (res.waiting) waits[i]++; if (res.advanced) advanced[i]++;
      for (const e of s[i].takeEvents()) seenEv[i].push({ ...e, f: s[i].stats.frame });
      maxDepth = Math.max(maxDepth, s[i].stats.rollback);
      const c = s[i]._debug.confirmed;
      for (let f = Math.max(0, c - 100); f <= c; f++) { const h = s[i]._debug.hashAt(f); if (h !== null) hashes[i].set(f, h); }
      if (poke && !poked && i === 1 && c > 600) { poked = true; s[1]._debug.poke((st) => { st.p[0].x += 1; }); }
    }
    if (s[1]) maxGap = Math.max(maxGap, Math.abs(s[0].stats.frame - s[1].stats.frame));
    if (s[0]._debug.confirmed >= frames && s[1] && s[1]._debug.confirmed >= frames) break;
  }
  const c = Math.min(s[0]._debug.confirmed, s[1] ? s[1]._debug.confirmed : 0);
  check(c >= frames, `${name}: only ${c}/${frames} frames confirmed`);
  // Ground truth: the plain sim fed with the final inputs.
  const in0 = s[0]._debug.inputs.mine, in1 = s[0]._debug.inputs.theirs;
  const truth = simMod.createState(L), truthEv = [];
  let bad = [0, 0], cmp = 0, lastBad = -1;
  for (let f = 0; f < c; f++) {
    simMod.step(L, truth, in0[f], in1[f]);
    for (const e of truth.events) truthEv.push({ ...e, f });
    const h = simMod.hashState(truth) >>> 0;
    for (const i of [0, 1]) if (hashes[i].has(f + 1)) { cmp++; if (hashes[i].get(f + 1) >>> 0 !== h) { bad[i]++; lastBad = f; } }
  }
  if (poke) {
    check(s[0].stats.desyncs > 0, `${name}: planted desync went unnoticed`);
    check(bad[0] === 0 && c - lastBad > 1000, `${name}: did not recover (last bad frame ${lastBad} of ${c})`);
  } else {
    check(bad[0] + bad[1] === 0, `${name}: ${bad} confirmed hashes differ from the truth`);
    check(s[0].stats.desyncs + s[1].stats.desyncs === 0, `${name}: false desync alarms`);
  }
  check(cmp > c, `${name}: compared too little (${cmp})`);
  check(maxDepth <= 20, `${name}: rollback depth ${maxDepth}`);
  // Critical events: every true one shown exactly once; extras (wrong guesses) must be rare.
  let extras = 0;
  if (!poke) for (const i of [0, 1]) {
    const pool = seenEv[i].filter((e) => CRIT.has(e.e)).map((e) => ({ ...e }));
    const k = (e) => e.e + (e.e === 'gem' || e.e === 'heart' ? `${e.x},${e.y}` : '');
    for (const e of truthEv) {
      if (!CRIT.has(e.e) || e.f > c - 40) continue;
      let m = null; // shown at most 30 frames early (a guess came true later) or 25 late (news from the partner)
      for (const q of pool) if (!q.used && k(q) === k(e) && q.f - e.f >= -31 && q.f - e.f <= 25 && (!m || Math.abs(q.f - e.f) < Math.abs(m.f - e.f))) m = q;
      check(m, `${name}: side ${i} lost event ${e.e} at ${e.f}`);
      if (m) m.used = true;
    }
    const ex = pool.filter((q) => !q.used && q.f < c - 40);
    extras += ex.length;
    check(!ex.some((e) => e.e === 'win' || (e.e === 'die' && e.p === 1 - i)), `${name}: side ${i} showed a guessed death of the partner or a guessed win`);
    for (const e of ex) { // an extra next to a true twin would be a visible repeat
      const twin = truthEv.find((q) => k(q) === k(e) && Math.abs(q.f - e.f) <= 10);
      check(!twin, `${name}: side ${i} repeated ${e.e} at ${e.f}, true one at ${twin && twin.f}`);
    }
  }
  const crit = truthEv.filter((e) => CRIT.has(e.e)).length;
  const sec = (vt - 1000) / 1000, st = s[0].stats, st1 = s[1].stats;
  console.log(`${name.padEnd(44)} ${c} frames in ${sec.toFixed(0)}s (${(c / sec).toFixed(1)} fps) waits ${waits} depth<=${maxDepth} gap<=${maxGap} delay ${st.delay}/${st1.delay} desyncs ${st.desyncs} events ${crit} mispredicted ${extras} pkt ${(net.rooms[0].bytes / net.rooms[0].pkts).toFixed(0)}B`);
  if (link.min + link.jitter <= 180 && !hide && !warmStart) check(waits[0] + waits[1] <= 6 + tickCount[0] * 0.004, `${name}: stalled ${waits}`);
  for (const x of s) { check(x.confirmedStatus === (truth.status === 'won' ? 'won' : 'play'), `${name}: confirmedStatus`); x.destroy(); }
  return { s, c };
}

// ---------- state packing ----------
{
  const o = { a: -0, b: undefined, c: Infinity, d: [1.1, -0, NaN], e: new Float32Array([1.5, -0]), s: 'x', n: null };
  const q = unpackState(packState(o));
  check(Object.is(q.a, -0) && 'b' in q && q.b === undefined && q.c === Infinity && Object.is(q.d[1], -0) && Number.isNaN(q.d[2]) && q.e instanceof Float32Array && Object.is(q.e[1], -0), 'packState round trip');
}

const quick = process.argv.includes('--quick');
const links = [
  ['good p2p 20ms', { min: 20, jitter: 5, loss: 0 }],
  ['p2p 60ms jitter 30 loss 5%', { min: 60, jitter: 30, loss: 0.05 }],
  ['p2p 120ms jitter 50 loss 10%', { min: 120, jitter: 50, loss: 0.1 }],
  ['p2p 150ms jitter 60 loss 20%', { min: 150, jitter: 60, loss: 0.2 }],
  ['awful 300ms jitter 100 loss 20%', { min: 300, jitter: 100, loss: 0.2 }],
  ['relay 90ms jitter 60 loss 2% 22/s', { min: 90, jitter: 60, loss: 0.02, relayMs: 45 }],
];
const N = quick ? 1500 : 6000;
const suites = [['fake', fakeSim, { winAt: Infinity }], ['sim.js', realSim, realSim.compileLevel(level)]];
for (const [sn, mod, L] of suites) {
  if (part !== (sn === 'fake' ? 'fake' : 'sim')) continue;
  links.forEach(([n, link], i) => { for (let k = 0; k < (quick ? 1 : 4); k++) run(`${sn}: ${n} #${k}`, mod, L, link, { frames: N, seed: 10 + i * 7 + k * 101, chaos: k === 1, skew: k === 2 ? 0.01 : 0 }); });
  run(`${sn}: tab hidden for 4 s`, mod, L, links[1][1], { frames: 3000, seed: 3, hide: [15000, 19000, 1] });
  run(`${sn}: partner starts 3 s late`, mod, L, links[1][1], { frames: 1500, seed: 4, warmStart: 3000 });
  run(`${sn}: planted desync is repaired`, mod, L, links[1][1], { frames: 4000, seed: 5, poke: true });
  run(`${sn}: planted desync on a slow link`, mod, L, links[4][1], { frames: 4000, seed: 6, poke: true });
}
if (part === 'fake') run('fake: win, then keep ticking', fakeSim, { winAt: 700 }, links[2][1], { frames: 1200, seed: 8 });

// ---------- guessed deaths and wins never show ----------
// Bots play a corridor with pools; `sees` is what the real player sees on their own screen.
function duel(name, L, link, seed, bots, frames) {
  vt = 1000; console.warn = realWarn;
  const net = makeLink(rng(seed), link);
  const s = [0, 1].map((me) => createSession({ L, sim: realSim, me, room: net.rooms[me], startId: name + seed }));
  const ev = [[], []], next = [vt, vt + 5], ends = [[], []], hashes = [new Map(), new Map()];
  let handed = 0;
  while (Math.min(s[0]._debug.confirmed, s[1]._debug.confirmed) < frames && vt < 1000 + frames * 40) {
    vt++; net.deliver();
    for (const i of [0, 1]) {
      if (vt < next[i]) continue;
      next[i] += 1000 / 60;
      const was = s[i].state.status;
      s[i].tick(bots[i](s[i].state, i));
      const st = s[i].state.status;
      if (st !== was) ends[i].push(st);
      for (const e of s[i].takeEvents()) if (e.e === 'die' || e.e === 'win') ev[i].push(e.e + (e.p ?? ''));
      const c = s[i]._debug.confirmed;
      for (let f = Math.max(0, c - 60); f <= c; f++) { const h = s[i]._debug.hashAt(f); if (h !== null) hashes[i].set(f, h); }
      if (c % 50 === 0 && c) { handed++; check(realSim.hashState(unpackState(s[i].exportState())) === s[i]._debug.hashAt(c), `${name}: exportState at ${c}`); }
    }
  }
  const { mine, theirs } = s[0]._debug.inputs, truth = realSim.createState(L), real = [];
  let wrong = 0, seen = 0;
  const c = Math.min(s[0]._debug.confirmed, s[1]._debug.confirmed);
  for (let f = 0; f < c; f++) {
    realSim.step(L, truth, mine[f], theirs[f]);
    for (const e of truth.events) if (e.e === 'die' || e.e === 'win') real.push(e.e + (e.p ?? ''));
    const h = realSim.hashState(truth);
    for (const m of hashes) if (m.has(f + 1)) { seen++; if (m.get(f + 1) !== h) wrong++; }
  }
  check(c >= frames && wrong === 0 && seen > c, `${name}: ${wrong} of ${seen} confirmed hashes differ from the plain sim`);
  check(s[0].stats.desyncs + s[1].stats.desyncs === 0, `${name}: desync`);
  check(handed > 4, `${name}: exportState checked`);
  console.log(`${name.padEnd(52)} true [${real}] shown fire [${ev[0]}] water [${ev[1]}] held ${s[0].stats.held}/${s[1].stats.held} depth<=${s[0].stats.maxRollback}/${s[1].stats.maxRollback}`);
  return { ev, ends, real, s, truth };
}

if (part === 'pools') {
  const RIGHT = 2, LEFT = 1, UP = 4;
  const grid = (floor, marks) => Array.from({ length: 22 }, (_, y) => (y === 0 || y === 21 ? '#'.repeat(36) : y === 20 ? floor : y === 19 ? marks : '#' + '.'.repeat(34) + '#'));
  const pools = [8, 15, 22, 29];
  const lv = (kind) => { let f = '#'.repeat(36); for (const x of pools) f = f.slice(0, x) + kind + kind + f.slice(x + 2); return realSim.compileLevel({ id: 98, theme: 'temple', map: grid(f, '#1.2' + '.'.repeat(27) + '3..4#'), entities: [] }); };
  // Runs to and fro over all pools and jumps each one in time, except the visits listed in `skip`.
  const runner = (who, skip = []) => {
    let dir = RIGHT, hold = 0, visit = 0, near = false;
    return (st) => {
      const p = st.p[who], cx = p.x + 11;
      if (st.status !== 'play') { dir = RIGHT; hold = 0; near = false; return 0; }
      if (cx > 33 * 32) dir = LEFT; else if (cx < 3 * 32) dir = RIGHT;
      const gap = Math.min(...pools.map((x) => (dir === RIGHT ? x * 32 - cx : cx - (x + 2) * 32)).filter((d) => d > -40));
      const close = gap > 0 && gap < 16;
      if (close && !near && p.ground) { visit++; if (!skip.includes(visit)) hold = 8; }
      near = close;
      return dir | (hold-- > 0 ? UP : 0);
    };
  };
  const idle = () => 0;
  const nets = [['160 ms', { min: 75, jitter: 10, loss: 0 }], ['160 ms, 5% loss', { min: 75, jitter: 10, loss: 0.05 }], ['160 ms relay', { min: 75, jitter: 10, loss: 0, relayMs: 45 }], ['300 ms', { min: 140, jitter: 30, loss: 0.05 }]];
  for (const [n, link] of nets) for (const who of [1, 0]) {
    const L = lv(who ? 'L' : 'W'), me = 1 - who, bots = (skip) => (who ? [idle, runner(1, skip)] : [runner(0, skip), idle]);
    const a = duel(`${who ? 'water' : 'fire'} jumps every pool, ${n}`, L, link, 40 + who, bots(), 1500);
    check(a.real.length === 0, `${n}: the bot was meant to survive`);
    check(a.ends[me].length === 0 && a.ev[me].length === 0, `${n}: partner's screen showed ${a.ends[me]} ${a.ev[me]} although nobody died`);
    check(a.ends[who].length === 0 && a.ev[who].length === 0, `${n}: own screen showed ${a.ends[who]}`);
    check(a.s[me].stats.held > 0, `${n}: the guess never walked into a pool, so this proves nothing`);
    const b = duel(`${who ? 'water' : 'fire'} misses two jumps, ${n}`, L, link, 50 + who, bots([3, 7]), 1500);
    check(b.real.length === 2, `${n}: expected two real deaths, got ${b.real}`);
    for (const i of [0, 1]) {
      check(b.ev[i].join() === b.real.join(), `${n}: side ${i} showed [${b.ev[i]}] for [${b.real}]`);
      check(b.ends[i].join() === 'dead,play,dead,play', `${n}: side ${i} went through ${b.ends[i]}`);
      check(b.s[i].state.deaths === 2, `${n}: side ${i} counts ${b.s[i].state.deaths} deaths`);
    }
  }
  // Both stand in their doors; water steps out at the last moment three times, then stays.
  for (const [n, link] of nets) {
    const L = realSim.compileLevel({ id: 97, theme: 'temple', map: grid('#'.repeat(36), '#..1....3....4....2' + '.'.repeat(16) + '#'), entities: [] });
    const mid = (i) => L.doors[i].x + L.doors[i].w / 2;
    const to = (p, x) => (p.x + 11 < x - 5 ? RIGHT : p.x + 11 > x + 5 ? LEFT : 0);
    let out = 0, away = 0;
    const water = (st) => {
      const p = st.p[1];
      if (st.status !== 'play') return 0;
      if (away > 0) { away--; return RIGHT; }
      if (out < 3 && p.door >= 0.84) { out++; away = 25; return RIGHT; }
      return to(p, mid(1));
    };
    const a = duel(`water leaves the door three times, ${n}`, L, link, 60, [(st) => to(st.p[0], mid(0)), water], 700);
    check(a.real.join() === 'win', `door ${n}: truth is ${a.real}`);
    for (const i of [0, 1]) check(a.ev[i].join() === 'win' && a.ends[i].join() === 'won' && a.s[i].confirmedStatus === 'won', `door ${n}: side ${i} showed [${a.ev[i]}] and went ${a.ends[i]}`);
    check(a.s[0].stats.held > 0, `door ${n}: no win was ever guessed, so this proves nothing`);
  }
}

// ---------- stale packets, and handing a level to a reloaded page ----------
if (part === 'pools') {
  vt = 1000; console.warn = realWarn;
  const L = suites[1][2], net = makeLink(rng(1), { min: 40, jitter: 20, loss: 0.05 });
  const mk = (me, id, from) => createSession({ L, sim: realSim, me, room: net.rooms[me], startId: id, fromState: from });
  const k = [player(rng(2)), player(rng(3))];
  let a = mk(0, 1), b = mk(1, 1);
  const go = (n) => { for (let i = 0; i < n * 16; i++) { vt++; net.deliver(); if (i % 16 === 0) { a.tick(k[0]()); b.tick(k[1]()); } } };
  go(600);
  const from = a.exportState(), before = realSim.hashState(unpackState(from));
  check(before === a._debug.hashAt(a._debug.confirmed), 'exportState keeps the hash');
  a.destroy(); b.destroy();
  a = mk(0, 2, from); go(20); b = mk(1, 2, JSON.parse(JSON.stringify(from)));   // old id-1 packets are still in flight here
  go(900);
  const c = Math.min(a._debug.confirmed, b._debug.confirmed);
  check(c > 700 && a._debug.hashAt(c) === b._debug.hashAt(c) && a._debug.hashAt(c) !== null && a.stats.desyncs === 0, 'handover: both sides continue in sync');
  check(a.state.total > 1200, 'handover: continued from the old frame');
  console.log(`handover after reload: continued to total=${a.state.total}, in sync at frame ${c}`);
}

// ---------- local play ----------
if (part === 'pools') {
  const L = suites[1][2], s = createSession({ L, sim: realSim, me: 0, room: null });
  const t = realSim.createState(L), k = player(rng(9)), q = player(rng(10));
  let n = 0, m = 0;
  for (let i = 0; i < 3000; i++) { const x = k(), y = q(); s.tick(x, y); realSim.step(L, t, x, y); n += s.takeEvents().length; m += t.events.length; }
  check(realSim.hashState(t) === realSim.hashState(s.state) && n === m && n > 10, 'local play');
}

console.log(failed ? `${failed} FAILURES` : 'part ok');
process.exit(failed ? 1 : 0);
