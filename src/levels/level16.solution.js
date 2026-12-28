const T = 32;
// Entities are looked up by type and cell, so that edits to the level don't shift anything.
const plat = (c, x, y) => c.ent(c.L.ents.findIndex((d) => d.type === 'platform' && d.x === x && d.y === y));
const def = (c, x, y) => c.L.ents.find((d) => d.type === 'platform' && d.x === x && d.y === y);
const isOpen = (c, x, y) => () => plat(c, x, y).y < (y - 1.8) * T;             // doors rise by two
const rests = (c, x, y, up) => { const e = plat(c, x, y); return Math.abs(e.y / T - (up ? y + def(c, x, y).dy : y)) < 0.01 && e.w > 30; };
const stone = (c, x) => c.ent(c.L.ents.findIndex((d) => d.type === 'crumble' && d.x === x)).s === 0;
const heart = (c) => c.ent(c.L.ents.findIndex((d) => d.type === 'heart')).got;
const lit = (c, x, y) => c.ent(c.L.ents.findIndex((d) => d.type === 'lantern' && d.x === x && d.y === y)).lit;
const partner = (c, a, b, r0, r1) => () => c.ox() > a && c.ox() < b && c.orow() > r0 && c.orow() < r1;

function* spring(c, x, off) { yield* c.run(x); yield* c.until(() => c.p.vy < -5, 60); yield* c.land(off); }
function* lift(c, x, y, side, seat, off) { // board the lift at x,y from `side`, get off at `off`; try again after a missed ride
  const dy = def(c, x, y).dy;
  for (;;) {
    yield* c.go(side); yield* c.until(() => rests(c, x, y, false)); yield* c.jump(seat);
    if (Math.abs(c.row + 1 - plat(c, x, y).y / T) > 0.1) continue;
    yield* c.until(() => rests(c, x, y, true)); yield* c.go(off);
    if (c.row < y + dy - 0.9) return;
  }
}

// ---- legs, also used by the mistakes below
function* fire1(c) { // press for her, then run on hers
  const through = () => c.ox() > 24.8;
  while (!through()) { // the plate lies on a belt: step on, get off, and she has three seconds
    yield* c.until(() => c.ox() > 22.5); yield* c.go(13.4); yield* c.run(15); yield* c.go(13);
    yield* c.until(() => through() || !c.on('a'));
  }
  yield* c.go(12.4); yield* c.until(isOpen(c, 11, 19)); yield* spring(c, 2, 4.2);
}
function* fire2(c) { // wait until she is in the airlock, press, then get into his own
  yield* c.go(4.1); yield* c.until(partner(c, 22.8, 27.2, 14, 16.2)); yield* c.go(5);
  yield* c.until(partner(c, 13.5, 21.4, 14, 16.2));
  yield* c.until(isOpen(c, 7, 15)); yield* c.go(9.5);
  yield* c.until(isOpen(c, 13, 15)); yield* c.go(15); yield* c.go(17); yield* c.until(() => lit(c, 15, 16));
  yield* lift(c, 19, 16.5, 18, 19.3, 17.8);
}
function* fire3(c, she = partner(c, 28.9, 31.3, 7, 8.2)) { // the long clock first, then back with the belt to the short one
  yield* c.go(15.2 - 0.3); yield* c.until(isOpen(c, 14, 11)); yield* c.go(4); yield* c.until(she);
  yield* c.go(16); yield* c.until(partner(c, 4, 20, 7, 8.2));
}
function* fire4(c) {
  yield* c.go(15); yield* c.until(isOpen(c, 14, 11)); yield* c.go(2.6);
  yield* c.until(() => plat(c, 1, 9).x > 3.9 * T); yield* spring(c, 1, 4.2);
  yield* c.go(13.2); yield* c.until(() => lit(c, 14, 8)); yield* lift(c, 15, 8.5, 14, 15.3, 14);
}
function* fire5(c) { // heart, white gem, then sides are changed at a run
  yield* c.go(13.6); yield* c.until(() => heart(c));
  yield* c.run(14.2); yield* c.jump(17.4); yield* c.go(19); yield* c.jump(19); yield* c.go(20);
  yield* c.until(() => c.on('h')); yield* c.run(17.3); yield* c.jump(13.8); yield* c.exit();
}
function* water1(c) {
  yield* c.go(22.8); yield* c.until(isOpen(c, 24, 19)); yield* lift(c, 32, 20.5, 31, 33, 31); yield* c.go(30);
  yield* c.until(partner(c, 3.5, 6.5, 14, 16.2));
}
function* water2(c) {
  yield* c.until(isOpen(c, 28, 15)); yield* c.go(24.5); yield* c.until(isOpen(c, 22, 15)); yield* c.go(21.2);
  yield* c.until(() => rests(c, 19, 16.5, true)); yield* c.go(17.3); yield* c.until(partner(c, 7.6, 12.4, 14, 16.2)); yield* c.go(16);
  yield* c.until(() => lit(c, 15, 16)); yield* c.until(() => c.ox() > 16.7);
  yield* lift(c, 19, 16.5, 18, 19.7, 21.6);
}
function* water3(c) { yield* c.go(30); yield* c.go(31.8); yield* spring(c, 33, 30.8); yield* c.go(29.3); }
function* dash(c) { // over the crumbling stones as soon as both clocks run
  yield* c.until(() => c.on('l') && isOpen(c, 27.75, 7)() && [21, 23, 25, 27].every((x) => stone(c, x)));
  yield* c.run(25); yield* c.jump(23.2); yield* c.run(19); yield* c.go(18);
}
function* water4(c) {
  yield* c.until(partner(c, 3.5, 14, 7, 8.2)); yield* c.go(17.3); yield* c.until(() => rests(c, 15, 8.5, true)); yield* c.go(14);
  yield* c.until(() => lit(c, 14, 8)); yield* lift(c, 15, 8.5, 14, 15.7, 14);
}
function* water5(c) {
  yield* c.go(12.6); yield* c.until(() => heart(c)); yield* c.go(11);
  yield* c.until(() => c.on('g')); yield* c.run(13.7); yield* c.jump(17.2); yield* c.exit();
}
const seq = (...legs) => function* (c) { for (const f of legs) yield* f(c); };
export const fire = seq(fire1, fire2, fire3, fire4, fire5);
export const water = seq(water1, water2, water3, dash, water4, water5);

// ---- plausible mistakes; each must still end in a win
const up = (c) => () => c.s.deaths > 0 && c.s.status === 'play';
const fromLantern2 = [function* (c) { yield* lift(c, 15, 8.5, 14, c.i ? 15.7 : 15.3, 14); }];
export const mistakes = {
  // He presses while she is still outside her airlock: the gate shuts in front of her. They wait for the clock and do it properly.
  pressedTooEarly: {
    fire: seq(fire1, function* (c) { yield* c.go(5); yield* c.go(4.1); yield* c.until(() => !c.on('c')); }, fire2, fire3, fire4, fire5),
    water: seq(water1, function* (c) { yield* c.go(29.3); yield* c.until(() => !c.on('c')); }, water2, water3, dash, water4, water5),
  },
  // Near plate first: the first door opens, the last one doesn't, she drops off the stones and has to take the spring again.
  shortClockFirst: {
    fire: seq(fire1, fire2, function* (c) {
      yield* c.go(17.5); yield* c.until(partner(c, 28.9, 31.3, 7, 8.2)); yield* c.go(16); yield* c.until(partner(c, 20, 29, 9, 12.1));
    }, fire3, fire4, fire5),
    water: seq(water1, water2, water3, function* (c) {
      yield* c.until(isOpen(c, 27.75, 7)); yield* c.run(24); yield* c.until(() => c.row > 11.9); yield* c.land();
    }, water3, dash, water4, water5),
  },
  // After the first lantern he calls her door open again and walks into her pool: back to the lantern, gems kept.
  deathAfterLantern1: {
    fire: seq(fire1, function* (c) {
      yield* c.go(4.1); yield* c.until(partner(c, 22.8, 27.2, 14, 16.2)); yield* c.go(5); yield* c.until(partner(c, 13.5, 21.4, 14, 16.2));
      yield* c.until(isOpen(c, 7, 15)); yield* c.go(9.5); yield* c.until(isOpen(c, 13, 15)); yield* c.go(17); yield* c.until(() => lit(c, 15, 16));
      yield* c.go(18); yield* c.until(() => rests(c, 19, 16.5, true) && isOpen(c, 22, 15)());
      while (!c.s.deaths) yield 2; yield* c.until(up(c)); yield* lift(c, 19, 16.5, 18, 19.3, 17.8);
    }, fire3, fire4, fire5),
    water: seq(water1, function* (c) {
      yield* c.until(isOpen(c, 28, 15)); yield* c.go(24.5); yield* c.until(isOpen(c, 22, 15)); yield* c.go(21.2);
      yield* c.until(() => rests(c, 19, 16.5, true)); yield* c.go(17.3); yield* c.until(partner(c, 7.6, 12.4, 14, 16.2)); yield* c.go(16);
      yield* c.until(up(c)); yield* c.until(() => c.ox() > 16.7); yield* lift(c, 19, 16.5, 18, 19.7, 21.6);
    }, water3, dash, water4, water5),
  },
  // At the top she runs through the door she opened for him, into the lava: both restart at the second lantern.
  deathAfterLantern2: {
    fire: seq(fire1, fire2, fire3, fire4, function* (c) { yield* c.go(13.2); yield* c.until(up(c)); }, ...fromLantern2, fire5),
    water: seq(water1, water2, water3, dash, water4, function* (c) {
      yield* c.go(11); yield* c.until(isOpen(c, 9, 3)); while (!c.s.deaths) yield 1; yield* c.until(up(c));
    }, ...fromLantern2, water5),
  },
  // Worst state: he goes through alone while she holds the plate, and she drops back down through the lift shaft.
  // His inner plate lets him out again, and they change sides as intended.
  wentAheadAlone: {
    fire: seq(fire1, fire2, fire3, fire4, function* (c) {
      yield* c.go(12.6); yield* c.until(isOpen(c, 9, 3)); yield* c.go(6); yield* c.until(() => !c.on('h') && c.orow() > 7.9);
      yield* c.go(4); yield* c.until(isOpen(c, 9, 3)); yield* c.go(12.6);
    }, fire5),
    water: seq(water1, water2, water3, dash, water4, function* (c) {
      yield* c.go(11); yield* c.until(() => c.ox() < 6.5); yield* c.until(() => rests(c, 15, 8.5, false)); yield* c.run(15); yield* c.land(15.5);
      yield* c.go(14); yield* c.until(partner(c, 11, 14, 3, 4.1)); yield* lift(c, 15, 8.5, 14, 15.7, 14);
    }, water5),
  },
};
