// Proof run for level 27. Entities are looked up by type and cell.
const T = 32, idx = (c, type, x, y) => c.L.ents.findIndex((d) => d.type === type && d.x === x && d.y === y);
const find = (c, type, x, y) => c.ent(idx(c, type, x, y));
const col = (b) => (b.x + 15) / T - 0.5;
const still = (o) => o.ground && Math.abs(o.vx) < 0.01;
const open = (c, x, y) => { const k = idx(c, 'platform', x, y), d = c.L.ents[k]; return () => Math.abs(c.ent(k).x - d.px - d.dx * T) + Math.abs(c.ent(k).y - d.py - d.dy * T) < 2; };
const home = (c, x, y) => { const e = find(c, 'platform', x, y); return () => Math.abs(e.x - x * T) + Math.abs(e.y - y * T) < 1; };
const lit = (c, x, y) => () => find(c, 'lantern', x, y).lit;
function* push(c, bit, fn, max = 900) { let n = 0; while (!fn()) { if (++n > max) throw new Error(`${c.i ? 'water' : 'fire'}: push timed out: ${fn}`); yield bit; } }
const seq = (...legs) => function* (c) { for (const f of legs) yield* f(c); };

// ---- floor 1: he hops off first and keeps the wind blowing for her
function* fire1(c) {
  yield* c.go(31.3); yield* c.until(open(c, 31, 20.75)); yield* c.jump(29.8); yield* c.go(28);
  yield* c.until(() => c.ox() < 24.6 && c.orow() < 16.1); yield* c.jump(28.9);
  yield* c.run(27.4); yield* c.jump(23.8); yield* c.go(23.4);
}
function* water1(c) {
  yield* c.go(33.4); yield* c.until(() => c.on('u')); yield* c.go(25.5); yield* c.until(() => c.row < 15.9); yield* c.land(23.8); yield* c.go(24);
}
// ---- floor 2: the crate rides along and takes his place on the plate
function* fire2(c) {
  const k = find(c, 'box', 22, 16);
  yield* c.until(lit(c, 23, 16)); yield* c.until(() => c.ox() < 9); yield* c.go(23.2);
  yield* push(c, 1, () => col(k) < 12.2); yield* c.go(13.6); yield* c.jump(col(k), 5); yield* c.jump(10.4); yield* push(c, 2, () => col(k) > 13.4); yield* c.go(12.2);
  yield* c.until(open(c, 11, 17)); yield* push(c, 2, () => c.on('a'));
  yield* c.go(15.1); yield* c.until(home(c, 11, 17)); yield* push(c, 1, () => c.x < 14.2); yield* c.land(13.5); yield* c.go(13.5);
  yield* c.until(() => c.ox() < 9.5 && c.orow() < 12); yield* c.until(home(c, 11, 17));
}
function* fire2b(c) {
  yield* c.go(4.5); yield* c.until(open(c, 2, 12)); yield* c.run(3); yield* c.until(() => c.p.vy < -5, 90, 1); yield* climb(c);
}
function* up(c, x) { let n = 0; while (c.row > 6.2) { if (++n > 600) throw new Error('up() timed out'); yield c.air(4.5); } yield* c.land(x); }
function* climb(c, to = 8.6) { yield* up(c, 7.3); yield* c.go(to); }
function* water2(c) {
  yield* c.until(lit(c, 23, 16)); yield* c.go(23.4); yield* c.jump(22, 6); yield* c.jump(20.6); yield* c.go(8.5);
  yield* c.until(() => c.ox() > 11.7 && c.ox() < 12.6 && still(c.o) && col(find(c, 'box', 22, 16)) > 13.3); yield* c.go(11.2);
  const top = open(c, 11, 17); yield* c.until(() => c.on('a') && c.ox() < 14.2 && top()); yield* c.jump(9.9);
}
function* water2b(c) {
  yield* c.go(6); yield* c.until(() => c.ox() > 6.5 && c.ox() < 9 && c.orow() < 9); yield* gem(c);
}
function* gem(c) { yield* up(c, 1.8); yield* climb(c, 9.4); }
// ---- floor 3: she gets off at the crate, he goes home and blows both back
function* fire3(c) {
  yield* c.until(lit(c, 9, 8)); yield* c.until(() => c.ox() > 12 && still(c.o)); yield* c.run(11);
  yield* c.until(() => c.ox() > 23 && c.orow() < 8.3 && still(c.o)); yield* c.until(home(c, 11, 9));
  yield* c.go(10); yield* c.until(() => c.ox() < 15.9 && c.o.ground); yield* c.go(9.2);
}
function* fire3b(c) { // out of the crate's way, onto the step; when it lies on the plate he walks over it: last ride
  yield* c.go(9); yield* c.jump(7); yield* c.until(() => c.on('p') && col(find(c, 'box', 23, 8)) < 8.1);
  yield* last0(c);
}
function* last0(c) {
  yield* c.until(() => c.on('p'));
  for (;;) {
    yield* c.until(home(c, 11, 9)); yield* c.run(11); yield* c.go(13.6); yield* c.until(open(c, 11, 9)); yield* c.go(27.4); yield* c.until(() => c.ox() < 26.8);
    yield* c.jump(29.3); yield* push(c, 2, () => c.x > 32.9); yield* c.land(33.7); yield* c.go(30);
    yield* c.until(() => (c.ox() > 30.5 && c.orow() < 8.3) || c.on('w'));
    if (!c.on('w')) return yield* c.exit();
    yield* c.run(21.4); yield* c.jump(15.6); // she rode home: out through the door, and she blows him back
  }
}
function* hopOff(c) { yield* c.jump(Math.max(25.5, c.x)); } // straight up: the lift leaves from under her
function* water3(c) {
  yield* c.until(lit(c, 9, 8)); yield* c.go(13.8); yield* c.until(() => c.x > 25.3); yield* hopOff(c); yield* c.go(26); yield* c.go(25.2);
  yield* send(c);
}
function* send(c) {
  const k = find(c, 'box', 23, 8);
  yield* c.until(() => c.on('w')); yield* push(c, 1, () => col(k) < 22.2); yield* c.go(24);
  yield* c.until(() => col(k) < 15); yield* c.run(21.4); yield* c.jump(15.6);
}
function* water3b(c) {
  const k = find(c, 'box', 23, 8);
  yield* push(c, 1, () => c.on('p') && col(k) < 8.1);
  yield* last1(c);
}
function* last1(c, dream = 0) {
  for (;;) {
    yield* c.go(9.4); yield* c.until(() => c.ox() > 13 && c.ox() < 15 && still(c.o)); yield* c.run(11);
    yield* c.until(() => c.ox() > 28.8 || (c.x > 24 && c.ox() > 28)); yield* c.wait(dream); dream = 0;
    if (c.x > 22.5) { yield* c.jump(25.5); yield* c.go(27.6); yield* c.until(open(c, 29, 7)); return yield* c.exit(); } // off half way
    yield* c.until(home(c, 11, 9)); yield* c.go(10); yield* c.until(() => c.ox() < 15.9 && c.o.ground); yield* c.go(9.2);
  }
}
export const fire = seq(fire1, fire2, fire2b, fire3, fire3b);
export const water = seq(water1, water2, water2b, water3, water3b);

// ---- plausible mistakes, each of them still won
const died = (c) => () => c.s.deaths > 0 && c.s.status === 'play' && c.p.ground;
export const mistakes = {
  // on the last ride she stays on the lift and goes home: he leaves the plate, runs out through the door and she blows him back
  'she rides home': {
    fire,
    water: seq(water1, water2, water2b, water3, function* (c) { yield* push(c, 1, () => c.on('p') && col(find(c, 'box', 23, 8)) < 8.1); yield* last1(c, 200); }),
  },
  // he tries to jump the gap after the second lantern
  'death after the second lantern': {
    fire: seq(fire1, fire2, fire2b, function* (c) {
      yield* c.until(lit(c, 9, 8)); yield* c.until(() => c.ox() < 10.5); yield* push(c, 2, () => c.s.deaths > 0); yield* c.until(died(c));
    }, fire3, fire3b),
    water: seq(water1, water2, water2b, function* (c) { yield* c.until(died(c)); }, water3, water3b),
  },
  // the crate falls down the shaft to floor 1: bell
  'first crate down the shaft': {
    fire: seq(fire1, function* (c) {
      const k = find(c, 'box', 22, 16);
      yield* c.until(lit(c, 23, 16)); yield* c.until(() => c.ox() < 9); yield* c.go(23.4); yield* c.jump(22, 6); yield* c.jump(20.6);
      yield* push(c, 2, () => col(k) > 24.95 || k.y > 16.3 * T); yield* c.go(21); yield* c.jump(21); yield* c.until(() => Math.abs(col(k) - 22) < 0.1, 60);
      yield* c.go(20.6); yield* c.jump(22, 6); yield* c.jump(23.4);
    }, fire2, fire2b, fire3, fire3b),
    water,
  },
  // she pushes the crate to the right, against the door, where nobody gets behind it: he drops down on the left and rings
  'second crate against the door': {
    fire: seq(fire1, fire2, fire2b, function* (c) {
      const k = find(c, 'box', 23, 8);
      yield* c.until(lit(c, 9, 8)); yield* c.until(() => c.ox() > 12 && still(c.o)); yield* c.run(11); yield* c.until(() => col(k) > 27.5);
      yield* c.until(home(c, 11, 9)); yield* c.go(8.6); yield* c.jump(6.6); yield* c.land(1.5);
      yield* c.go(1.2); yield* c.jump(1.2); yield* c.until(() => Math.abs(col(k) - 23) < 0.1, 60); yield* climb(c, 10);
      yield* c.until(() => c.ox() < 15.9 && c.o.ground); yield* c.go(9.2);
    }, fire3b),
    water: seq(water1, water2, water2b, function* (c) {
      const k = find(c, 'box', 23, 8);
      yield* c.until(lit(c, 9, 8)); yield* c.go(13.8); yield* c.until(() => c.x > 25.3); yield* hopOff(c); yield* c.go(24.2); yield* c.jump(21.6, 5); yield* c.go(21.6);
      yield* push(c, 2, () => col(k) > 27.8); yield* c.go(25.5); yield* c.until(() => Math.abs(col(k) - 23) < 0.1); yield* send(c);
    }, water3b),
  },
};
