// Proof run for level 13. Crates are looked up by type and start cell.
const at = (c, type, x, y) => c.ent(c.L.ents.findIndex((d) => d.type === type && d.x === x && d.y === y));
const col = (b) => (b.x - 1) / 32;
const crates = (c) => ({
  p1: at(c, 'box', 12, 20), p2: at(c, 'box', 20, 20), q1: at(c, 'box', 9, 20), q2: at(c, 'box', 28, 17),
  a: at(c, 'box', 5, 13), b: at(c, 'box', 25, 13),
  x: at(c, 'box', 4, 7), y: at(c, 'box', 31, 7), m: at(c, 'box', 16, 2),
});
// Walk into a crate until fn() is true, then let go.
function* push(c, bits, fn, max = 900) { yield* c.until(fn, max, bits); yield* c.wait(12); }
// Hop up on a crate and down on its other side.
function* over(c, b, side) { yield* c.go(col(b) - side * 1.5); yield* c.jump(col(b)); yield* c.go(col(b) + side * 1.4); yield* c.land(); }
// Judged by the crates: a player walking over a plate lights it for a moment too.
const near = (b, x) => Math.abs(col(b) - x) < 0.6;
const solvedB = (c) => { const k = crates(c); return near(k.a, 11) && near(k.b, 27); };
const solvedC = (c) => { const k = crates(c); return near(k.x, 9) && near(k.y, 29) && near(k.m, 18); };
// True once fn has held for n steps in a row.
const steady = (fn, n = 40) => { let k = 0; return () => (k = fn() ? k + 1 : 0) > n; };
const lit = (c) => at(c, 'lantern', 18, 13).lit, heart = (c) => at(c, 'heart', 18, 1).got;
// Wait for the lift to rest at the bottom, step on, ride up.
function* ride(c, x) {
  const e = at(c, 'platform', c.i ? 19 : 16, 13.75);
  yield* c.until(() => e.y > 13.7 * 32 && e.w > 60);
  yield* c.go(x);
  yield* c.until(() => c.row < 7.05 && e.y < 8.05 * 32);
}
function* spring(c, x) { const s = Math.sign(x - c.x); yield* c.until(() => c.p.vy < -10, 200, s < 0 ? 2 : 1); while (c.row > 12.6) yield 0; while (!c.p.ground) yield c.air(x); }


// ---- room A
export function* fireA(c) {
  const { p1, q1 } = crates(c);
  yield* push(c, 2, () => col(p1) > 15.8);
  yield* c.go(14); yield* c.jump(14);           // white gem
  yield* c.go(7); yield* c.jump(7);             // red gem
  yield* c.go(4);                             // out of the crate's way
  yield* c.until(() => col(q1) < 5.3 && q1.held === 0);
  yield* c.jump(col(q1));
  yield* c.jump(2.8);
  yield* spring(c, 5);
}
export function* waterA(c) {
  const { p2, q1 } = crates(c);
  yield* c.until(() => col(p2) > 23.7 && p2.held === 0);
  yield* c.jump(col(p2));
  yield* c.go(22); yield* c.jump(22);           // blue gem
  yield* c.go(col(p2) - 1.5);
  yield* c.jump(col(p2));
  yield* c.jump(26.6);
  yield* c.until(steady(() => c.ox() < 5));     // not while he is in the crate's way
  yield* push(c, 2, () => col(q1) < 5.2);
  yield* c.go(30);
  yield* c.jump(32);
  yield* c.go(33.2);
  yield* spring(c, 31);
}
// ---- room B
export function* fireB(c) {
  const { a, b } = crates(c);
  yield* c.go(3.6);
  yield* push(c, 2, () => c.x > 6.1);           // up to the water, no further
  yield* c.until(() => col(b) > 29.6 && b.held === 0);
  yield* c.go(6); yield* c.jump(9.1);
  yield* push(c, 2, () => col(a) > 10.9);
  yield* c.go(9.8); yield* c.jump(9.8);         // red gem
  while (c.x < col(a) - 0.83) yield 2;          // stand against it: it can't come back
  yield* c.until(() => solvedB(c));
  yield* c.wait(20);
  yield* over(c, a, 1);
  yield* c.go(14.9);
  yield* ride(c, 16.6);
}
export function* waterB(c) {
  const { a, b } = crates(c);
  yield* c.go(28);
  yield* c.until(() => col(b) > 26.9 && b.held === 0);
  yield* over(c, b, -1);
  yield* push(c, 2, () => col(b) > 29.8);
  yield* c.go(26); yield* c.jump(26);           // blue gem
  yield* over(c, b, 1);
  yield* c.until(steady(() => col(a) > 10.9 && Math.abs(c.ox() - col(a) + 0.8) < 0.1 && c.orow() > 12.9));
  yield* push(c, 1, () => col(b) < 27.2);
  yield* over(c, b, -1);
  yield* c.go(25.3); yield* c.jump(22);
  yield* c.go(21.2);
  yield* ride(c, 19.4);
}
// ---- room C
export function* fireC(c) {
  const { x, y, m } = crates(c);
  yield* c.go(15);
  yield* c.until(() => col(y) < 27.2 && y.held === 0);
  yield* c.go(col(x) + 1.5);
  yield* c.jump(8.1);                           // onto the crate, red gem
  yield* c.jump(8.1);
  yield* c.go(6.9);                             // down behind it, on the dry side
  yield* c.until(steady(() => Math.abs(c.ox() - 25.2) < 0.15 && c.orow() > 6.9));
  yield* push(c, 2, () => col(x) > 11.9);
  yield* over(c, x, 1);
  yield* push(c, 1, () => solvedC(c) && col(x) < 9.2);
  yield* over(c, x, -1);
  yield* c.go(7.4); yield* c.jump(4);
  yield* home(c);
}
export function* waterC(c) {
  const { x, y } = crates(c);
  yield* c.go(24.6); yield* c.jump(28.3);
  yield* over(c, y, 1);
  yield* push(c, 1, () => c.x < 28);
  yield* c.go(28.6);
  yield* c.jump(col(y)); yield* c.jump(24.5);
  yield* c.jump(24.8);                          // blue gem
  yield* c.go(25.2);
  yield* c.until(steady(() => solvedC(c) && (c.ox() < col(x) || c.orow() < 3)));
  yield* c.jump(27.6);
  yield* over(c, y, 1);
  yield* home(c);
}
function* home(c) {
  yield* c.go(c.i ? 33.9 : 1.1);
  yield* c.until(() => c.row < 2.2);
  while (!c.p.ground) yield c.toward(c.i ? 32 : 3);
  yield* c.go(c.i ? 19.35 : 16.65);
  yield* c.until(() => heart(c));
  yield* c.exit();
}
const both = (c) => c.until(() => lit(c));
export function* fire(c) { yield* fireA(c); yield* fireB(c); yield* fireC(c); }
export function* water(c) { yield* waterA(c); yield* waterB(c); yield* waterC(c); }

// ---- plausible mistakes; all of them must still end in a win
const deaths = (c, n) => () => c.s.deaths >= n && c.s.status === 'play';
// He stands in the way of the crate she is sending him, until hers is at the wall. She takes it all the way back and pushes again.
function* fireInTheWay(c) {
  const { p1, q1, q2 } = crates(c);
  yield* push(c, 2, () => col(p1) > 15.8);
  yield* c.go(14); yield* c.jump(14);
  yield* c.go(7); yield* c.jump(7);
  yield* c.go(7);
  yield* c.until(() => col(q2) > 31.9);
  yield* c.go(4);
  yield* c.until(steady(() => col(q1) < 5.3 && q2.held === 0));
  yield* c.jump(col(q1)); yield* c.jump(2.8);
  yield* spring(c, 5);
}
function* waterTakesItBack(c) {
  const { p2, q1, q2 } = crates(c);
  yield* c.until(() => col(p2) > 23.7 && p2.held === 0);
  yield* c.jump(col(p2)); yield* c.go(22); yield* c.jump(22);
  yield* c.go(col(p2) - 1.5); yield* c.jump(col(p2)); yield* c.jump(26.6);
  yield* push(c, 2, () => col(q2) > 31.9);
  yield* c.until(() => c.ox() < 5);
  yield* over(c, q2, 1);
  yield* push(c, 1, () => col(q2) < 28.1);
  yield* over(c, q2, -1);
  yield* push(c, 2, () => col(q1) < 5.2);
  yield* c.go(30); yield* c.jump(32); yield* c.go(33.2);
  yield* spring(c, 31);
}
// Ring the bell on the own side of room B or C, then stand back.
const ring = (x) => function* (c) { yield* c.go(x); yield* c.jump(x); yield* c.wait(20); };
export const mistakes = {
  'in the way of the step crate': {
    fire: function* (c) { yield* fireInTheWay(c); yield* fireB(c); yield* fireC(c); },
    water: function* (c) { yield* waterTakesItBack(c); yield* waterB(c); yield* waterC(c); },
  },
  'nobody holds on in room B, crates out of step, bell': {
    fire: function* (c) {
      const { a, b } = crates(c);
      yield* fireA(c); yield* c.go(3.6);
      yield* push(c, 2, () => c.x > 6.1);
      yield* c.until(() => col(b) < 24.5);          // she pushes hers back; his stays, held by his own feet
      yield* c.until(() => Math.abs(col(b) - 25) < 0.05 && Math.abs(col(a) - 5) < 0.05);
      yield* c.wait(30); yield* c.jump(5); yield* c.go(3.6);
      yield* c.until(steady(() => c.ox() > 27.8));             // not while she is in her crate's way
      yield* fireB(c); yield* fireC(c);
    },
    water: function* (c) {
      const { b } = crates(c);
      yield* waterA(c); yield* c.go(28);
      yield* c.until(() => col(b) > 26.9 && b.held === 0);
      yield* push(c, 1, () => c.x < 25);                        // hers ends up over the lava, his doesn't follow
      yield* c.go(25.2); yield* c.jump(col(b)); yield* c.jump(22);
      yield* ring(22)(c);
      yield* c.go(22); yield* c.jump(25); yield* c.jump(26.5); yield* waterB(c); yield* waterC(c);
    },
  },
  'he follows his crate into the water after the lantern': {
    fire: function* (c) {
      yield* fireA(c); yield* fireB(c);
      yield* c.go(6.9); yield* c.jump(4); yield* c.go(2.7);
      yield* c.until(deaths(c, 1), 900, 2);
      yield* c.wait(30); yield* ride(c, 16.6); yield* fireC(c);
    },
    water: function* (c) { yield* waterA(c); yield* waterB(c); yield* c.until(deaths(c, 1)); yield* c.wait(30); yield* ride(c, 19.4); yield* waterC(c); },
  },
  'nobody holds on in room C, bell': {
    fire: function* (c) {
      const { x, y, m } = crates(c);
      yield* fireA(c); yield* fireB(c); yield* c.go(15);
      yield* c.until(() => col(y) < 27.2 && y.held === 0);
      yield* c.go(col(x) + 1.5); yield* c.jump(8.1); yield* c.go(6.9);
      yield* push(c, 2, () => col(x) > 11.9);
      yield* over(c, x, 1);
      yield* push(c, 1, () => near(m, 18) && col(x) < 9.2);     // two lights, hers is three tiles short
      yield* ring(15)(c); yield* fireC(c);
    },
    water: function* (c) {
      const { x, y, m } = crates(c);
      yield* waterA(c); yield* waterB(c);
      yield* c.go(24.6); yield* c.jump(27.9); yield* over(c, y, 1);
      yield* push(c, 1, () => c.x < 28);
      yield* c.until(() => c.ox() > 14.5 && Math.abs(col(m) - 16) < 0.05);
      yield* c.wait(30); yield* c.go(27.6); yield* c.jump(24.5); yield* waterC(c);
    },
  },
};
