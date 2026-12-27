// node tools/play.js N [--trace]   Runs the scripted solution of level N and reports the result.
import { play, dump } from './bot.js'; import { validate } from './validate.js'; import { createState, compileLevel } from '../src/sim.js';
const n = String(process.argv[2]).padStart(2, '0'), trace = process.argv.includes('--trace');
const level = (await import(`../src/levels/level${n}.js`)).default; const errs = validate(level);
if (errs.length) { console.log('INVALID LEVEL\n ' + errs.join('\n ')); process.exitCode = 1; }
if (process.argv.includes('--map')) { const L = compileLevel(level); console.log(dump(L, createState(L))); process.exit(); }
const sol = await import(`../src/levels/level${n}.solution.js`); const r = play(level, sol, { trace });
console.log(`level ${n} "${level.name}": ${r.ok ? 'WON' : 'FAILED: ' + r.reason} in ${(r.steps / 60).toFixed(1)}s (par ${level.par}), gems ${r.gems}/${r.gemsTotal}, heart ${r.hearts}/${r.heartsTotal}`);
if (!r.ok || r.gems < r.gemsTotal || r.hearts < r.heartsTotal) { console.log(dump(r.L, r.s)); process.exitCode = 1; }
