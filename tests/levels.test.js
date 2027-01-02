// Plays every level with its scripted solution and writes the inputs to tests/out for the browser replay.
import { play } from '../tools/bot.js'; import { validate } from '../tools/validate.js'; import { LEVELS } from '../src/levels/index.js';
import { mkdirSync, writeFileSync } from 'node:fs';
const out = new URL('./out/', import.meta.url); mkdirSync(out, { recursive: true }); let bad = 0;
if (LEVELS.length !== 30) { bad++; console.log('FAIL expected 30 levels'); }
for (const [i, level] of LEVELS.entries()) {
  if (level.soon) { console.log(`soon ${i + 1} ${level.name}`); continue; }
  const n = String(i + 1).padStart(2, '0'), errs = validate(level); if (level.id !== i + 1) errs.push(`id is ${level.id}`);
  const r = play(level, await import(`../src/levels/level${n}.solution.js`));
  const ok = r.ok && !errs.length && r.gems === r.gemsTotal && r.hearts === r.heartsTotal && r.heartsTotal === 1 && r.steps / 60 <= level.par; if (!ok) bad++;
  writeFileSync(new URL(`replay${n}.json`, out), JSON.stringify({ level: i + 1, inputs: r.inputs }));
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${n} ${level.name.padEnd(28)} ${(r.steps / 60).toFixed(1).padStart(5)}s par ${level.par} gems ${r.gems}/${r.gemsTotal} heart ${r.hearts}/${r.heartsTotal} ${r.reason} ${errs.join('; ')}`);
}
process.exit(bad ? 1 : 0);
