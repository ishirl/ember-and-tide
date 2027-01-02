// Proof run for level 21. Crates are looked up by id, everything else by type and cell.
const crate = (c, id) => c.ent(c.L.ents.findIndex((d) => d.type === 'box' && d.id === id));
const at = (b) => (b.x + 15) / 32 - 0.5;
const find = (c, type, x) => c.ent(c.L.ents.findIndex((d) => d.type === type && (x === undefined || d.x === x)));
const aboard = (p, b) => p.ground && Math.abs(p.y + 44 - b.y) < 2 && Math.abs(p.x + 11 - b.x - 15) < 22;
const stays = (fn, n = 15) => { let k = 0; return () => (k = fn() ? k + 1 : 0) > n; };
// Push the crate until its centre is at x. The pusher stands on the right side of it already.
function* push(c, b, x) { const s = Math.sign(x - at(b)); let n = 0; while ((x - at(b)) * s > 0) { if (++n > 900) throw new Error(`crate stuck at ${at(b).toFixed(2)}`); yield s > 0 ? 2 : 1; } yield* c.wait(8); }
// Get to the other side of the crate by hopping over it. side: 1 = end up on its right.
function* over(c, b, side) { if ((c.x - at(b)) * side > 0) return; yield* c.go(at(b) - side * 1.3); yield* c.jump(at(b) + side * 1.35); if ((c.x - at(b)) * side < 0.9) { yield* c.jump(at(b) + side * 1.35); } }
function* board(c, b) { const s = c.x < at(b) ? -1 : 1; yield* c.go(at(b) + s * 1.25); yield* c.jump(at(b)); if (!aboard(c.p, b)) throw new Error(`missed the boat at ${c.x.toFixed(2)}, boat ${at(b).toFixed(2)}`); }
// Sit still until the boat has come to x, then step off towards `off`.
function* ride(c, b, x, off) { yield* c.until(stays(() => Math.abs(at(b) - x) < 0.3)); yield* c.go(off); }
function* ferry(c, b, x) { yield* c.until(stays(() => aboard(c.o, b))); yield* push(c, b, x); }
// Don't touch the boat before the rider has left it.
function* off(c, b) { yield* c.until(stays(() => !aboard(c.o, b) && c.o.ground)); }
// Up a shaft with springs at the bottom, and out on the side of x.
function* shaft(c, col, x, row) { yield* c.run(col - Math.sign(col - c.x) * 0.35); let n = 0; while (c.p.ground || c.row > row - 0.6) { if (++n > 300) throw new Error('no bounce'); yield c.row > row ? c.toward(col) : c.toward(x); } yield* c.land(x); }

// ---- room 1
function* fire1(c) {
  const b = crate(c, 'one');
  yield* c.go(4.6); yield* ferry(c, b, 15); yield* c.until(stays(() => c.ox() < 14 && c.o.ground));
  yield* board(c, b); yield* ride(c, b, 25, 26.5); yield* light1(c);
}
function* water1(c) {
  const b = crate(c, 'one');
  yield* board(c, b); yield* ride(c, b, 15, 16.3); yield* over(c, b, -1); yield* ferry(c, b, 25); yield* off(c, b);
  yield* over(c, b, 1); yield* c.go(28); yield* c.jump(28); yield* light1(c);
}
function* light1(c) { yield* c.go(c.i ? 28.4 : 29.6); yield* c.until(() => find(c, 'lantern', 29).lit); }
// ---- room 2
function* fire2(c) {
  const b = crate(c, 'two');
  yield* shaft(c, 33, 31, 14); yield* fetch2(c); yield* cross2(c);
}
function* fetch2(c) { const b = crate(c, 'two'); yield* c.go(23); yield* c.run(21.5); yield* c.go(21.4); yield* over(c, b, -1); yield* push(c, b, 29.6); }
function* cross2(c) {
  const b = crate(c, 'two');
  yield* over(c, b, 1); yield* ferry(c, b, 20.2); yield* c.until(stays(() => c.ox() > 21.2 && c.o.ground));
  yield* board(c, b); yield* ride(c, b, 11.4, 10); yield* c.go(9.2);
  yield* c.until(stays(() => find(c, 'platform', 8).y < 11.1 * 32)); yield* light2(c);
}
function* water2(c) { yield* c.until(stays(() => c.ox() < 32.2 && c.orow() < 14.1)); yield* shaft(c, 33, 31.4, 14); yield* wait2(c); }
function* wait2(c) {
  const b = crate(c, 'two');
  yield* c.go(31.6); yield* c.until(stays(() => at(b) > 29.4 && c.ox() > at(b) + 1)); 
  yield* board(c, b); yield* ride(c, b, 20.2, 18.9); yield* over(c, b, 1); yield* ferry(c, b, 11.4); yield* off(c, b);
  yield* over(c, b, -1); yield* push(c, b, 21); yield* c.run(12); yield* light2(c);
}
function* light2(c) { yield* c.go(c.i ? 5.6 : 4.4); yield* c.until(() => find(c, 'lantern', 5).lit); }
// ---- room 3
export function* fire3(c) {
  const b = crate(c, 'three');
  yield* c.until(stays(() => c.ox() > 2.8 && c.orow() < 8.1)); yield* shaft(c, 2, 3.6, 8);
  yield* c.go(3); yield* c.until(stays(() => at(b) < 5.2 && c.ox() < at(b) - 1));
  yield* board(c, b); yield* ride(c, b, 14, 15.2); yield* over(c, b, -1); yield* ferry(c, b, 24); yield* off(c, b); yield* hold3(c);
}
function* hold3(c) {
  yield* c.run(21); yield* c.go(13); yield* c.until(stays(() => c.ox() > 22 && c.ox() < 27 && find(c, 'button', 33).on)); yield* lift(c);
}
function* water3a(c) {
  const b = crate(c, 'three');
  yield* shaft(c, 2, 3.6, 8); yield* c.run(13); yield* over(c, b, 1); yield* push(c, b, 5); yield* over(c, b, -1);
  yield* ferry(c, b, 14); yield* off(c, b);
}
function* water3(c) {
  yield* water3a(c); yield* c.go(12.6); yield* c.until(stays(() => c.ox() < 13.6 && c.o.ground)); yield* waterEnd(c);
}
function* waterEnd(c) {
  const b = crate(c, 'three');
  yield* board(c, b); yield* ride(c, b, 24, 25.4);
  yield* over(c, b, -1); yield* c.until(stays(() => find(c, 'platform', 27).y < 5.1 * 32));
  yield* push(c, b, 33); yield* c.go(31.7); yield* c.jump(33); yield* c.jump(34); yield* c.go(34); yield* c.jump(32); yield* c.run(26); yield* c.go(25.6); yield* lift(c);
}
const LIFT = (c) => find(c, 'platform', 23);
function* lift(c) {
  const e = LIFT(c), low = () => e.y > 8.7 * 32;
  yield* c.go(c.i ? 26 : 21.9);
  yield* c.until(stays(() => c.orow() < 8.1 && (c.i ? c.ox() > 21.4 && c.ox() < 25 : c.ox() > 23 && c.ox() < 26.8)));
  do { // whoever misses the lift takes the next one
    yield* c.go(c.i ? 26 : 21.9); yield* c.until(() => !low()); yield* c.until(low);
    yield* c.go(c.i ? 24.6 : 23.6); yield* c.until(stays(() => e.y < 4.05 * 32));
  } while (c.row > 4); yield* c.go(c.i ? 27.5 : 21);
  if (c.i) { // the gem on the right, then over the shaft again when the lift has just come up
    const up = () => e.y < 4.05 * 32;
    yield* c.go(29); yield* c.jump(29); yield* c.go(26.6); yield* c.until(() => !up()); yield* c.until(up);
  }
  yield* c.go(c.i ? 13.8 : 12.4); yield* c.until(() => find(c, 'heart').got); yield* c.exit();
}
export function* fire(c) { yield* fire1(c); yield* fire2(c); yield* fire3(c); }
export function* water(c) { yield* water1(c); yield* water2(c); yield* water3(c); }

// ---- plausible mistakes
const back = (c) => c.s.deaths > 0 && c.s.status === 'play';
export const mistakes = {
  // Ishir takes the boat over the lava without Lia. He hops over it and brings it back.
  sailsWithoutHer: {
    *fire(c) { const b = crate(c, 'one'); yield* push(c, b, 15); yield* over(c, b, 1); yield* push(c, b, 5.4); yield* over(c, b, -1); yield* fire1(c); yield* fire2(c); yield* fire3(c); },
    *water(c) { const b = crate(c, 'one'); yield* c.go(3); yield* c.until(() => at(b) > 14); yield* c.until(stays(() => at(b) < 5.6 && c.ox() < at(b) - 1)); yield* water(c); },
  },
  // Lia hops off in the middle of the lava. Back to the lantern, room 2 once more.
  hopsOffInTheLava: {
    *fire(c) { const b = crate(c, 'two'); yield* fire1(c); yield* shaft(c, 33, 31, 14); yield* fetch2(c); yield* over(c, b, 1); yield* ferry(c, b, 26); yield* c.until(() => back(c)); yield* c.wait(20); yield* fire2(c); yield* fire3(c); },
    *water(c) {
      const b = crate(c, 'two');
      yield* water1(c); yield* c.until(stays(() => c.ox() < 32.2 && c.orow() < 14.1)); yield* shaft(c, 33, 31.4, 14); yield* c.go(31.6); yield* c.until(stays(() => at(b) > 29.4 && c.ox() > at(b) + 1));
      yield* board(c, b); yield* c.until(stays(() => at(b) < 26.2)); while (!c.s.deaths) yield 1;
      yield* c.until(() => back(c)); yield* c.wait(20); yield* water2(c); yield* water3(c);
    },
  },
  // Lia shoves the boat past the plate into the lava while Ishir is on the far bank. Only the bell can fetch it.
  pastThePlate: {
    *fire(c) { yield* fire(c); },
    *water(c) {
      const b = crate(c, 'two');
      yield* water1(c); yield* c.until(stays(() => c.ox() < 32.2 && c.orow() < 14.1)); yield* shaft(c, 33, 31.4, 14); yield* c.go(31.6); yield* c.until(stays(() => at(b) > 29.4 && c.ox() > at(b) + 1));
      yield* board(c, b); yield* ride(c, b, 20.2, 18.9); yield* over(c, b, 1); yield* ferry(c, b, 11.4); yield* off(c, b); yield* over(c, b, -1);
      yield* push(c, b, 22.9); yield* c.go(19); yield* c.jump(19); yield* c.wait(20); if (Math.abs(at(b) - 20) > 0.1) throw new Error('the bell did not help');
      yield* push(c, b, 21); yield* c.run(12); yield* light2(c); yield* water3(c);
    },
  },
  // Room 3: Lia stands on the plate and Ishir shoves the empty boat through the open gate, where he can't follow.
  emptyBoatThroughTheGate: {
    *fire(c) {
      const b = crate(c, 'three');
      yield* fire1(c); yield* fire2(c);
      yield* c.until(stays(() => c.ox() > 2.8 && c.orow() < 8.1)); yield* shaft(c, 2, 3.6, 8); yield* c.go(3); yield* c.until(stays(() => at(b) < 5.2 && c.ox() < at(b) - 1));
      yield* board(c, b); yield* ride(c, b, 14, 15.2); yield* over(c, b, -1); yield* push(c, b, 26.8);
      yield* c.go(24); yield* c.until(stays(() => at(b) < 14.1)); yield* c.go(15.4); yield* over(c, b, -1); yield* ferry(c, b, 24); yield* off(c, b); yield* hold3(c);
    },
    *water(c) {
      const b = crate(c, 'three');
      yield* water1(c); yield* water2(c); yield* water3a(c);
      yield* c.go(12.8); yield* c.until(() => at(b) > 26.7); yield* c.until(() => c.ox() < 24.5); yield* c.go(15); yield* c.jump(15); yield* over(c, b, -1); yield* c.go(12.6);
      yield* c.until(stays(() => at(b) < 14.1 && c.ox() < 13.6 && c.o.ground)); yield* waterEnd(c);
    },
  },
};
