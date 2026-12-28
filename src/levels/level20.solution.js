// Proof run for level 20. Entities are looked up by type and cell so that edits to the level don't shift indices.
const find = (c, type, x, y) => c.ent(c.L.ents.findIndex((d) => d.type === type && d.x === x && d.y === y));
const isOpen = (c, x, y) => { const k = c.L.ents.findIndex((d) => d.type === 'platform' && d.x === x && d.y === y), d = c.L.ents[k]; return () => Math.abs(c.ent(k).x - (d.px + d.dx * 32)) < 2; };
const col = (b) => (b.x + 15) / 32 - 0.5;
const his = (c) => find(c, 'box', 5, 10), hers = (c) => find(c, 'box', 25, 10), key = (c) => find(c, 'box', 22, 15);
const still = (o) => o.ground && Math.abs(o.vx) < 0.01;
// Walk towards x until something is true (keeps pushing a crate).
function* pushTill(c, bit, fn, max = 900) { let n = 0; while (!fn()) { if (++n > max) throw new Error(`${c.i ? 'water' : 'fire'}: pushTill timed out: ${fn}`); yield bit; } }
const drop = function* (c, x, row) { yield* c.go(x); yield* c.until(() => c.p.ground && c.row > row - 0.6); };

// ---- room 1
function* code0(c) {
  yield* c.go(5); yield* c.go(6.4); yield* c.jump(9.7); yield* c.go(11); yield* c.jump(11); // over the moon to the star, and the gem above it
  yield* c.go(8);
  yield* c.until(isOpen(c, 2, 5));
  yield* c.go(4.2); yield* drop(c, 2.6, 10);
}
function* code1(c) {
  yield* c.go(18); yield* c.go(15); yield* c.go(14.3); yield* c.jump(14);
  yield* c.go(16.4); yield* c.jump(19.8); yield* c.go(23);
  yield* c.until(isOpen(c, 20, 5));
  yield* drop(c, 20.6, 10);
}
// ---- room 2
function* mirrors0(c) {
  const box = his(c);
  yield* c.go(3.2);
  let calm = 0; yield* c.until(() => (calm = c.orow() > 9.9 && c.ox() > 25.5 && still(c.o) ? calm + 1 : 0) > 20); // she stands in the way of hers, and stays there
  yield* pushTill(c, 2, () => col(box) > 8.8);
  yield* c.until(isOpen(c, 14, 11)); // now he holds his still while she pushes
  yield* c.go(7.1); yield* c.jump(10.5, 5); yield* c.jump(10);
  yield* c.go(11.7); yield* c.jump(13); yield* drop(c, 14.4, 14);
}
function* mirrors1(c) {
  const box = hers(c);
  yield* c.go(23.4); yield* c.jump(26.6, 4); yield* c.jump(26.6); yield* c.go(26.2);
  yield* c.until(() => c.on('m1') && still(c.o));
  yield* pushTill(c, 1, () => col(box) < 22.2);
  yield* c.until(isOpen(c, 17, 11));
  yield* c.go(23.6); yield* c.jump(20.6, 5); yield* c.go(20.3); yield* c.jump(19);
  yield* drop(c, 17.6, 14);
}
const lamp = (c, x, y) => () => find(c, 'lantern', x, y).lit;
// ---- room 3
function* hop(c) { yield* c.run(23.9); yield* c.jump(27.6); } // over the goo
function* portal0(c) {
  yield* c.go(15.3); yield* c.until(lamp(c, 16, 14));
  yield* c.until(() => c.on('s')); // she keeps the plate in the chamber down
  yield* c.go(18.4); yield* c.run(19.3); yield* c.land(20); yield* c.go(20.6); yield* c.jump(23.2, 5);
  yield* hop(c);
  yield* pushTill(c, 2, () => c.x < 12); yield* c.land(7.6);
  // wind only when she asks for it: she is back at the crate and has pushed it to the edge
  yield* c.go(9 - 1.9);
}
export function* fire(c) {
  yield* code0(c); yield* mirrors0(c); yield* portal0(c); yield* last0(c);
}
function* last0(c, end) {
  yield* c.go(5.9);
  yield* c.until(() => col(key(c)) > 23.6 && still(c.o));
  yield* c.go(7);
  yield* c.until(() => c.ox() < 9);
  yield* together0(c); yield* lake0(c, end);
}
function* together0(c) { yield* c.go(3); yield* c.until(lamp(c, 4, 14)); yield* c.until(isOpen(c, 1, 15)); yield* drop(c, 1.6, 20); }
function* lake0(c, end) {
  yield* c.go(4); yield* c.until(() => c.orow() > 19); yield* c.go(7.1);
  yield* c.jump(10.5); yield* c.go(10.9); yield* c.jump(13.5); yield* c.go(13.9); yield* c.jump(16.4); yield* c.go(16);
  yield* c.until(() => c.ox() > 26);
  yield* c.go(17); yield* c.jump(19.5); yield* c.go(20.2); yield* c.jump(23.5); yield* c.go(23.9); yield* c.jump(26.2);
  yield* (end || ((c) => home(c, 32)))(c);
}
function* home(c, x) { yield* c.go(x); yield* c.until(() => c.ent(c.L.ents.length - 1).got && (x > 32 || (c.row < 3.1 && c.p.ground)));
  if (x > 32) { yield* c.until(() => c.ox() < 30.5); yield* c.go(31.3); if (c.row > 3.2) yield* c.jump(29.6, 6); } // the lift is sinking: hop off the bridge
  yield* c.exit();
}

function* portal1(c) {
  yield* c.go(16.7); yield* c.until(lamp(c, 16, 14));
  yield* c.go(18.4); yield* c.run(19.3); yield* c.land(20); yield* c.go(20.6); yield* c.jump(23.2, 5);
  yield* hop(c);
  yield* pushTill(c, 2, () => c.x < 15); yield* c.land(10);
  yield* c.until(() => c.ox() < 8.7 && c.orow() < 14.5); // he is through
}
export function* water(c) {
  yield* code1(c); yield* mirrors1(c); yield* portal1(c); yield* last1(c);
}
function* last1(c, end) { yield* toLantern(c); yield* together1(c); yield* lake1(c, end); }
function* toLantern(c) { yield* backAndPush(c); yield* follow(c); }
function* backAndPush(c) {
  yield* pushTill(c, 2, () => c.x > 20); yield* c.land(28);
  yield* c.go(27.2); yield* c.jump(24.1); yield* c.go(23.3); yield* c.jump(20.6, 5);
  yield* pushTill(c, 2, () => col(key(c)) > 23.8);
}
function* pushOn(c) { yield* pushTill(c, 2, () => col(key(c)) > 23.8); yield* follow(c); }
function* follow(c) { // the crate has taken her place on the plate
  yield* c.until(() => c.on('s'));
  yield* hop(c); yield* pushTill(c, 2, () => c.x < 9); yield* c.land(7.6);
}
function* together1(c) { yield* c.go(5); yield* c.until(lamp(c, 4, 14)); yield* c.until(isOpen(c, 1, 15)); yield* drop(c, 1.6, 20); }
function* lake1(c, end) {
  yield* c.go(6); yield* c.until(() => c.ox() > 15.5);
  yield* c.go(7.1); yield* c.jump(10.5); yield* c.go(10.9); yield* c.jump(13.5); yield* c.go(13.9); yield* c.jump(16.4); yield* c.go(17);
  yield* c.jump(19.5); yield* c.go(20.2); yield* c.jump(23.5); yield* c.go(23.9); yield* c.jump(26.2);
  yield* (end || ((c) => home(c, 33)))(c);
}

// ---- plausible mistakes, each of them still won
const died = (c, n) => () => c.s.deaths >= n && c.s.status === 'play' && c.p.ground;
const bell = (c, x, y) => () => find(c, 'bell', x, y).t < 60;
export const mistakes = {
  // he pushes before she stands in the way: her crate ends in the corner, so she rings the bell
  'crates pushed without the partner': {
    *fire(c) {
      yield* code0(c); yield* c.go(3.2);
      yield* pushTill(c, 2, () => col(hers(c)) > 28.6);
      yield* c.go(3.2); yield* c.until(bell(c, 28, 8)); yield* c.wait(20);
      yield* mirrors0(c); yield* portal0(c); yield* last0(c);
    },
    *water(c) {
      yield* code1(c); yield* c.go(23.4);
      yield* c.until(() => col(hers(c)) > 28.6 && c.ox() < 3.4 && still(c.o));
      yield* c.go(27.6); yield* c.jump(28);
      if (find(c, 'bell', 28, 8).t > 60) yield* c.jump(28);
      yield* c.go(23.4);
      yield* mirrors1(c); yield* portal1(c); yield* last1(c);
    },
  },
  // she pushes the crate the wrong way, against the step, where nobody can get behind it
  'crate in the corner': {
    fire,
    *water(c) {
      yield* code1(c); yield* mirrors1(c);
      yield* c.go(16.7); yield* c.until(lamp(c, 16, 14));
      yield* c.go(18.4); yield* c.run(19.3); yield* c.land(20); yield* c.go(20.6); yield* c.jump(23.4, 5);
      yield* pushTill(c, 1, () => col(key(c)) < 19.1);
      yield* c.go(20.6); yield* c.jump(18.2, 6); yield* c.go(16); yield* c.jump(16);
      yield* c.until(() => Math.abs(col(key(c)) - 22) < 0.2);
      yield* portal1(c); yield* last1(c);
    },
  },
  // the wind blows while she is on the plate: the crate lands beside him in the closed room and blocks the portal
  'crate sent into the closed room': {
    *fire(c) {
      yield* code0(c); yield* mirrors0(c); yield* portal0(c); yield* c.go(5.9);
      yield* c.until(() => col(key(c)) > 23.6 && c.on('s') && still(c.o)); yield* c.go(7);
      yield* c.until(() => col(key(c)) < 9); yield* last0(c);
    },
    *water(c) {
      yield* code1(c); yield* mirrors1(c); yield* portal1(c); yield* backAndPush(c);
      const k = key(c);
      yield* c.go(22.6); yield* c.jump(col(k), 5); yield* c.jump(27.6); yield* pushTill(c, 2, () => c.x < 15); yield* c.land(10); yield* c.go(10);
      yield* c.until(() => col(k) < 9 && c.ox() < 6.3); yield* c.wait(30);
      yield* pushTill(c, 2, () => c.x > 20); yield* c.land(28); yield* c.go(27.2); yield* c.jump(24.1); yield* c.go(20); yield* c.jump(18); yield* c.go(16); yield* c.jump(16);
      yield* c.until(() => Math.abs(col(k) - 22) < 0.2); yield* c.go(18.4); yield* c.run(19.3); yield* c.land(20);
      yield* pushOn(c); yield* together1(c); yield* lake1(c);
    },
  },
  // he walks into the goo after the second lantern
  'death after the second lantern': {
    *fire(c) {
      yield* code0(c); yield* mirrors0(c); yield* portal0(c);
      yield* c.go(5.9); yield* c.until(() => col(key(c)) > 23.6 && still(c.o)); yield* c.go(7); yield* c.until(() => c.ox() < 9);
      yield* together0(c); yield* c.go(4); yield* c.until(() => c.orow() > 19); yield* c.go(7);
      yield* c.until(() => c.s.deaths > 0, 200, 2); yield* c.until(died(c, 1));
      yield* together0(c); yield* lake0(c);
    },
    *water(c) {
      yield* code1(c); yield* mirrors1(c); yield* portal1(c); yield* toLantern(c);
      yield* together1(c); yield* c.go(6); yield* c.until(died(c, 1));
      yield* together1(c); yield* lake1(c);
    },
  },
  // at the top he runs for the door and she dawdles: the lift takes her down again, he jumps after her and they ride once more
  'left behind on the lift': {
    *fire(c) {
      yield* code0(c); yield* mirrors0(c); yield* portal0(c); yield* last0(c, function* (c) {
        yield* c.go(32); yield* c.until(() => c.ent(c.L.ents.length - 1).got && c.row < 3.1 && c.p.ground); yield* c.go(28);
        yield* c.until(() => c.orow() > 18); yield* c.run(31.4); yield* c.land(32);
        yield* c.until(() => c.row > 17 && c.p.ground); yield* c.until(() => c.row < 3.1 && c.p.ground); yield* c.exit();
      });
    },
    *water(c) {
      yield* code1(c); yield* mirrors1(c); yield* portal1(c); yield* last1(c, function* (c) {
        yield* c.go(33); yield* c.until(() => c.ent(c.L.ents.length - 1).got);
        yield* c.until(() => c.row > 18); yield* c.until(() => c.ox() < 30.5 && c.row < 5); yield* c.go(31.3); if (c.row > 3.2) yield* c.jump(29.6, 6); yield* c.exit();
      });
    },
  },
};
