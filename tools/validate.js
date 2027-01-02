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
    if (['button', 'lever', 'receiver', 'code'].includes(d.type)) d.chs.forEach((c) => src.add(c)); else (d.chs || []).forEach((c) => use.add(c));
    if (['button', 'lever', 'spring', 'lantern'].includes(d.type)) need(solid(d.x, d.y + 1), `${n} has no floor`);
    if (d.type === 'note') { need(d.text && d.w > 0, `${n}: needs text and w`); for (let c = Math.floor(d.x); c < d.x + d.w; c++) for (let r = Math.floor(d.y); r < d.y + 0.9; r++) need(!solid(c, r), `${n} runs into the wall at ${c},${r}`); }
    if (!['platform', 'crumble', 'balance', 'freeze', 'note'].includes(d.type)) need(!solid(d.x, d.y), `${n} is inside a wall`);
    if (d.type === 'code') d.seq.forEach((c) => use.add(c));
    if (d.type === 'freeze') for (let c = d.x; c < d.x + d.w; c++) need('LWG'.includes(at(c, d.y)), `${n}: no pool at ${c}`);
    if (d.type === 'bell') d.boxes.forEach((id) => need(L.ents.some((b) => b.type === 'box' && b.id === id), `${n}: no crate '${id}'`));
    if (d.twin) need(L.ents.filter((b) => b.twin === d.twin).length > 1, `${n}: twin '${d.twin}' is alone`);
    if (d.type === 'portal' && d.x3 !== undefined) need(!solid(d.x3, d.y3) && !solid(d.x3, d.y3 - 1), `${n} blocked third end`);
    if (d.type === 'portal') need(!solid(d.x2, d.y2) && !solid(d.x2, d.y2 - 1) && !solid(d.x, d.y - 1), `${n} blocked portal`);
  });
  for (const c of use) need(src.has(c), `channel ${c} has no source`); for (const c of src) need(use.has(c), `channel ${c} is never used`);
  L.gems.forEach((g) => need(!solid(g.x >> 5, g.y >> 5), 'gem in wall'));
  return errs;
}
