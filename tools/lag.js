// Online play without a network: each bot acts on the state its own screen would show, where the partner's last frames are guessed,
// and its keys count a few frames later.   node tools/lag.js <level> [delay] [guessed]
import { compileLevel, createState, cloneState, step } from '../src/sim.js';
import { controller } from './bot.js';
const n = +process.argv[2], nn = String(n).padStart(2, '0'), sets = process.argv[3] ? [[+process.argv[3], +(process.argv[4] || 3)]] : [[2, 2], [3, 3], [3, 6], [4, 8]];
const level = (await import(`../src/levels/level${nn}.js`)).default, sol = await import(`../src/levels/level${nn}.solution.js`), L = compileLevel(level);
let bad = 0;
for (const [delay, guess] of sets) {
  const inp = [Array(delay).fill(0), Array(delay).fill(0)], seen = [null, null], past = [createState(L)]; // past[f] = true state before frame f
  const gens = [sol.fire, sol.water].map((f, i) => f(controller(L, { get s() { return seen[i]; } }, i))); let err = '', f = 0;
  for (; f < 60 * 240 && !err; f++) {
    const known = Math.max(0, f + 1 - guess);           // frames of the partner that have arrived
    const next = [0, 0];
    for (let i = 0; i < 2; i++) {
      const s = cloneState(past[known]), last = known ? inp[1 - i][known - 1] : 0;
      for (let k = known; k < f + delay; k++) { const mine = inp[i][k] ?? 0, his = k < known ? inp[1 - i][k] : last; step(L, s, i ? his : mine, i ? mine : his); } // up to the state its keys will meet
      seen[i] = s; if (s.p.some((p) => p.dead)) continue;
      try { const r = gens[i].next(); next[i] = r.done ? 0 : r.value | 0; } catch (e) { err = e.message; }
    }
    inp[0].push(next[0]); inp[1].push(next[1]);
    const t = cloneState(past[f]); step(L, t, inp[0][f], inp[1][f]); past.push(t); past[f - 40] = undefined;
    if (t.deaths || t.status === 'dead') err ||= `${t.p[0].dead ? 'fire' : 'water'} died`; if (t.status === 'won') break;
  }
  const s = past[past.length - 1], ok = s.status === 'won'; if (!ok) bad++;
  const col = (p) => ((p.x + 11) / 32 - 0.5).toFixed(2) + ',' + ((p.y + 44) / 32 - 1).toFixed(2);
  console.log(`level ${n} delay ${delay} guessed ${guess}: ${ok ? 'won' : 'FAIL ' + (err || 'ran out of time')} ${(f / 60).toFixed(1)}s, gems ${s.gems.filter(Boolean).length}/${s.gems.length}, deaths ${s.deaths}` + (ok ? '' : ` | fire ${col(s.p[0])} water ${col(s.p[1])} crates ${L.ents.flatMap((d, k) => (d.type === 'box' ? [((s.e[k].x - 1) / 32).toFixed(2)] : [])).join(' ')}`));
}
process.exitCode = bad ? 1 : 0;
