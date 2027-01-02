// Proof run for level 23. Entities are looked up by type and cell.
const T = 32, at = (c, type, x, y) => { const k = c.L.ents.findIndex((d) => d.type === type && d.x === x && d.y === y); if (k < 0) throw new Error(`no ${type} at ${x},${y}`); return c.ent(k); };
const box1 = (c) => at(c, 'box', 17, 20).x / T, box3 = (c) => (at(c, 'box', 25, 4).x - 1) / T;
const ice = (c, x, y) => at(c, 'freeze', x, y).on;
const still = (p) => p.ground && Math.abs(p.vx) < 0.1;
const near = (c, x, r, d = 0.5) => Math.abs(c.ox() - x) < d && Math.abs(c.orow() - r) < 0.1 && still(c.o);
// Walk to x on ice: brake with the opposite key early enough, then stand still.
function* skate(c, x, max = 900) {
  for (let n = 0; ; n++) {
    const d = x - c.x, v = c.p.vx / T, stop = v * Math.abs(v) * T / (2 * 0.12);
    if (Math.abs(d) < 0.35 && Math.abs(v) < 0.012) return;
    if (n > max) throw new Error(`skate(${x}) timed out at ${c.x.toFixed(2)}`);
    if (Math.abs(d) < 0.3) yield v > 0.012 ? 1 : v < -0.012 ? 2 : 0;
    else yield d > 0 ? (stop > d ? 1 : 2) : (stop < d ? 2 : 1);
  }
}
const lit = (c, x, y) => at(c, 'lantern', x, y).lit;

// ---- the towers at both ends
// Ride the wind at column w and steer to x as soon as the feet are above the floor whose cells are in row r.
function* ride(c, w, r, x) { yield* c.go(w); while (c.row > r + 0.05) yield c.air(w); while (!c.p.ground) yield c.air(x); yield* c.go(x); }
function* rightUp(c) { yield* ride(c, 33.5, 12, 29.5); } // to the gallery
function* rightDown(c) { yield* c.go(30.8); while (c.p.ground) yield 2; while (c.row < 13.5) yield c.air(32); yield* c.land(30); }
function* leftUp(c) { yield* ride(c, 1.6, c.row > 9 ? 8 : 4, 5.6); } // to the lane or the gallery of floor 3

// ---- floor 1: he goes onto the ice first and stands, she follows; the crate does the second pool
export function* room1(c) {
  if (c.i) { yield* c.go(7); yield* c.until(() => near(c, 12.3, 20, 0.6)); yield* c.run(15.2); yield* c.go(15.6); }
  else {
    yield* c.until(() => ice(c, 9, 21)); yield* skate(c, 12.3); yield* c.until(() => c.ox() > 15.1); yield* c.run(15.1);
    yield* c.go(15.8); while (box1(c) < 19.9) yield 2;
  }
  yield* room1b(c);
}
function* room1b(c) {
  yield* c.until(() => ice(c, 22, 21) && box1(c) > 19.5 && Math.abs(at(c, 'box', 17, 20).vx) < 0.01);
  if (c.i) yield* c.until(() => c.ox() > 28.5);
  yield* c.go(box1(c) - 1.6); yield* c.jump(box1(c) + 1.4); yield* c.run(28.2);
  yield* ride(c, 33.5, 16, c.i ? 28.4 : 29.4);
  yield* c.until(() => lit(c, 29, 16));
}
// ---- floor 2: she wades to the far button, he steps on and stands; she runs back to the near one
export function* room2(c) {
  if (c.i) {
    yield* rightUp(c); yield* c.go(9);
    yield* c.until(() => near(c, 19, 16, 0.7));
    yield* c.go(28); yield* rightDown(c); yield* c.go(26);
    yield* c.until(() => c.ox() < 9.3);
    yield* rightUp(c); yield* c.go(5.6);
  } else {
    yield* c.go(24.6); yield* c.until(() => ice(c, 17, 17)); yield* skate(c, 19);
    yield* c.until(() => ice(c, 10, 17)); yield* c.run(9.2);
  }
  yield* leftUp(c); yield* c.go(c.i ? 7.2 : 6.9);
  yield* c.until(() => lit(c, 6, 8) && at(c, 'heart', 8, 7).got);
}
// ---- floor 3
function* gallery3(c) { yield* leftUp(c); } // from the lane up to the gallery
function* down3(c) { yield* c.go(4.8); while (c.p.ground) yield 1; while (c.row < 5.5) yield c.air(3); yield* c.land(5); }
function* overBump(c) { yield* c.go(18.7); yield* c.jump(21); yield* c.go(21.5); }
function* backOverBump(c) { yield* c.go(21.4); yield* c.jump(19); yield* c.go(18.7); }
export function* crateToH(c) { yield* c.go(box3(c) - 1.5); yield* c.jump(box3(c) + 1.5); while (box3(c) > 23.1) yield 1; }
export function* room3(c) {
  if (c.i) {
    yield* gallery3(c); yield* c.run(18.2); yield* overBump(c); yield* crateToH(c);
    yield* c.until(() => near(c, 27, 4)); yield* c.go(box3(c) + 1.5); yield* c.jump(21.3); yield* backOverBump(c);
    yield* c.run(5.5); yield* down3(c);
    yield* lane3(c);
  } else { yield* gallery3(c); yield* pilot3(c); }
}
function* lane3(c) {
  yield* c.go(11); yield* c.until(() => ice(c, 12, 9)); yield* c.run(18.1); yield* c.go(19);
  yield* c.until(() => ice(c, 22, 9)); yield* c.run(28.1); yield* c.exit();
}
function* pilot3(c) {
  yield* c.go(11); yield* c.until(() => ice(c, 12, 5) && box3(c) < 23.4);
  yield* c.run(18.2); yield* overBump(c); yield* c.jump(25); yield* c.go(27);
  yield* c.until(() => near(c, 19, 8, 1));
  yield* c.go(25); yield* c.jump(21.3); yield* backOverBump(c); yield* c.run(11); yield* c.go(5.6);
  yield* down3(c);
  // the red gem on the island between her pools: he can wade
  yield* c.go(10); yield* c.until(() => c.ox() > 28); yield* c.go(19); yield* c.go(6);
  yield* gallery3(c); yield* c.run(18.2); yield* overBump(c);
  yield* c.go(22); yield* c.jump(22); yield* c.go(21.5); yield* c.jump(25); yield* c.exit();
}
function* all(c) { yield* room1(c); yield* room2(c); yield* room3(c); }
export const fire = all, water = all;

// ---- plausible mistakes; each must still be winnable
const died = (c) => c.s.deaths >= 1 && c.s.status === 'play' && c.s.t > 10;
export const mistakes = {
  // floor 2: he jumps on the ice after she has left the button, and it melts under him
  jumpedOnTheIce: {
    fire: function* (c) {
      yield* room1(c); yield* c.go(24.6); yield* c.until(() => ice(c, 17, 17)); yield* skate(c, 19);
      yield* c.until(() => !c.on('C')); yield* c.jump(); yield* c.until(() => died(c)); yield* room2(c); yield* room3(c);
    },
    water: function* (c) {
      yield* room1(c); yield* rightUp(c); yield* c.go(9); yield* c.until(() => near(c, 19, 16, 0.7)); yield* c.go(11);
      yield* c.until(() => died(c)); yield* room2(c); yield* room3(c);
    },
  },
  // floor 3: the crate goes to the wrong button and on to the wall; the bell brings it back
  wrongButton: {
    fire: all,
    water: function* (c) {
      yield* room1(c); yield* room2(c); yield* gallery3(c); yield* c.run(18.2); yield* overBump(c); while (box3(c) < 33.9) yield 2;
      yield* c.go(30); yield* c.jump(30); yield* c.until(() => Math.abs(box3(c) - 25) < 0.1); yield* c.go(28);
      while (box3(c) > 23.1) yield 1;
      yield* c.until(() => near(c, 27, 4)); yield* c.go(box3(c) + 1.5); yield* c.jump(21.3); yield* backOverBump(c);
      yield* c.run(5.5); yield* down3(c); yield* lane3(c);
    },
  },
  // floor 3: with the crate in place she walks into the lava before he has reached his button
  deathInTheLastRoom: {
    fire: function* (c) { yield* room1(c); yield* room2(c); yield* c.until(() => died(c)); yield* room3(c); },
    water: function* (c) { yield* room1(c); yield* room2(c); yield* c.go(10.5); while (c.s.status === 'play') yield 2; yield* c.until(() => died(c)); yield* room3(c); },
  },
};
