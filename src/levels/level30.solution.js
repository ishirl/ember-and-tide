// Proof run for level 30. Entities are looked up by type and cell so that edits to the level don't shift anything.
const T = 32;
const find = (c, type, x, y) => c.ent(c.L.ents.findIndex((d) => d.type === type && d.x === x && d.y === y));
const col = (b) => (b.x + 15) / T - 0.5;
const boat = (c) => find(c, 'box', 22, 14), shade = (c) => find(c, 'box', 20, 9), lift = (c) => find(c, 'platform', 2, 15);
const lit = (c, x, y) => () => find(c, 'lantern', x, y).lit;
const iced = (c, x, y) => () => find(c, 'freeze', x, y).on;
const open = (c, x, y) => () => find(c, 'platform', x, y).y < (y - 1.9) * T;
const calm = (c) => c.o.ground && Math.abs(c.o.vx) < 0.01;
// The partner stands on this crate.
const aboard = (c, b) => () => calm(c) && Math.abs(c.o.y + 44 - b.y) < 2 && Math.abs(c.ox() - col(b)) < 0.7;
function* push(c, bit, fn, max = 900) { let n = 0; while (!fn()) { if (++n > max) throw new Error(`${c.i ? 'water' : 'fire'}: push timed out: ${fn}`); yield bit; } }
function* spring(c, x, off) { yield* c.until(() => c.p.vy < -5, 200, c.toward(x)); const r = c.row; let n = 0; while (c.row > r - 5.6 + (x > 30 ? 1 : 0) && c.p.vy < 2 && n++ < 90) yield c.air(x); yield* c.land(off); }
function* board(c, b) { yield* c.jump(col(b), 5); yield* c.go(col(b)); }

// ---- floor 1
function* meet0(c) {
  yield* c.go(2); yield* c.until(() => c.on('w') && iced(c, 3, 21)() && calm(c));
  yield* c.run(9.7); yield* spring(c, 10, 12.3);
}
function* meet1(c) {
  yield* c.go(30.3); yield* c.jump(27.8); yield* c.go(23.2); yield* c.until(iced(c, 16, 21));
  yield* c.go(13); yield* c.until(() => c.orow() < 14.2 && c.o.ground);
  yield* c.go(11.2); yield* spring(c, 10, 12.8);
}
// ---- floor 2
function* nook(c) { yield* c.go(13.8); yield* c.run(12.3); yield* c.jump(8); yield* c.go(7); yield* c.jump(7); yield* c.go(6.4); yield* c.run(7.9); yield* c.jump(12.3); }
function* ferryA0(c) {
  yield* c.until(lit(c, 12, 14)); yield* nook(c); yield* crossA0(c);
}
function* crossA0(c) {
  const b = boat(c); yield* c.go(12.3);
  yield* c.until(() => col(b) < 14.2 && c.ox() < 13 && calm(c)); yield* board(c, b);
  yield* c.until(() => c.on('i') && calm(c)); yield* c.jump(25.2); // off on the far side
  yield* c.until(iced(c, 26, 15)); yield* c.go(32.9); yield* spring(c, 34, 31.6);
}
function* fetchA(c) { // over the water, over the crate, and back with it
  const b = boat(c);
  yield* c.go(20.7); yield* c.jump(23.4, 5); yield* c.go(23.3); yield* push(c, 1, () => col(b) < 13.9);
  yield* c.jump(12.3, 5); yield* c.go(12.5);
}
function* ferryA1(c) { yield* c.until(lit(c, 12, 14)); yield* crossA1(c); }
function* crossA1(c) {
  const b = boat(c);
  yield* fetchA(c); yield* c.until(aboard(c, b)); yield* push(c, 2, () => col(b) > 23.9);
  yield* c.until(() => c.ox() > 24.8); yield* c.jump(25.2, 5);
  yield* c.until(() => c.orow() < 9.3 && c.o.ground); yield* c.go(32.9); yield* spring(c, 34, 31.2);
}
// ---- floor 3
function* ferryB0(c) {
  const b = shade(c);
  yield* c.until(lit(c, 31, 9));
  yield* c.go(21.8); yield* c.jump(18.8, 5); yield* c.go(19); yield* push(c, 2, () => col(b) > 29.2);
  yield* c.jump(30.9, 5); yield* c.until(aboard(c, b)); yield* push(c, 1, () => col(b) < 20.3);
  yield* c.until(() => c.ox() > 20.9 && calm(c)); yield* board(c, b);
  yield* c.until(() => open(c, 8, 8)() && calm(c)); yield* c.jump(10.8); yield* c.go(5);
}
function* ferryB1(c) {
  const b = shade(c);
  yield* c.until(lit(c, 31, 9)); yield* c.go(31.8);
  yield* c.until(() => col(b) > 29 && c.ox() > 30.3 && calm(c)); yield* board(c, b);
  yield* c.until(() => col(b) < 20.4 && calm(c)); yield* c.jump(21.3); yield* c.go(21.3);
  yield* c.until(aboard(c, b)); yield* push(c, 1, () => col(b) < 13.1);
  yield* c.until(() => c.ox() < 5.4);
}
// ---- shaft and top
// Down the shaft, onto the lift, left of the crate.
function* into(c, x) { yield* c.go(5); yield* c.jump(x); yield* c.go(x); }
function* ride0(c) { // he makes room as soon as the crate comes
  const b = shade(c);
  yield* c.until(() => col(b) < 6.5); yield* c.jump(7.6, 5); yield* c.until(lit(c, 7, 9));
  yield* c.until(() => b.y > 13.9 * T && c.ox() < 2.9 && c.orow() > 13.5); yield* into(c, 2.2); yield* top(c, 30);
}
function* ride1(c) {
  const b = shade(c);
  yield* push(c, 1, () => b.y > 8 * T + 40); yield* c.go(6); yield* c.until(lit(c, 7, 9)); yield* into(c, 2.5); yield* top(c, 32);
}
// Up with the lift and off it together. Whoever is left behind waits at the bottom; the other puts the crate in its place and jumps down to ride again.
function* offLift(c) {
  const b = shade(c), home = c.i ? 2.5 : 2.2, off = () => c.p.ground && c.row < 4.1 && c.x > 4.9;
  for (;;) {
    yield* c.until(() => lift(c).y < 5 * T + 1 && c.row < 4.1);
    let n = 0;
    while (!off() && c.row < 7.5 && n++ < 240) { if (c.p.ground && c.row > 4.1) yield* c.jump(5.3, 4); else yield 2; }
    if (!off()) { yield* c.go(home); continue; }
    yield* push(c, 2, () => col(b) > 8.95); yield* c.go(7.5);
    yield* c.until(() => c.orow() < 4.1 && c.ox() > 4.9 || c.orow() > 13.9);
    if (c.orow() < 4.1) return;
    yield* c.until(() => lift(c).y > 14.9 * T); yield* into(c, home);
  }
}
function* top(c, x) {
  yield* offLift(c);
  yield* c.until(open(c, 10, 2)); yield* c.go(7.9 - (x - 30) / 4);
  yield* c.jump(9, 5); yield* c.jump(11.5, 5); yield* c.go(13); yield* c.jump(14.6, 5); yield* c.go(15.4); yield* c.jump(17.5, 5);
  yield* c.go(18); yield* c.jump(18); yield* c.go(c.i ? 24 : 21); yield* c.land(); yield* c.go(c.i ? 24 : 21); yield* c.jump(c.i ? 24 : 21);
  yield* c.go(27); yield* c.until(() => find(c, 'heart', 27, 3).got); yield* c.exit();
}
const seq = (...legs) => function* (c) { for (const f of legs) yield* f(c); };
export const fire = seq(meet0, ferryA0, ferryB0, ride0);
export const water = seq(meet1, ferryA1, ferryB1, ride1);

// ---- plausible mistakes; each must still end in a win
const back = (c) => () => c.s.deaths > 0 && c.s.status === 'play' && c.p.ground;
function* emptyRide(c) { // up without the crate: the last door stays shut, so down again and back up the spring
  const home = c.i ? 2.5 : 2.2;
  yield* c.until(lit(c, 7, 9)); yield* into(c, home);
  yield* c.until(() => lift(c).y < 5 * T + 1); yield* push(c, 2, () => c.x > 5.5); yield* c.go(6);
  yield* c.until(() => c.ox() > 5 && calm(c)); yield* c.until(() => lift(c).y > 14.9 * T); // one at a time, or the lift takes them up again
  if (!c.i) yield* c.until(() => c.orow() > 8.9 && c.orow() < 9.1 && c.ox() > 5 && c.o.ground);
  yield* into(c, home);
  yield* c.until(() => c.p.vy < -5, 200, 1); yield* c.land(5.6);
}
export const mistakes = {
  // He tries to wade after her: back to the first lantern.
  deathAfterLantern1: {
    fire: seq(meet0, function* (c) { yield* c.until(lit(c, 12, 14)); while (!c.s.deaths) yield 2; yield* c.until(back(c)); }, ferryA0, ferryB0, ride0),
    water: seq(meet1, function* (c) { yield* c.until(back(c)); }, ferryA1, ferryB1, ride1),
  },
  // She pushes the boat too far, through the hole down to the first floor. The bell is on her side of the water.
  boatDownTheHole: {
    fire: seq(meet0, function* (c) {
      const b = boat(c);
      yield* c.until(lit(c, 12, 14)); yield* c.go(13.8); yield* c.run(12.3); yield* c.jump(8); yield* c.go(7); yield* c.jump(7);
      yield* c.until(() => b.y > 18 * T); yield* c.until(() => b.y < 15 * T); yield* c.go(6.4); yield* c.run(7.9); yield* c.jump(12.3);
    }, crossA0, ferryB0, ride0),
    water: seq(meet1, function* (c) {
      const b = boat(c);
      yield* c.until(lit(c, 12, 14)); yield* c.until(() => c.ox() < 7.3 && c.orow() < 14.1 && calm(c)); yield* c.go(20.7); yield* c.jump(23.4, 5);
      yield* push(c, 1, () => b.y > 14 * T + 8); yield* c.go(13); yield* c.until(() => b.y > 18 * T); yield* c.go(20.9); yield* c.jump(20.9); yield* c.until(() => b.y < 15 * T && c.ox() > 11.8 && calm(c));
    }, crossA1, ferryB1, ride1),
  },
  // She steps off the bank of the lava while he fetches the crate: back to the second lantern.
  deathAfterLantern2: {
    fire: seq(meet0, ferryA0, function* (c) { yield* c.until(lit(c, 31, 9)); yield* c.go(24); yield* c.until(back(c)); }, ferryB0, ride0),
    water: seq(meet1, ferryA1, function* (c) { yield* c.until(lit(c, 31, 9)); while (!c.s.deaths) yield 1; yield* c.until(back(c)); }, ferryB1, ride1),
  },
  // He is through the last door when she goes back down and rings the crate home: the plate behind the door lets him out again.
  crateRungHome: {
    fire: seq(meet0, ferryA0, ferryB0, function* (c) {
      const b = shade(c);
      yield* c.until(() => col(b) < 6.5); yield* c.jump(7.6, 5); yield* c.until(lit(c, 7, 9));
      yield* c.until(() => b.y > 13.9 * T && c.ox() < 2.9 && c.orow() > 13.5); yield* into(c, 2.2); yield* offLift(c);
      yield* c.until(open(c, 10, 2)); yield* c.go(7.9); yield* c.jump(9, 5); yield* c.jump(11.5, 5); yield* c.go(13);
      yield* c.until(() => c.orow() < 9.1 && c.orow() > 8.9 && c.ox() > 17 && col(b) > 19.9); yield* c.go(11.3); yield* c.until(open(c, 10, 2));
      yield* c.jump(9, 5); yield* into(c, 2.2); yield* c.until(() => c.p.vy < -5, 200, 1); yield* c.land(5.6); yield* c.go(5);
    }, ride0),
    water: seq(meet1, ferryA1, ferryB1, function* (c) {
      const b = shade(c);
      yield* push(c, 1, () => b.y > 8 * T + 40); yield* c.go(6); yield* c.until(lit(c, 7, 9)); yield* into(c, 2.5); yield* offLift(c);
      yield* c.until(() => c.ox() > 12.5 && calm(c)); yield* c.until(() => lift(c).y > 14.9 * T); yield* into(c, 2.5);
      yield* c.until(() => c.p.vy < -5, 200, 1); yield* c.land(5.6); yield* c.go(5); yield* c.run(7.4); yield* c.go(11.2); yield* c.jump(13, 5);
      yield* c.go(18); yield* c.jump(18); yield* c.until(() => col(b) > 19.9); yield* c.go(18.5); yield* c.jump(21.5, 5); yield* c.go(21.5);
      yield* c.until(() => Math.abs(c.ox() - 5) < 0.3 && c.orow() < 9.1 && c.orow() > 8.9 && calm(c)); yield* push(c, 1, () => col(b) < 13.1);
    }, ride1),
  },
  // They leave the crate in the beam on floor 3, ride up with empty hands and have to go back for it.
  crateForgotten: {
    fire: seq(meet0, ferryA0, ferryB0, function* (c) { yield* c.go(5.8); yield* emptyRide(c); yield* c.go(5); }, ride0),
    water: seq(meet1, ferryA1, ferryB1, function* (c) {
      const over = function* () { yield* c.jump(13, 5); yield* c.go(13); };
      yield* over(); yield* c.jump(10.8); yield* c.go(7); yield* emptyRide(c);
      yield* c.go(11.2); yield* over(); yield* c.jump(15); yield* c.go(14.5); yield* c.until(() => Math.abs(c.ox() - 5) < 0.3 && calm(c));
    }, ride1),
  },
};
