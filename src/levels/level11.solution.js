// Proof run for level 11. Plates are looked up through their balance: plate(c, x, side) is a plate of the balance whose first plate is at column x.
const bal = (c, x) => c.L.ents.findIndex((d) => d.type === 'balance' && d.x === x);
const plate = (c, x, side) => c.ent(c.L.ents[bal(c, x)].sides[side]);
const at = (c, x, side, row) => () => Math.abs(plate(c, x, side).y / 32 - row) < 0.02; // the plate has arrived at this row
const crate = (c) => c.ent(c.L.ents.findIndex((d) => d.type === 'box'));
const crateX = (c) => (crate(c).x + 15) / 32 - 0.5;
const lit = (c, y) => () => c.ent(c.L.ents.findIndex((d) => d.type === 'lantern' && d.y === y)).lit;
const heart = (c) => () => c.ent(c.L.ents.findIndex((d) => d.type === 'heart')).got;
const upTo = (c, row, x0, x1) => () => { const p = c.s.p[1 - c.i]; return p.ground && Math.abs((p.y + 44) / 32 - row) < 0.05 && c.ox() > x0 && c.ox() < x1; }; // partner stands there
const upstairs = (c) => () => { const p = c.s.p[1 - c.i]; return p.ground && (p.y + 44) / 32 < 11.05; };
const hisGem = (c) => c.s.gems[c.L.gems.findIndex((g) => g.kind === 'r' && g.x > 33 * 32)];
const push = function* (c, dir, done) { let n = 0; while (!done()) { if (++n > 600) throw new Error('push stuck, crate at ' + crateX(c).toFixed(2)); yield dir; } };

// Room 1: one weighs the first plate, the other goes up; then from above the other way round.
function* weighA(c) { yield* c.go(21.8); yield* c.jump(23.5); yield* c.until(upTo(c, 16, 20, 27)); }
function* upA(c, gem) {
  yield* c.go(26.7); yield* c.until(at(c, 23, 1, 19)); yield* c.jump(28.9); yield* c.go(28.7); yield* c.jump(30.5);
  if (gem) { yield* c.go(31.2); yield* c.jump(32.5); yield* c.jump(30.8); }
  yield* c.go(30.1); yield* c.jump(26.95); yield* c.jump(26.1); }
function* weighB(c) { yield* c.go(26.1); yield* c.jump(24.6); yield* c.until(upTo(c, 16, 10, 27)); yield* c.go(24.2); }
function* upB(c) { yield* c.go(26.6); yield* c.until(at(c, 24, 1, 19)); yield* c.jump(28.4); yield* c.go(28.3); yield* c.jump(26.95); yield* c.jump(26.1); }
const passB = function* (c) { yield* c.go(26); yield* c.jump(24.5); yield* c.go(24.2); };
const stoneLeft = function* (c) { yield* c.go(24.2); yield* c.jump(23); };

// Room 2
function* toStart(c) { // from the ledge to the crate's side of the lift
  if (c.x > 23.5) { yield* c.go(26.1); yield* c.jump(24.5); yield* c.go(24.2); }
  yield* c.go(19.6); // under the crate lift
}
function* load(c) { // the lift can only be weighed from above: drop down the shaft and stand on it until the crate is there too
  yield* overMid(c); yield* c.go(14.8); yield* c.jump(16.5); yield* c.go(16.8); yield* c.jump(18.6); yield* hold(c);
}
function* hold(c) { yield* c.go(22); yield* c.land(22); yield* c.until(() => crateX(c) > 20.9 && Math.abs(crate(c).vx) < 0.01); yield* c.jump(19.4); }
function* weighC(c) { yield* c.go(c.x > 13 ? 14.8 : 10.2); yield* c.jump(12.5); yield* c.until(upstairs(c)); yield* c.go(12.5); }
function* overCrate(c) { if (c.x > crateX(c) && crateX(c) > 14) { yield* c.go(crateX(c) + 1.5); yield* c.jump(crateX(c) - 1.4); } }
function* toLeft(c) { // hop over the crate, the plate at 12 and the near step
  yield* overCrate(c);
  yield* c.go(14.8); yield* c.jump(12.5); yield* c.go(12.3); yield* c.jump(10.4); yield* c.go(10.2); yield* c.jump(8.5); yield* c.go(8.3); yield* c.jump(6.5);
}
function* upC(c) { if (c.x > 5) yield* toLeft(c); yield* c.go(4.6); yield* c.until(at(c, 12, 1, 14)); yield* c.jump(6.6); yield* c.go(7); yield* c.jump(10); yield* c.jump(11.2); }
function* overMid(c) { yield* c.go(12.6); yield* c.jump(c.x, 0); yield* c.go(12.8); yield* c.jump(14.5); }
function* toD(c) { // right along the upper floor to the plate at 25, over both lifts and the open shaft
  yield* overMid(c); yield* c.go(14.8); yield* c.jump(16.5); yield* c.go(16.8); yield* c.jump(18.6); yield* c.go(21.2); yield* c.jump(23.2);
}
function* weighD(c) { yield* c.go(23.9); yield* c.jump(25.4); yield* c.until(upstairs(c)); }
function* upD(c) { yield* c.go(10.2); yield* c.until(at(c, 25, 1, 14)); yield* c.jump(8.6); yield* c.go(8.4); yield* c.jump(10); yield* c.jump(11.2); }

// The crate's trip along the upper floor: out of the lift to the left, onto the plate she holds down.
function* board(c) { yield* c.go(27.6); yield* c.jump(30.4); }                       // onto the high plate over the pit
function* outOfPit(c) { yield* c.go(29.8); yield* c.jump(28.8); yield* c.jump(27.6); }
function* holdK(c) { // jump over the crate and weigh the plate at 16 until the crate is on it, then hop off to the left
  yield* c.go(23.2); yield* c.jump(20.6); if (Math.abs(c.x - crateX(c)) > 0.9) yield* c.go(crateX(c) + 1.2); yield* c.jump(crateX(c)); yield* c.jump(16.6); yield* c.go(16);
  yield* c.until(() => crateX(c) < 17.45);
}
function* upK(c) { // the crate holds the other plate high: plate, top floor
  yield* c.go(12.9); yield* c.until(at(c, 16, 1, 9)); yield* c.jump(14.3); yield* c.go(14.6); yield* c.jump(16.4);
}
// Top floor: light the lantern together, over the pools, heart, home.
function* finish(c) {
  yield* c.go(17.3); yield* c.until(lit(c, 6));
  yield* c.go(17.8); yield* c.jump(19.6); yield* c.go(21.9); yield* c.jump(23.4); yield* c.go(24.2); yield* c.jump(27.4); yield* c.go(28.2); yield* c.jump(31.3); yield* c.jump(27.8); yield* c.go(28); yield* c.until(heart(c)); yield* c.go(28.2); yield* c.jump(31.4); yield* c.exit();
}
function* bell(c) { yield* toLeft(c); yield* c.go(4.6); yield* c.go(2); yield* c.jump(2); }
function* fromLeft(c) { yield* c.go(4.6); yield* c.jump(6.5); yield* c.go(6.8); yield* c.jump(8.5); yield* c.go(8.8); yield* c.jump(10.4); yield* c.go(10.6); yield* c.jump(12.5); yield* c.go(12.8); yield* c.jump(14.8); }

// The run in stages, so that the wrong turns below can rejoin it.
const F = {
  *gems(c) {
    yield* c.go(14.7); yield* c.jump(10.6); yield* c.go(9.7); yield* c.jump(5.6); yield* c.go(2);
    yield* c.go(5.6); yield* c.jump(9.7); yield* c.go(10.6); yield* c.jump(14.7);
  },
  *room1(c) { yield* c.go(21.8); yield* c.until(() => c.ox() > 26); yield* weighA(c); yield* upB(c); yield* toStart(c); yield* c.until(lit(c, 15)); },
  *load(c) { // push the crate onto the lift she is holding down
    yield* overCrate(c);
    yield* weighC(c); yield* c.jump(14.8);
    yield* c.until(() => c.ox() > 21.5 && at(c, 22, 0, 16)()); yield* push(c, 2, () => crateX(c) > 21.95);
  },
  *up(c) { yield* weighC(c); yield* c.jump(12.6); yield* upD(c); yield* toD(c); },
  *winch(c) { // his gem behind the pit, back onto the high plate; when both are on it the crate comes up. He leaves, she stays.
    yield* c.until(() => c.ox() > 26.6); yield* c.go(23.9); yield* c.jump(25.4); yield* c.jump(27.6);
    yield* board(c); yield* c.go(30.8); yield* c.jump(33.4); yield* c.go(33.4); yield* c.jump(31.2);
    yield* c.until(at(c, 22, 0, 10)); yield* outOfPit(c); yield* c.jump(25.4); yield* c.jump(23);
    yield* push(c, 1, () => crateX(c) < 18.8);
  },
  *top(c) { // crate onto the plate she holds; she goes up first
    yield* c.go(19.8); yield* c.until(() => at(c, 16, 0, 11)() && c.ox() < 17.5); yield* push(c, 1, () => crateX(c) < 17.1);
    yield* c.until(() => c.o.ground && c.ox() > 15.8 && c.orow() < 6.1);
    yield* c.jump(crateX(c)); yield* upK(c);
  },
};
const W = {
  *room1(c) {
    yield* c.go(14.7); yield* c.jump(10.6); yield* c.go(9.7); yield* c.jump(5.6); yield* c.go(5.6); yield* c.jump(9.7); yield* c.go(10.6); yield* c.jump(14.7);
    yield* c.go(21.8); yield* c.jump(25.6); yield* upA(c, true); yield* weighB(c); yield* toStart(c); yield* c.until(lit(c, 15));
  },
  *load(c) { yield* upC(c); yield* load(c); },
  *up(c) { yield* upC(c); yield* toD(c); yield* weighD(c); yield* c.jump(27.4); },
  *winch(c) {
    yield* c.until(() => hisGem(c) && c.ox() < 32 && c.o.ground); yield* board(c);
    yield* c.until(() => crateX(c) < 18.85); yield* outOfPit(c); yield* c.jump(25.4);
  },
  *top(c) { yield* holdK(c); yield* upK(c); },
};
function* all(c, S, names) { for (const n of names) yield* S[n](c); }
export function* fire(c) { yield* all(c, F, ['gems', 'room1', 'load', 'up', 'winch', 'top']); yield* finish(c); }
export function* water(c) { yield* all(c, W, ['room1', 'load', 'up', 'winch', 'top']); yield* finish(c); }

export const mistakes = {
  // The crate is shoved under the lift while nobody holds it down: it jams the lift until the bell brings it back.
  'crate stuck under the lift': {
    *fire(c) { yield* all(c, F, ['gems', 'room1']); yield* c.go(18.4); yield* c.jump(15.5); yield* push(c, 2, () => crateX(c) > 21.95); yield* bell(c); yield* fromLeft(c); yield* all(c, F, ['load', 'up', 'winch', 'top']); yield* finish(c); },
    *water(c) { yield* all(c, W, ['room1']); yield* c.go(18.4); yield* c.jump(15.5); yield* c.until(() => crateX(c) > 21.95); yield* c.until(() => crateX(c) < 17.1 && c.ox() > 14); yield* all(c, W, ['load', 'up', 'winch', 'top']); yield* finish(c); },
  },
  // The crate is spent as counterweight on the middle floor: both get up, but without it. Back down, push it off the plate again.
  'crate left behind': {
    *fire(c) {
      yield* all(c, F, ['gems', 'room1']); yield* c.go(18.4); yield* c.jump(15.5); yield* c.go(14.8); yield* c.jump(12.4); yield* c.go(12.1);
      yield* c.until(() => crateX(c) < 13.4); yield* c.jump(10.4); yield* c.go(10.2); yield* c.jump(8.5); yield* c.go(8.3); yield* c.jump(6.5);
      yield* c.go(4.6); yield* c.until(at(c, 12, 1, 14)); yield* c.jump(6.6); yield* c.go(7); yield* c.jump(10); yield* c.jump(11.2);
      yield* c.until(upstairs(c)); yield* c.wait(30); yield* c.go(9); yield* c.land(9); yield* c.go(10.4);
      yield* push(c, 2, () => crateX(c) > 15); yield* c.until(() => c.ox() > 21.5 && at(c, 22, 0, 16)()); yield* push(c, 2, () => crateX(c) > 21.95); yield* all(c, F, ['up', 'winch', 'top']); yield* finish(c);
    },
    *water(c) {
      yield* all(c, W, ['room1']); yield* c.until(() => c.ox() < 12.6 && at(c, 12, 0, 16)()); yield* push(c, 1, () => crateX(c) < 13.2);
      yield* c.until(upstairs(c)); yield* c.jump(10.6); yield* c.go(10.2); yield* c.jump(8.5); yield* c.go(8.3); yield* c.jump(6.5);
      yield* c.go(4.6); yield* c.until(at(c, 12, 1, 14)); yield* c.jump(6.6); yield* c.go(7); yield* c.jump(10); yield* c.jump(11.2);
      yield* c.until(() => crateX(c) > 14.9); yield* overMid(c); yield* c.go(14.8); yield* c.jump(16.5); yield* c.go(16.8); yield* c.jump(18.6); yield* c.go(20);
      yield* c.jump(23.1); yield* c.go(22); yield* c.until(() => crateX(c) > 20.9 && Math.abs(crate(c).vx) < 0.01); yield* c.jump(19.4);
      yield* all(c, W, ['up', 'winch', 'top']); yield* finish(c);
    },
  },
  // Upstairs the crate is pushed right across the plate and off the edge on the left. Bell, and bring it up a second time.
  'crate pushed over the edge': {
    *fire(c) {
      yield* all(c, F, ['gems', 'room1', 'load', 'up', 'winch']); yield* c.go(19.8); yield* c.until(() => at(c, 16, 0, 11)() && c.ox() < 17.5);
      yield* push(c, 1, () => crateX(c) < 10); yield* c.jump(7.2); yield* c.until(() => crateX(c) > 16.9);
      yield* c.go(4.6); yield* fromLeft(c); yield* all(c, F, ['load', 'up', 'winch', 'top']); yield* finish(c);
    },
    *water(c) {
      yield* all(c, W, ['room1', 'load', 'up', 'winch']); yield* holdK(c); yield* c.go(9.4); yield* c.land(); yield* c.go(8.3); yield* c.jump(6.5); yield* c.go(4.6); yield* c.until(() => crateX(c) < 10); yield* c.go(2); yield* c.until(() => c.o.ground && c.orow() > 13.9); yield* c.jump(2);
      yield* c.until(() => c.ox() > 7); yield* all(c, W, ['load', 'up', 'winch', 'top']); yield* finish(c);
    },
  },
  // Lia walks into the lava on the top floor: both start again at the upper lantern.
  'death after the second lantern': {
    *fire(c) { yield* all(c, F, ['gems', 'room1', 'load', 'up', 'winch', 'top']); yield* c.go(17.3); yield* c.until(() => c.s.deaths > 0 && c.s.status === 'play'); yield* finish(c); },
    *water(c) { yield* all(c, W, ['room1', 'load', 'up', 'winch', 'top']); yield* c.go(17.3); yield* c.until(lit(c, 6)); yield* c.go(17.8); yield* c.jump(19.6); yield* c.go(21.9); yield* c.jump(23.4); while (!c.s.deaths) yield 2; yield* c.until(() => c.s.status === 'play'); yield* finish(c); },
  },
  // The crate jams the lift, then Lia drops back to the first room and touches the lava: the lower lantern puts everything right.
  'death after the first lantern': {
    *fire(c) { yield* all(c, F, ['gems', 'room1']); yield* overCrate(c); yield* push(c, 2, () => crateX(c) > 21.95 || c.s.deaths); yield* c.until(() => c.s.deaths > 0 && c.s.status === 'play'); yield* all(c, F, ['load', 'up', 'winch', 'top']); yield* finish(c); },
    *water(c) {
      yield* all(c, W, ['room1']); yield* c.go(23.1); yield* c.jump(24.5); yield* c.jump(26.1); yield* c.run(28.4); yield* c.land(28.4); yield* c.jump(26.3); yield* c.go(25.6); yield* c.jump(21.6);
      while (!c.s.deaths) yield 1; yield* c.until(() => c.s.status === 'play'); yield* all(c, W, ['load', 'up', 'winch', 'top']); yield* finish(c);
    },
  },
};
