// Proof run for level 24. Lifts are looked up by the column of their near plate; side 0 = the lift, side 1 = the far side with the crate.
const plate = (c, x, side) => c.ent(c.L.ents[c.L.ents.findIndex((d) => d.type === 'balance' && d.x === x)].sides[side]);
const at = (c, x, side, row) => () => Math.abs(plate(c, x, side).y / 32 - row) < 0.05;
const crate = (c, id) => c.ent(c.L.ents.findIndex((d) => d.id === id));
const crateX = (c, id) => (crate(c, id).x + 15) / 32 - 0.5;
const crateRow = (c, id) => (crate(c, id).y + 30) / 32 - 1;
const lit = (c, x) => () => c.ent(c.L.ents.findIndex((d) => d.type === 'lantern' && d.x === x)).lit;
function* light(c, x) { do { yield* c.until(lit(c, x)); yield* c.wait(20); } while (!lit(c, x)()); } // stay until it is certain, the partner may only seem to be there
const heart = (c) => () => c.ent(c.L.ents.findIndex((d) => d.type === 'heart')).got;
const near = (c, x, row, tol = 0.6) => () => c.o.ground && Math.abs(c.ox() - x) < tol && Math.abs(c.orow() - row) < 0.15;
const push = function* (c, dir, done) { let n = 0; while (!done()) { if (++n > 600) throw new Error('push stuck'); yield dir; } };
const off = function* (c, x) { yield* c.run(x); yield* c.land(x); yield* c.go(x); }; // walk over an edge and land

// Room 1: both on the lift, down, and through the hole on the left.
function* room1(c) {
  yield* c.go(c.i ? 6.9 : 6.3); yield* c.until(at(c, 6, 0, 13));
  yield* c.go(c.i ? 6 : 3); yield* off(c, 1.6);
  yield* c.go(4); yield* light(c, 4);
}
// Room 2
function* lavaPath(c) { yield* c.go(15); yield* c.jump(16.4); }            // along the lava and up to the crate's floor
function* climb(c) { yield* c.go(9.4); yield* c.jump(8.1); yield* c.jump(7.1); yield* c.jump(9.4); } // from below back onto the shelf
function* send(c) { // the crate onto the lift, and down with it
  yield* push(c, 2, () => crateX(c, 'a') > 19.85); yield* c.go(crateX(c, 'a') - 0.87); yield* c.until(at(c, 19, 0, 21)); yield* c.go(17.5);
}
function* back(c) { yield* climb(c); yield* lavaPath(c); }
function* weigh2(c) { // over the lift, step, far crate; down, and up again along the lava
  yield* c.go(18.3); yield* c.until(() => crateX(c, 'a') > 21 && near(c, 19.6, 20, 0.9)());
  yield* c.jump(21.2); yield* c.go(21.1); yield* c.jump(22); yield* c.jump(23); yield* c.until(at(c, 19, 1, 19)); yield* c.until(() => c.orow() < 14.3 && c.ox() > 20.6);
  yield* c.go(22.2); yield* c.land(); if (c.x > 21.5) yield* c.jump(c.x > crateX(c, 'a') ? crateX(c, 'a') - 1.2 : 20); yield* c.go(18); yield* back(c);
}
function* start2(c) { yield* off(c, 7); yield* c.jump(9.4); yield* lavaPath(c); }
function* gems2(c) {
  yield* off(c, 7); yield* off(c, 6); yield* off(c, 4.5); yield* c.go(1); yield* c.go(4.7); yield* c.jump(6); yield* c.jump(7); yield* off(c, 8); yield* off(c, 9.5); yield* c.go(15); yield* c.go(17);
}
function* unload(c) { yield* c.until(() => at(c, 19, 0, 21)() && c.ox() < 12); yield* push(c, 2, () => crateX(c, 'a') > 21.05); }
function* lifted(c) { yield* c.go(19.6); yield* c.until(at(c, 19, 0, 15)); yield* c.go(21.1); }
// Room 3
function* toThree(c) { // over the wall, down to the lower lantern
  yield* c.go(21.1); yield* c.jump(22); yield* c.jump(24); yield* c.run(25.2); yield* c.land(26); yield* c.go(26); yield* c.land(26); yield* c.go(26); yield* light(c, 26);
}
function* overB(c) { const x = crateX(c, 'b'); yield* c.go(x + 1.4); yield* c.jump(x); yield* off(c, x - 1.3); } // left over the gate crate
function* climb3(c) { if (crateRow(c, 'b') > 19 && crateX(c, 'b') < c.x) yield* overB(c); yield* c.go(26.2); yield* c.jump(25); yield* c.jump(27.1); yield* c.jump(28.3); }
function* ride(c) { // both down on the lift
  yield* climb3(c); yield* c.go(29.2); yield* c.jump(c.i ? 31 : 30.2); yield* c.go(c.i ? 31.08 : 30.1); yield* c.until(at(c, 30, 0, 21));
}
function* fetch(c) { yield* overB(c); yield* push(c, 2, () => crateX(c, 'b') > 30.03); }
function* weigh(c) { // up the steps, across the open shaft, onto the far crate; stay there until the gate crate is in place
  yield* climb3(c); yield* c.go(29.3); yield* c.jump(32.2); yield* c.go(32.4); yield* c.jump(34);
  yield* c.until(at(c, 30, 1, 21)); yield* c.until(() => crateRow(c, 'b') < 15 && crateX(c, 'b') < 29.3 && c.ox() < 28.6); yield* c.jump(32.4);
}
function* deliver(c) {
  yield* c.until(near(c, 34, 13, 0.5)); yield* c.go(32.5); yield* c.until(at(c, 30, 0, 15)); yield* climb3(c);
  yield* c.go(29.2); yield* c.jump(32.1); yield* push(c, 1, () => crateX(c, 'b') < 29.1); yield* c.go(30.4); yield* c.jump(28);
}
function* up(c) { // ridge, ledge, right ledge with the gems, gate
  yield* c.go(27.9); yield* c.jump(25.2); yield* c.go(24.95); yield* c.jump(24); yield* c.jump(26.2); yield* c.go(27.1); yield* c.jump(28.4, 6);
  yield* c.go(32.9 - c.i); yield* c.go(28.1); yield* c.jump(24.9); yield* c.go(23.1); yield* c.jump(20); yield* light(c, 20);
}
function* top(c) {
  yield* c.wait(5); // right after a respawn the jump key still counts as held
  if (c.i) { yield* c.go(19.8); yield* c.jump(17); } else yield* c.go(17);
  yield* c.until(heart(c));
  if (c.i) yield* c.go(14.5); else { yield* c.go(16.9); yield* c.jump(14); }
  yield* c.exit();
}
const F = { room1, *two(c) { yield* start2(c); yield* send(c); yield* back(c); yield* weigh2(c); }, *load(c) { yield* toThree(c); yield* ride(c); yield* fetch(c); }, *three(c) { yield* weigh(c); yield* climb3(c); }, up, top };
const W = { room1, *two(c) { yield* gems2(c); yield* unload(c); yield* lifted(c); }, *load(c) { yield* toThree(c); yield* ride(c); }, *three(c) { yield* c.until(() => crateX(c, 'b') > 30 && at(c, 30, 0, 21)()); yield* deliver(c); }, up, top };
function* all(c, S, names) { for (const n of names) yield* S[n](c); }
const ALL = ['room1', 'two', 'load', 'three', 'up', 'top'];
export function* fire(c) { yield* all(c, F, ALL); }
export function* water(c) { yield* all(c, W, ALL); }

export const mistakes = {
  // Lia pushes the crate off and steps off after it: the empty lift leaves without her. The bell sends the crate back up.
  'lift gone without Lia': {
    *fire(c) { yield* room1(c); yield* start2(c); yield* send(c); yield* back(c); yield* c.go(16.3); yield* c.until(at(c, 19, 0, 15)); yield* c.until(() => crateX(c, 'a') < 18.1 && crateRow(c, 'a') < 15); yield* send(c); yield* back(c); yield* weigh2(c); yield* all(c, F, ALL.slice(2)); },
    *water(c) { yield* room1(c); yield* gems2(c); yield* unload(c); yield* c.go(17); yield* c.until(at(c, 19, 0, 15)); yield* c.go(13); yield* c.jump(13); yield* c.go(15); yield* c.until(at(c, 19, 0, 21)); yield* unload(c); yield* lifted(c); yield* all(c, W, ALL.slice(2)); },
  },
  // Ishir leaves the far side too early: the lift sinks with Lia and the crate while Lia pushes. Same again, and this time Ishir stays.
  'counterweight leaves too early': {
    *fire(c) { yield* all(c, F, ['room1', 'two', 'load']); yield* climb3(c); yield* c.go(29.3); yield* c.jump(32.2); yield* c.go(32.4); yield* c.jump(34); yield* c.until(at(c, 30, 1, 21)); yield* c.jump(32.3); yield* c.go(27);
      yield* c.until(() => crateRow(c, 'b') < 15); yield* c.until(at(c, 30, 0, 21)); yield* all(c, F, ['three', 'up', 'top']); },
    *water(c) { yield* all(c, W, ['room1', 'two', 'load']); yield* c.until(() => crateX(c, 'b') > 30 && at(c, 30, 0, 21)()); yield* c.until(near(c, 34, 13, 0.5)); yield* c.go(32.5); yield* c.until(at(c, 30, 0, 15)); yield* c.until(() => c.ox() < 28); yield* climb3(c); yield* c.go(29.2); yield* c.jump(32.1); yield* c.go(31.1);
      yield* c.until(at(c, 30, 0, 21)); yield* all(c, W, ['three', 'up', 'top']); },
  },
  // Lia walks into the lava at the top: both start again behind the gate.
  'death after the last lantern': {
    *fire(c) { yield* all(c, F, ALL.slice(0, 5)); yield* c.until(() => c.s.deaths > 0 && c.s.status === 'play'); yield* top(c); },
    *water(c) { yield* all(c, W, ALL.slice(0, 5)); while (!c.s.deaths) yield 1; yield* c.until(() => c.s.status === 'play'); yield* top(c); },
  },
};
