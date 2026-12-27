// node tools/robust.js N [runs]   Replays the solution with random hesitation to show that it doesn't depend on exact timing.
import { play } from './bot.js';
const n = String(process.argv[2]).padStart(2, '0'), runs = +(process.argv[3] || 40);
const level = (await import(`../src/levels/level${n}.js`)).default, sol = await import(`../src/levels/level${n}.solution.js`);
let seed = 12345; const rnd = () => (seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff;
// Hesitate only at natural stops (standing still on the ground with no key held), as a human would.
const slow = (f) => function* (c) { yield* c.wait((rnd() * 120) | 0); const g = f(c); for (;;) { const r = g.next(); if (r.done) return; yield r.value; if (!r.value && c.p.ground && !c.p.wind && Math.abs(c.p.vx) < 0.01 && rnd() < 0.01) yield* c.wait((rnd() * 90) | 0); } };
let ok = 0; const why = {};
for (let k = 0; k < runs; k++) { const r = play(level, { fire: slow(sol.fire), water: slow(sol.water) }); if (r.ok) ok++; else why[r.reason] = (why[r.reason] || 0) + 1; }
console.log(`level ${n}: ${ok}/${runs} hesitant runs won`, ok === runs ? '' : why); process.exitCode = ok === runs ? 0 : 1;
