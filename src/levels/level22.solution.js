// Proof run for level 22. Crates are looked up by id, everything else by type and cell.
const crate = (c, id) => c.ent(c.L.ents.findIndex((d) => d.type === 'box' && d.id === id));
const boxX = (b) => (b.x + 15) / 32 - 0.5;
const find = (c, type, x, y) => c.ent(c.L.ents.findIndex((d) => d.type === type && d.x === x && d.y === y));
const lit = (c, y) => find(c, 'lantern', 17, y).lit;
const heart = (c) => c.ent(c.L.ents.findIndex((d) => d.type === 'heart')).got;
// true once fn has held for n steps
const stays = (fn, n = 15) => { let k = 0; return () => (k = fn() ? k + 1 : 0) > n; };
// The crate has been blown to column x or beyond (x > 17: to her side).
const landed = (c, id, x) => stays(() => (x > 17 ? boxX(crate(c, id)) > x - 0.15 : boxX(crate(c, id)) < x + 0.15));
// Walk into a portal: on until the other end.
function* enter(c, dir) { let n = 0; const x = c.x; for (;;) { const r = c.x; yield dir; if (Math.abs(c.x - r) > 5) break; if (++n > 600) throw new Error(`no portal from ${x}`); } yield* c.land(); }
// Shove the crate until its centre is at x (from whichever side of it we are on).
function* shove(c, b, x) { const d = x > boxX(b) ? 2 : 1; let n = 0; while (d === 2 ? boxX(b) < x : boxX(b) > x) { if (++n > 700) throw new Error(`crate stuck at ${boxX(b).toFixed(2)}`); yield d; } }
// From the floor over the crate at the foot of a ledge (dir = -1: ledge on the left) up to column x.
function* climb(c, b, dir, x) {
  yield* c.go(boxX(b) - dir * 1.6); yield* c.jump(boxX(b)); yield* c.go(boxX(b));
  if (c.p.y + 44 > b.y + 2) throw new Error('missed the crate');
  yield* c.jump(x);
}

// ---- room 1
function* f1(c) {
  yield* c.go(8.4); yield* c.jump(11.8); yield* c.go(12.4); yield* c.jump(15); yield* c.go(15); // onto the counter plate
  yield* c.until(landed(c, 'one', 23.5));
  yield* c.run(13.4); yield* c.land(11.5); yield* f1up(c);
}
function* f1up(c) { yield* c.go(7); yield* c.jump(5); yield* c.go(4.9); yield* c.jump(3); yield* enter(c, 1); }
function* w1(c) {
  const b = crate(c, 'one');
  yield* c.go(27); yield* c.until(landed(c, 'one', 23.5));
  yield* c.go(25.2); yield* c.jump(21.8); yield* c.jump(21.9);
  yield* shove(c, b, 29.95); yield* climb(c, b, 1, 31.5); yield* enter(c, 2);
}
// ---- room 2
function* f2give(c) { yield* c.go(15.7); yield* c.until(() => lit(c, 12)); yield* c.go(14); yield* c.until(landed(c, 'two', 25.5)); }
function* f2hold(c) { // over the pool and onto the plate of her gate
  yield* c.run(13.6); yield* c.jump(10.8); yield* c.go(7.1); yield* c.jump(7); yield* c.go(6);
  yield* c.until(stays(() => c.orow() < 7, 40), 3600); // really gone, not just a guess on a slow line
}
function* f2up(c) {
  const b = crate(c, 'two');
  yield* c.go(boxX(b) - 1.4); yield* c.jump(boxX(b) + 1.4); yield* shove(c, b, 5.05); yield* climb(c, b, -1, 3.6); yield* enter(c, 1);
}
function* w2climb(c) {
  const b = crate(c, 'two');
  yield* c.until(landed(c, 'two', 25.5)); yield* c.run(20.3); yield* c.jump(23.1);
  yield* shove(c, b, 28.95); yield* climb(c, b, 1, 30.6);
}
function* w2back(c) { yield* c.go(31); yield* c.until(landed(c, 'two', 8.5)); yield* w2leave(c); }
function* w2leave(c) { yield* c.until(() => c.on('D')); yield* c.until(() => find(c, 'platform', 32, 10).y < 8.2 * 32); yield* enter(c, 2); }
// ---- room 3
function* f3(c) {
  const b = crate(c, 'three');
  yield* c.go(15.7); yield* c.until(() => lit(c, 6)); yield* c.until(landed(c, 'three', 8.5), 3600);
  yield* c.run(13.6); yield* c.jump(11);
  yield* f3up(c, b);
}
function* f3up(c, b) {
  yield* shove(c, b, 4.05); yield* climb(c, b, -1, 3); yield* c.go(3);
  yield* c.until(landed(c, 'three', 25.5)); yield* c.go(2.1);
  yield* home(c, 1, 1);
}
// Up the wind once the plate is held, then to the heart and the door.
function* home(c, x, side) {
  yield* c.until(stays(() => c.on('K')), 3600);
  let n = 0; while (c.row > 1.5) { if (++n > 600) throw new Error('no lift'); yield c.toward(x); }
  const t = side > 0 ? 4 : 31; while (!c.p.ground) yield c.toward(t);
  yield* c.go(side > 0 ? 16 : 18); yield* c.until(() => heart(c)); yield* c.exit();
}
function* w3give(c) { yield* c.go(20); yield* c.until(landed(c, 'three', 8.5)); }
function* w3(c) {
  yield* c.until(() => lit(c, 6)); yield* w3give(c); yield* w3wait(c); yield* w3up(c);
}
function* w3wait(c) { // the white gem while he climbs
  yield* c.run(20.3); yield* c.jump(23.1); yield* c.go(28); yield* c.jump(28);
  yield* c.until(landed(c, 'three', 25.5), 3600);
}
function* w3up(c) {
  const b = crate(c, 'three');
  if (c.x > boxX(b)) { yield* c.go(boxX(b) + 1.4); yield* c.jump(boxX(b) - 1.35); }
  yield* shove(c, b, 30.95); yield* climb(c, b, 1, 32); yield* c.go(32);
  yield* c.until(landed(c, 'three', 8.5)); yield* home(c, 34, -1);
}

export function* fire(c) { yield* f1(c); yield* f2give(c); yield* f2hold(c); yield* f2up(c); yield* f3(c); }
export function* water(c) { yield* w1(c); yield* c.go(18.3); yield* c.until(() => lit(c, 12)); yield* w2climb(c); yield* w2back(c); yield* c.go(18.3); yield* w3(c); }

// ---- plausible mistakes
const alive = (c) => c.s.deaths > 0 && c.s.status === 'play';
// Out of home again: drop through the half of the hole without wind, onto the ledge.
function* down(c, side) { yield* c.run(side > 0 ? 2.15 : 32.85); yield* c.land(side > 0 ? 2.3 : 32.7); }
function* rise(c, side) { // up, and stop just inside home
  yield* c.until(stays(() => c.on('K')), 3600);
  let n = 0; while (c.row > 1.5) { if (++n > 600) throw new Error('no lift'); yield c.toward(side > 0 ? 1 : 34); }
  while (!c.p.ground) yield c.toward(side > 0 ? 4 : 31); yield* c.go(side > 0 ? 4 : 31);
}
export const mistakes = {
  // Room 2: Ishir takes the crate for himself and leaves. Lia is stuck behind her gate, so he comes back and gives it away.
  ishirLeavesFirst: {
    *fire(c) {
      const b = crate(c, 'two');
      yield* f1(c); yield* c.go(15.7); yield* c.until(() => lit(c, 12)); yield* c.run(13.6); yield* c.jump(10.8);
      yield* shove(c, b, 5.05); yield* climb(c, b, -1, 3.6); yield* enter(c, 1); yield* c.go(14.9); yield* c.wait(60);
      yield* enter(c, 2); yield* c.run(5.2); yield* c.land(7); yield* c.go(10.9); yield* c.jump(14.4); yield* c.go(14);
      yield* c.until(landed(c, 'two', 25.5)); yield* f2hold(c); yield* f2up(c); yield* f3(c);
    },
    water,
  },
  // Room 3: Lia climbs first, since the crate stands at her ledge. Her wind works, but Ishir has to take the crate off the plate.
  liaGoesHomeFirst: {
    *fire(c) { yield* f1(c); yield* f2give(c); yield* f2hold(c); yield* f2up(c); yield* f3(c); },
    *water(c) {
      const b = crate(c, 'three');
      yield* w1(c); yield* c.go(18.3); yield* c.until(() => lit(c, 12)); yield* w2climb(c); yield* w2back(c); yield* c.go(18.3); yield* c.until(() => lit(c, 6));
      yield* c.run(20.3); yield* c.jump(23.1); yield* c.go(28); yield* c.jump(28);
      yield* shove(c, b, 30.9); yield* climb(c, b, 1, 32); yield* c.go(32); yield* c.until(landed(c, 'three', 8.5)); yield* rise(c, -1);
      yield* c.until(landed(c, 'three', 25.5), 3600); yield* down(c, -1); yield* c.run(30.6); yield* c.land(28); yield* w3up(c);
    },
  },
  // Room 3: Lia sends the crate from the counter while Ishir is up, he rides home and she has no step. He drops back and sends it again.
  liaForgetsToClimb: {
    *fire(c) {
      const b = crate(c, 'three');
      yield* f1(c); yield* f2give(c); yield* f2hold(c); yield* f2up(c); yield* c.go(15.7); yield* c.until(() => lit(c, 6)); yield* c.until(landed(c, 'three', 8.5), 3600);
      yield* c.run(13.6); yield* c.jump(11); yield* shove(c, b, 4.05); yield* climb(c, b, -1, 3); yield* c.go(3);
      yield* c.until(landed(c, 'three', 25.5)); yield* c.go(2.1); yield* rise(c, 1); yield* c.wait(60);
      yield* down(c, 1); yield* c.run(3.6); yield* c.land(6); yield* c.go(7.5); yield* c.jump(11); yield* f3up(c, b);
    },
    *water(c) {
      yield* w1(c); yield* c.go(18.3); yield* c.until(() => lit(c, 12)); yield* w2climb(c); yield* w2back(c); yield* c.go(18.3); yield* c.until(() => lit(c, 6));
      yield* w3give(c); yield* c.go(18.6); yield* c.until(landed(c, 'three', 25.5), 3600); yield* w3give(c); yield* w3wait(c); yield* w3up(c);
    },
  },
  // Room 2, after the first lantern: Ishir walks off the counter into the water.
  ishirFallsIntoTheWater: {
    *fire(c) {
      yield* f1(c); yield* f2give(c); yield* c.run(13); while (c.s.deaths === 0) yield c.toward(12.5);
      yield* c.until(() => alive(c)); yield* c.wait(20); yield* f2give(c); yield* f2hold(c); yield* f2up(c); yield* f3(c);
    },
    *water(c) {
      yield* w1(c); yield* c.go(18.3); yield* c.until(() => alive(c)); yield* c.wait(20);
      yield* w2climb(c); yield* w2back(c); yield* c.go(18.3); yield* w3(c);
    },
  },
};
