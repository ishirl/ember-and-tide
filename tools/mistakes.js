// node tools/mistakes.js N   Plays the scripts in `mistakes`: a plausible wrong move first, and it must still be won.
import { play, dump } from './bot.js';
const n = String(process.argv[2]).padStart(2, '0'), level = (await import(`../src/levels/level${n}.js`)).default, { mistakes = {} } = await import(`../src/levels/level${n}.solution.js`);
let bad = 0; for (const [name, sol] of Object.entries(mistakes)) { const r = play(level, sol, { mayDie: true, trace: process.argv.includes('--trace') }); if (!r.ok) { bad++; console.log(dump(r.L, r.s)); } console.log(`level ${n} mistake "${name}": ${r.ok ? 'recovered and won' : 'FAILED: ' + r.reason} in ${(r.steps / 60).toFixed(1)}s, deaths ${r.s.deaths}`); }
console.log(`${Object.keys(mistakes).length - bad}/${Object.keys(mistakes).length} mistakes recovered`); process.exitCode = bad ? 1 : 0;
