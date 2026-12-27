import { compileLevel } from '../src/sim.js';
const SOL = '#IGLW<>';
export function validate(level) {
  const errs = []; let L; try { L = compileLevel(level); } catch (e) { return [e.message]; }
  const at = (c, r) => (L.tiles[r] || [])[c] ?? '#', solid = (c, r) => SOL.includes(at(c, r));
  const need = (ok, m) => { if (!ok) errs.push(m); };
  for (let c = 0; c < 36; c++) need(solid(c, 0) && solid(c, 21), `border open at col ${c}`);
  for (let r = 0; r < 22; r++) need(solid(0, r) && solid(35, r), `border open at row ${r}`);
  for (let r = 1; r < 21; r++) for (let c = 1; c < 35; c++) {
    const t = at(c, r);
    if (t === '/') { need(solid(c + 1, r) || at(c + 1, r) === '\\', `'/' at ${c},${r}: right neighbour must be solid`); need(solid(c, r + 1), `slope at ${c},${r} needs solid below`); }
    if (t === '\\') { need(solid(c - 1, r) || at(c - 1, r) === '/', `'\\' at ${c},${r}: left neighbour must be solid`); need(solid(c, r + 1), `slope at ${c},${r} needs solid below`); }
    if ('LWG'.includes(t)) need(!solid(c, r - 1), `pool at ${c},${r} is covered`);
  }
  level.map.forEach((row, r) => [...row].forEach((ch, c) => { if ('1234'.includes(ch)) { need(solid(c, r + 1), `marker ${ch} at ${c},${r} has no floor`); need(!solid(c, r - 1), `marker ${ch} at ${c},${r} needs 2 rows`); } }));
  const src = new Set(), use = new Set();
  L.ents.forEach((d, k) => {
    const n = `${d.type}#${k}(${d.x},${d.y})`;
    if (['button', 'lever', 'receiver'].includes(d.type)) d.chs.forEach((c) => src.add(c)); else (d.chs || []).forEach((c) => use.add(c));
    if (['button', 'lever', 'spring'].includes(d.type)) need(solid(d.x, d.y + 1), `${n} has no floor`);
    if (!['platform', 'crumble'].includes(d.type)) need(!solid(d.x, d.y), `${n} is inside a wall`);
    if (d.type === 'portal') need(!solid(d.x2, d.y2) && !solid(d.x2, d.y2 - 1) && !solid(d.x, d.y - 1), `${n} blocked portal`);
  });
  for (const c of use) need(src.has(c), `channel ${c} has no source`); for (const c of src) need(use.has(c), `channel ${c} is never used`);
  L.gems.forEach((g) => need(!solid(g.x >> 5, g.y >> 5), 'gem in wall'));
  return errs;
}
