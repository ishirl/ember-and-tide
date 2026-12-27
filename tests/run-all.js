import { spawnSync } from 'node:child_process'; import { readdirSync } from 'node:fs';
let bad = 0; for (const f of readdirSync(new URL('.', import.meta.url)).filter((f) => f.endsWith('.test.js')).sort()) { console.log('== ' + f); if (spawnSync(process.execPath, [new URL(f, import.meta.url).pathname], { stdio: 'inherit' }).status) bad++; }
console.log(bad ? `${bad} test file(s) FAILED` : 'all test files passed'); process.exit(bad ? 1 : 0);
