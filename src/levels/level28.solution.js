// Proof run for level 28. Everything is looked up by type and cell.
const T = 32;
const plat = (c, x, y) => c.L.ents.findIndex((d) => d.type === 'platform' && d.x === x && d.y === y);
// Is this mover all the way out?
const out = (c, x, y) => () => { const k = plat(c, x, y), d = c.L.ents[k], e = c.s.e[k]; return Math.abs(e.x - (d.x + d.dx) * T) < 0.5 && Math.abs(e.y - (d.y + d.dy) * T) < 0.5; };
const lit = (c, x) => () => c.s.e[c.L.ents.findIndex((d) => d.type === 'lantern' && d.x === x)].lit;
const heart = (c) => () => c.s.e[c.L.ents.findIndex((d) => d.type === 'heart')].got;
const box = (c) => c.s.e[c.L.ents.findIndex((d) => d.type === 'box')];
const boxX = (c) => (box(c).x + 15) / T - 0.5, boxRow = (c) => (box(c).y + 30) / T - 1;
const he = (c, a, b, r) => () => c.o.ground && c.ox() > a && c.ox() < b && Math.abs(c.orow() - r) < 0.35; // partner stands between columns a and b, feet in row r
const seq = (...legs) => function* (c) { for (const f of legs) yield* f(c); };

// ---- room 1
function* steps(c) { yield* c.go(3); yield* c.jump(1.6); if (!c.i) yield* c.jump(1); yield* c.go(2); yield* c.jump(4); }
function* fire1(c) { yield* steps(c); yield* c.go(5); yield* c.until(he(c, 10.7, 13.5, 20)); yield* c.until(out(c, 4, 17.1)); yield* c.go(10.5); yield* c.run(12); yield* c.land(12.6); yield* c.until(lit(c, 12)); }
function* water1(c) { yield* c.go(8.4); yield* c.jump(8.4); yield* c.until(out(c, 10, 18)); yield* c.go(11.1); yield* c.until(() => c.ox() > 9.6 && c.orow() > 19.8); yield* c.until(lit(c, 12)); }
// ---- room 2
function* fire2(c) {
  yield* c.go(13); yield* c.jump(14); yield* c.run(14.9); yield* c.land(15.3); yield* c.go(17); // holds the first bridge
  yield* c.until(he(c, 22.6, 24.4, 16)); yield* c.until(out(c, 20, 21.3)); yield* c.go(18); yield* c.jump(18); yield* c.until(out(c, 20, 21.3)); yield* c.go(24);
  yield* c.until(he(c, 15.5, 18.4, 16)); yield* c.until(out(c, 29, 21.3)); yield* c.go(26); yield* c.until(out(c, 29, 21.3)); yield* c.go(32);
  yield* c.until(() => c.ox() > 22.6 && c.orow() < 16.5); // she is across
}
function* toU0(c) { yield* c.go(13); yield* c.jump(14); yield* c.go(14); yield* c.jump(16.4); yield* c.go(18); }
function* water2(c, there) {
  if (!there) yield* toU0(c); yield* c.until(out(c, 17, 17.1)); yield* c.go(24); yield* c.until(he(c, 22.6, 25, 20)); yield* c.until(out(c, 17, 17.1));
  yield* c.go(18); yield* c.until(he(c, 31.6, 34, 20)); yield* c.until(out(c, 17, 17.1));
  yield* c.go(29);
}
// ---- up to the top lanes: from the end of the upper lane into the updraft, then steer left
function* wind(c, row, x) { // step or hop into it, rise until the feet are above `row`, steer to x
  while (!c.p.wind) yield c.p.ground && c.row < 20 && c.x > 31 ? 6 : 2;
  let n = 0; while (c.row > row - 0.6) { if (++n > 600) throw new Error('no lift'); yield c.air(33.6); } while (!c.p.ground) yield c.air(x);
}
function* mid(c) { yield* wind(c, 11.4, c.i ? 30.8 : 30); yield* c.go(c.i ? 29.8 : 28.6); yield* c.until(lit(c, 29)); }
// ---- room 3
function* fire3(c) {
  yield* c.go(25.6); yield* c.jump(22.6); yield* c.go(19.4); yield* c.jump(17); yield* c.run(16.1); yield* c.land(15.8); yield* c.go(14); // holds the bridge
  yield* c.until(he(c, 18, 20, 12)); yield* c.go(15.8); yield* c.jump(17); yield* c.jump(14.6); yield* c.go(15); yield* c.until(heart(c)); yield* c.go(14);
  yield* c.until(he(c, 1, 4.4, 12)); yield* c.until(out(c, 4, 9.1)); yield* c.go(12); yield* c.jump(12); yield* c.go(6); yield* c.exit();
}
function* crate(c) {
  yield* wind(c, 7.4, 30.8); yield* c.until(out(c, 21, 9));
  let m = 0; while (boxRow(c) < 9) { if (++m > 900) throw new Error('crate did not drop ' + boxX(c)); yield 1; } yield* c.until(() => boxRow(c) > 11.9);
  yield* c.run(19.4); yield* c.land(19); let n = 0; while (boxX(c) > 18.06) { if (++n > 200) throw new Error('crate stuck ' + boxX(c)); yield 1; }
}
function* water3(c) {
  yield* crate(c); yield* c.go(19.2); yield* c.until(() => c.orow() < 8.3 && c.ox() < 15.2); yield* c.jump(17); yield* c.jump(15.3); yield* c.until(heart(c)); yield* c.run(16); yield* c.land(15.8);
  yield* c.go(9); yield* c.until(out(c, 5, 13.3)); yield* c.exit();
}
export const fire = seq(fire1, fire2, mid, fire3);
export const water = seq(water1, water2, mid, water3);

// ---- plausible mistakes; each must still end in a win
const again = (c) => () => c.s.deaths > 0 && c.s.status === 'play';
const dropped = (c) => () => boxRow(c) > 11 && boxX(c) < 29;
const home = (c) => () => Math.abs(boxX(c) - 29) < 0.05 && boxRow(c) < 8.1;
export const mistakes = {
  // Lia walks off the upper lane before the bridge is there: she drops, wades back to the step and climbs up again.
  noBridgeYet: {
    fire: seq(fire1, function* (c) { yield* c.go(13); yield* c.until(() => c.orow() < 16.5 && c.ox() > 17); yield* c.until(() => c.orow() > 19.9 && c.ox() > 18); yield* c.until(he(c, 15.5, 18.4, 16)); }, fire2, mid, fire3),
    water: seq(water1, function* (c) { yield* toU0(c); yield* c.run(20.5); yield* c.land(); yield* c.go(15.2); yield* c.jump(14); yield* c.jump(16.4); yield* c.go(18); }, function* (c) { yield* water2(c, true); }, mid, water3),
  },
  // After the first lantern Ishir walks into her pool instead of waiting for the stone.
  deathInTheWater: {
    fire: seq(fire1, function* (c) { yield* c.go(13); yield* c.jump(14); while (!c.s.deaths) yield 2; yield* c.until(again(c)); }, fire2, mid, fire3),
    water: seq(water1, function* (c) { yield* c.go(12); yield* c.until(again(c)); }, water2, mid, water3),
  },
  // Lia shoves the crate over the edge before the bridge is out. The bell fetches it.
  crateOverTheEdge: {
    fire: seq(fire1, fire2, mid, function* (c) { yield* c.go(25.6); yield* c.until(dropped(c)); yield* c.until(home(c)); }, fire3),
    water: seq(water1, water2, mid, function* (c) {
      yield* wind(c, 7.4, 30.8); let n = 0; while (!dropped(c)()) { if (++n > 600) throw new Error('crate stays'); yield boxRow(c) < 8.5 && c.x > 28.8 ? 1 : 0; }
      yield* c.go(31); yield* c.jump(31); yield* c.until(home(c)); yield* c.go(31); yield* c.run(32.2);
    }, water3),
  },
  // Second lantern: Lia follows him below and steps into the lava.
  deathInTheLava: {
    fire: seq(fire1, fire2, mid, function* (c) { yield* c.until(again(c)); }, fire3),
    water: seq(water1, water2, mid, function* (c) { while (!c.s.deaths) yield c.x < 25.8 ? 5 : 1; yield* c.until(again(c)); }, water3),
  },
};
