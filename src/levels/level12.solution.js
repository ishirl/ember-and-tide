// Proof run for level 12. Entities are looked up by type and cell.
const T = 32, at = (c, type, x, y) => { const k = c.L.ents.findIndex((d) => d.type === type && d.x === x && d.y === y); if (k < 0) throw new Error(`no ${type} at ${x},${y}`); return c.ent(k); };
const crateX = (c) => (at(c, 'box', 11, 10).x + 15) / T - 0.5;
const ice = (c, x, y) => at(c, 'freeze', x, y).on;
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
const both = (c, f) => f(c.x) && f(c.ox());
// ---- the rooms, one function per player
export function* room1(c) {
  yield* c.go(9);
  yield* c.until(() => ice(c, 10, 21));
  yield* skate(c, 12); yield* c.jump(12);
  yield* c.run(15.2);
  if (c.i) { yield* c.go(17); yield* c.until(() => c.ox() > 29); yield* c.go(18); yield* c.until(() => ice(c, 24, 21)); }
  else { yield* c.go(18); yield* c.until(() => ice(c, 19, 21)); }
  yield* c.run(29.1);
  yield* c.go(c.i ? 29 : 29.8);
  yield* c.jump(31.7); yield* c.go(31.7);
  yield* c.jump(33.4); yield* c.go(33.2);
  yield* c.jump(29.8); yield* c.go(29.5);
}
function* upLeft(c) {
  yield* c.go(5.6);
  yield* c.jump(3.8); yield* c.go(3.6);
  yield* c.jump(1.6); yield* c.go(1.1); yield* c.jump(1.2); yield* c.go(1.8);
  yield* c.jump(5.4); yield* c.go(c.i ? 7 : 5.5);
  yield* c.until(() => at(c, 'lantern', 6, 10).lit);
}
export function* room2(c) {
  if (c.i) {
    yield* c.go(27);
    yield* c.until(() => c.ox() < 23.4 && c.o.ground && Math.abs(c.o.vx) < 0.3);
    yield* c.go(25.3);
    yield* c.until(() => ice(c, 13, 16) && ice(c, 19, 16));
    yield* skate(c, 22);
    yield* c.until(() => c.ox() < 15);
    yield* skate(c, 16);
    yield* c.until(() => c.ox() < 12 && Math.abs(c.o.vx) < 0.3);
    yield* skate(c, 13.6);
    yield* c.until(() => ice(c, 8, 16));
    yield* c.run(6.8);
  } else {
    yield* c.go(25.4);
    yield* c.until(() => ice(c, 19, 16));
    yield* skate(c, 21.8);
    yield* c.until(() => c.ox() < 24 && ice(c, 13, 16));
    yield* skate(c, 14.2);
    yield* c.until(() => ice(c, 8, 16));
    yield* skate(c, 10.4);
    yield* c.until(() => c.ox() < 11);
    yield* c.run(6.8);
  }
  yield* upLeft(c);
}
// Bring the crate to the island, then give it one push from there and stay off the ice: it melts its own way and stops.
export function* shove(c, follow = false) {
  yield* c.until(() => ice(c, 13, 11));
  if (c.x > crateX(c) - 0.9) yield* c.go(crateX(c) - 1.3);
  while (crateX(c) < 18.3) yield 2;
  yield* c.go(17.9);
  yield* c.until(() => ice(c, 20, 11));
  while (c.x < (follow ? 21 : 19.65)) yield 2;
  if (follow) { yield* skate(c, 20.6); return; }
  yield* skate(c, 18.7); yield* c.go(18.6);
}
export function* room3(c) {
  if (c.i) {
    yield* c.go(8);
    yield* c.until(() => crateX(c) > 18.2 && c.ox() > 17.6 && c.ox() < 18.4 && Math.abs(c.o.vx) < 0.3);
    yield* c.go(9.6);
  } else yield* shove(c);
  yield* crossCrate(c);
}
export function* crossCrate(c) {
  yield* c.until(() => c.on('H') && !ice(c, 20, 11) && ice(c, 13, 11));
  if (c.i) yield* c.until(() => c.ox() > 24);
  if (c.x < 18) { yield* c.run(18.2); yield* c.go(18.6); }
  while (c.x < 19.1) yield 2;
  yield* c.jump(crateX(c)); yield* c.go(crateX(c) + 0.2);
  yield* c.jump(24.7); yield* c.go(26);
  yield* c.until(() => at(c, 'platform', 27, 6).y > 255);
}
export function* room4(c) {
  yield* c.go(c.i ? 31 : 32);
  yield* c.until(() => at(c, 'lantern', 31, 7).lit);
  yield* home(c);
}
export function* home(c) {
  yield* c.go(32); yield* c.jump(33.5); yield* c.go(33.2);
  yield* c.jump(30); yield* c.go(28);
  if (!c.i) { yield* c.until(() => ice(c, 15, 5) && c.on('E')); }
  yield* c.run(14.2);
  yield* c.go(13); 
  if (c.i) { yield* c.jump(13); yield* c.go(11); yield* c.until(() => c.ox() < 14); }
  yield* c.go(c.i ? 9 : 7.4);
  yield* c.until(() => at(c, 'heart', 8, 4).got);
  yield* c.exit();
}
function* all(c) { yield* room1(c); yield* room2(c); yield* room3(c); yield* room4(c); }
export const fire = all, water = all;

// ---- plausible mistakes; each must still be winnable
const still = (p) => p.ground && Math.abs(p.vx) < 0.1;
function* ring(c) { yield* c.go(9); yield* c.jump(9); yield* c.until(() => Math.abs(crateX(c) - 11) < 0.1); }
const died = (c) => c.s.deaths >= 1 && c.s.status === 'play' && c.s.t > 10;
const then = (...rooms) => function* (c) { for (const r of rooms) yield* r(c); };
export const mistakes = {
  // Lia runs over first; nobody is left to freeze his pool, so she has to come back
  liaFirst: {
    fire: function* (c) { yield* c.until(() => c.ox() > 28); yield* c.go(9); yield* c.until(() => c.ox() < 19 && still(c.o)); yield* room1(c); yield* then(room2, room3, room4)(c); },
    water: function* (c) { yield* c.go(9); yield* c.run(29); yield* c.go(29.5); yield* c.wait(60); yield* c.run(18); yield* c.go(17); yield* c.until(() => c.ox() > 29); yield* c.go(18); yield* c.until(() => ice(c, 24, 21)); yield* c.run(29.1); yield* c.go(29); yield* c.jump(31.7); yield* c.go(31.7); yield* c.jump(33.4); yield* c.go(33.2); yield* c.jump(29.8); yield* c.go(29.5); yield* then(room2, room3, room4)(c); },
  },
  // floor 2: he hurries to the middle pool and the first one melts behind him before she is on it
  tooFarAhead: {
    fire: function* (c) {
      yield* room1(c); yield* c.go(25.4); yield* c.until(() => ice(c, 19, 16)); yield* skate(c, 21); yield* c.until(() => ice(c, 13, 16)); yield* skate(c, 17.6);
      yield* c.wait(60); yield* c.until(() => ice(c, 19, 16)); yield* c.run(24.7); yield* c.go(25.4); yield* c.until(() => !c.on('C')); yield* c.until(() => c.on('C')); yield* then(room2, room3, room4)(c);
    },
    water: function* (c) {
      yield* room1(c); yield* c.go(27); yield* c.until(() => c.ox() < 23 && still(c.o)); yield* c.go(28.4); yield* c.until(() => c.ox() < 18.4 && still(c.o)); yield* c.wait(60);
      yield* c.go(27); yield* c.until(() => c.ox() > 25); yield* c.go(28); yield* c.wait(30); yield* then(room2, room3, room4)(c);
    },
  },
  // floor 3: he follows the crate, his feet keep the ice, it glides over the plate to the wall; back over the ice and ring the bell
  followsCrate: {
    fire: function* (c) {
      yield* then(room1, room2)(c); yield* shove(c, true); yield* c.until(() => ice(c, 13, 11)); yield* c.go(18); yield* c.run(12); yield* c.go(10);
      yield* c.until(() => Math.abs(crateX(c) - 11) < 0.1 && c.on('D')); yield* room3(c); yield* room4(c);
    },
    water: function* (c) {
      yield* then(room1, room2)(c); yield* c.go(8); yield* c.until(() => c.ox() > 17.6 && still(c.o)); yield* c.go(9.6); yield* c.until(() => c.ox() > 19.6 && still(c.o)); yield* c.wait(60);
      if (at(c, 'button', 22, 10).on) throw new Error('the crate should have slipped past the plate');
      yield* c.go(8); yield* c.until(() => c.ox() < 12); yield* ring(c); yield* room3(c); yield* room4(c);
    },
  },
  // the crate is shoved left, down the stairs
  crateDownstairs: {
    fire: function* (c) { yield* then(room1, room2)(c); yield* c.until(() => c.ox() > 11.8 && c.o.ground); yield* c.go(9.7); yield* c.jump(12.4); yield* c.until(() => crateX(c) < 5 && c.ox() > 8.9 && Math.abs(crateX(c) - 11) > 1); yield* c.until(() => Math.abs(crateX(c) - 11) < 0.1); yield* c.go(12.3); yield* c.jump(9.7); yield* c.go(9.7); yield* room3(c); yield* room4(c); },
    water: function* (c) { yield* then(room1, room2)(c); yield* c.go(9.7); yield* c.jump(12.4); yield* c.until(() => c.ox() > 11.8 && c.o.ground); while (crateX(c) > 4.4) yield c.x < 5.4 ? 0 : 1; yield* c.go(8); yield* c.wait(60); yield* ring(c); yield* room3(c); yield* room4(c); },
  },
  // after the first lantern he walks into the thawed pool with the crate already moved
  deathAfterLantern: {
    fire: function* (c) { yield* then(room1, room2)(c); yield* c.until(() => ice(c, 13, 11)); yield* c.go(9.7); while (crateX(c) < 18.3) yield 2; while (c.s.status === 'play') yield 2; yield* c.until(() => died(c)); yield* room3(c); yield* room4(c); },
    water: function* (c) { yield* then(room1, room2)(c); yield* c.go(8); yield* c.until(() => died(c)); yield* room3(c); yield* room4(c); },
  },
  // at the top he doesn't wait for her lamp
  deathAtTheTop: {
    fire: function* (c) { yield* then(room1, room2, room3)(c); yield* c.go(32); yield* c.until(() => at(c, 'lantern', 31, 7).lit); yield* c.jump(33.5); yield* c.go(33.2); yield* c.jump(30); while (c.s.status === 'play') yield 1; yield* c.until(() => died(c)); yield* home(c); },
    water: function* (c) { yield* then(room1, room2, room3)(c); yield* c.go(31); yield* c.until(() => died(c)); yield* home(c); },
  },
};
