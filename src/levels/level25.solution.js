// Proof run for level 25. Crates are looked up by id, doors and the rest by type and cell.
const at = (c, type, x, y) => c.L.ents.findIndex((d) => d.type === type && d.x === x && d.y === y);
const open = (c, x, y) => { const k = at(c, 'platform', x, y), d = c.L.ents[k]; return () => Math.abs(c.ent(k).y - (d.py + d.dy * 32)) < 2; };
const shut = (c, x, y) => { const k = at(c, 'platform', x, y), d = c.L.ents[k]; return () => Math.abs(c.ent(k).y - d.py) < 2; };
const boxK = (c, id) => c.L.ents.findIndex((d) => d.id === id);
const boxX = (c, id) => (c.ent(boxK(c, id)).x + 15) / 32 - 0.5;
const boxRow = (c, id) => c.ent(boxK(c, id)).y / 32;
const lit = (c, x, y) => c.ent(at(c, 'lantern', x, y)).lit;
const heart = (c) => c.ent(at(c, 'heart', 27, 6)).got;

// Push a crate to column x (jumping over it first if need be) and step back a little.
function* push(c, id, x, back = 1.3) {
  const b = () => boxX(c, id), s = Math.sign(x - b());
  if ((b() - c.x) * s < 0) { yield* c.go(b() + s * 1.4); yield* c.jump(b() - s * 1.5); }
  let n = 0;
  while ((x - b()) * s > 0.1) { if (++n > 900) throw new Error(`crate ${id} is stuck at ${b().toFixed(2)}`); yield s > 0 ? 2 : 1; }
  if (back) yield* c.go(b() - s * back);
}
const hop = function* (c, from, to) { yield* c.go(from); yield* c.jump(to); };
function* ride(c, from, row, x) { yield* c.go(from); yield* c.until(() => c.row < row, 300); while (!c.p.ground) yield c.toward(x); yield* c.go(x); }

// ---- bottom
function* fire1(c) {
  yield* push(c, 'k0', 13);
  yield* c.until(open(c, 17, 19)); yield* hop(c, 11.6, 14.6); yield* hop(c, 14.4, 14.4);
  yield* hop(c, 19.6, 21.5); yield* hop(c, 22, 24.6); yield* c.go(25.3); yield* c.go(28);
  yield* ride(c, 33.3, 13.2, 31.4); yield* c.until(() => lit(c, 31, 13));
}
function* water1(c) {
  yield* c.until(open(c, 17, 19)); yield* hop(c, 10.3, 11); yield* hop(c, 11.6, 14.6);
  yield* hop(c, 19.6, 21.5); yield* c.run(23); yield* c.land(); yield* c.go(28.6); yield* hop(c, 29, 29); yield* hop(c, 30, 30);
  yield* ride(c, 33.3, 13.2, 31); yield* c.until(() => lit(c, 31, 13));
}
// ---- middle
const inLock = (c) => c.ox() > 14 && c.ox() < 19;
function* fire2(c) {
  yield* push(c, 'k', 25); yield* c.until(() => inLock(c));
  yield* push(c, 'k', 22.5); yield* hop(c, 23.5, 23.5);                                       // light again: A shuts, B opens
  yield* c.until(() => c.ox() < 9.4); yield* c.until(open(c, 20, 12));
  yield* fireB(c);
}
function* fireB(c) {
  yield* push(c, 'k', 17);                                         // the crate comes along
  yield* c.until(() => c.ox() > 9.8 || c.orow() < 12.9); yield* c.until(shut(c, 20, 12)); yield* c.until(open(c, 13, 12));
  yield* push(c, 'k', 11.2);
  yield* c.until(() => boxX(c, 'k') < 8.1); yield* c.until(() => c.orow() < 11); yield* c.until(open(c, 13, 12));
  yield* hop(c, 12, 9); yield* hop(c, 9.3, 8); yield* c.jump(6.5);
  yield* c.until(() => c.orow() < 8); yield* ride(c, 4, 7.2, 6.6); yield* c.until(() => lit(c, 7, 7));
}
function* water2a(c) {
  yield* c.until(open(c, 20, 12)); yield* hop(c, 26.5, 23.9); yield* hop(c, 24, 21.4); yield* c.go(17);
  yield* c.until(open(c, 13, 12)); yield* c.go(12); yield* hop(c, 11.5, 9.6); yield* c.go(9);
}
function* water2b(c) {
  yield* c.until(() => boxX(c, 'k') < 18); yield* c.go(9.9);
  yield* c.until(() => boxX(c, 'k') < 11.3 && c.ox() > 12.3);
  yield* push(c, 'k', 8, 0);
  for (let n = 0; c.row > 11 && n < 4; n++) { if (c.x > boxX(c, 'k')) yield* c.go(boxX(c, 'k') + 1.4); yield* c.jump(boxX(c, 'k')); yield* c.go(boxX(c, 'k')); yield* c.jump(6.5); } // again if the hop missed
  yield* ride(c, 4, 7.2, 7.2); yield* c.until(() => lit(c, 7, 7));
}
const water2 = function* (c) { yield* water2a(c); yield* water2b(c); };
// ---- top
function* fire3(c) {
  yield* c.go(10); yield* c.go(13.9); yield* c.until(open(c, 15, 6)); yield* c.go(19.4); yield* hop(c, 19, 19); yield* c.go(15.9);
  yield* c.until(() => boxRow(c, 'x') > 6.9); yield* push(c, 'x', 21);
  yield* c.until(() => c.ox() > 24.2); yield* push(c, 'x', 23.4);
  yield* hop(c, 22, 25); yield* c.go(26.6); yield* c.until(() => heart(c));
  yield* c.until(open(c, 29, 6)); yield* hop(c, 31.6, 32); yield* c.exit();
}
function* water3(c) {
  yield* ride(c, 1, 3.1, 3.2); yield* c.go(8); yield* c.jump(9); yield* c.go(9.9);
  yield* water3b(c);
}
function* water3b(c) {
  yield* push(c, 'x', 13); yield* c.until(() => c.ox() > 15.8);
  const q = c.L.gems.findIndex((g) => g.x === 19.5 * 32 && g.y === 6.5 * 32); yield* c.until(() => c.s.gems[q] && c.ox() > 15.5 && c.ox() < 16.2); // he waits on the left of the hole
  let n = 0; while (boxRow(c, 'x') < 3.5) { if (++n > 600) throw new Error('crate x does not fall'); yield 2; }
  yield* c.go(16); yield* c.until(open(c, 23, 2)); yield* c.jump(19.3); yield* c.go(25); yield* c.go(27.4); yield* c.until(() => heart(c));
  yield* c.until(open(c, 29, 6)); yield* c.exit();
}
const seq = (...legs) => function* (c) { for (const f of legs) yield* f(c); };
export const fire = seq(fire1, fire2, fire3);
export const water = seq(water1, water2, water3);

// ---- plausible mistakes; each must still end in a win
const up = (c) => () => c.s.deaths > 0 && c.s.status === 'play';
export const mistakes = {
  // Lia walks into the lava behind the first lantern.
  deathAfterLantern1: {
    fire: seq(fire1, function* (c) { yield* c.until(up(c)); }, fire2, fire3),
    water: seq(water1, function* (c) { yield* hop(c, 29.6, 26.6); while (!c.s.deaths) yield 1; yield* c.until(up(c)); }, water2, water3),
  },
  // Lia drops down the hole into the lava behind the second lantern.
  deathAfterLantern2: {
    fire: seq(fire1, fire2, function* (c) { yield* c.until(up(c)); }, fire3),
    water: seq(water1, water2, function* (c) {
      yield* ride(c, 1, 3.1, 3.2); yield* c.go(8); yield* c.jump(9); yield* hop(c, 9.9, 12.5); while (!c.s.deaths) yield 2; yield* c.until(up(c));
    }, water3),
  },
  // Both slip through the airlock without the crate, see the ledge, and have to go back for it.
  crateLeftBehind: {
    fire: seq(fire1, function* (c) {
      yield* push(c, 'k', 25); yield* c.until(() => inLock(c)); yield* push(c, 'k', 22.5);
      yield* c.until(() => c.ox() < 9.4); yield* c.until(open(c, 20, 12)); yield* c.jump(21); yield* c.go(17);
      yield* c.until(shut(c, 20, 12)); yield* c.until(open(c, 13, 12)); yield* c.go(12); yield* c.wait(60); yield* c.go(17);
      yield* c.until(open(c, 20, 12)); yield* c.go(21.1); yield* c.jump(24);
    }, (c) => fireB(c), fire3),
    water: seq(water1, function* (c) {
      yield* water2a(c); yield* c.until(() => inLock(c)); yield* c.go(9.9); yield* c.until(() => c.ox() < 12.3); yield* c.until(() => c.ox() > 16.5); yield* c.go(9);
    }, (c) => water2b(c), water3),
  },
  // Lia drops the crate before Ishir is through his door: nobody can reach it, she rings the bell.
  droppedTooEarly: {
    fire: seq(fire1, fire2, function* (c) { yield* c.go(10); yield* c.until(() => boxRow(c, 'x') > 6.9); yield* c.until(() => boxRow(c, 'x') < 4); }, fire3),
    water: seq(water1, water2, function* (c) {
      yield* ride(c, 1, 3.1, 3.2); yield* c.go(8); yield* c.jump(9); yield* c.go(9.9);
      while (boxRow(c, 'x') < 3.5) yield 2;
      yield* c.wait(40); yield* c.go(10); yield* c.jump(10); yield* c.until(() => boxRow(c, 'x') < 4);
      yield* c.go(9.9);
    }, (c) => water3b(c)),
  },
};
