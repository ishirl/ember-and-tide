// Ride the wind: hover in the column at `x` until the feet are above floor row `r` (standing row), then steer to `to` and land.
const ride = function* (c, x, r, to) {
  let n = 0;
  while (c.row > r - 0.15) { if (++n > 900) throw new Error(`ride to row ${r} timed out at ${c.x},${c.row}`); yield c.air(x); }
  do { if (++n > 1200) throw new Error(`ride to ${to} never landed`); yield c.air(to); } while (!c.p.ground);
  yield* c.go(to);
};

export function* fire(c) {
  // bottom floor
  yield* c.run(7); yield* c.jump(11.2);
  yield* c.run(12.1); yield* c.jump(16.5);
  yield* c.run(22.9); yield* c.jump(26.6);
  // water holds `a`
  yield* c.go(30); yield* c.until(() => c.on('a'));
  yield* c.run(32.4); yield* ride(c, 32.4, 15, 30); c.say('up on floor 2');
  yield* c.go(28); yield* c.until(() => c.orow() < 15.2 && c.ox() < 31.5 && c.o.ground);
  // over the lava, blow water across
  yield* c.go(17); yield* c.until(() => c.ox() < 19.5 && c.o.ground);
  // wait for water to blow us across
  yield* c.go(16); yield* c.until(() => c.on('d') && c.o.ground);
  yield* c.run(14.3); yield* c.until(() => c.row < 14.9); yield* c.run(7); yield* c.land(6); c.say('over the water');
  // both in the free shaft for the heart
  yield* c.go(3.5); yield* c.until(() => c.ox() < 2.5);
  yield* c.run(2.2); { const h = c.L.ents.findIndex((d) => d.type === 'heart'); let n = 0; while (!c.ent(h).got) { if (++n > 900) throw new Error('no heart'); yield c.air(1.9); } }
  yield* c.run(3.8); yield* c.land(4.6);
  // lava, then climb while water steers the wind
  yield* c.go(12); yield* c.until(() => c.on('s'));
  yield* c.run(14.2); yield* ride(c, 14.6, 7, 17); c.say('first ledge');
  yield* c.run(19.6); yield* c.land(21); yield* c.go(29); yield* c.go(26); // white gem in the pit
  yield* c.until(() => !c.on('s')); yield* c.run(23.5); yield* ride(c, 23, 7, 26); c.say('over the gap');
  yield* c.go(30); yield* c.jump(30); yield* c.go(31);
  yield* c.until(() => c.on('s')); yield* c.run(32.4); yield* ride(c, 32.4, 3, 30.5); c.say('top');
  yield* c.run(27.6); yield* c.jump(23.8);
  yield* c.go(14.5); yield* c.go(17); c.say('wind for the lower shaft');
  yield* c.until(() => c.orow() < 7.2 && c.o.ground && c.ox() > 8.6);
  yield* c.go(14.5); c.say('wind for the upper shaft');
  yield* c.until(() => c.orow() < 3.2 && c.o.ground && c.ox() > 12.8);
  yield* c.exit();
}

export function* water(c) {
  yield* c.go(5); yield* c.run(6.7); yield* c.jump(10.8);
  yield* c.run(11.7); yield* c.jump(16); yield* c.run(22.9); yield* c.jump(26.6);
  yield* c.go(28); yield* c.until(() => c.orow() < 15.2 && c.on('b'));
  yield* c.go(30); yield* c.run(32.4); yield* ride(c, 32.4, 15, 30.5); c.say('up on floor 2');
  yield* c.go(26.5); yield* c.until(() => c.on('c') && c.o.ground);
  yield* c.run(26.3); yield* c.until(() => c.row < 14.9); yield* c.run(19); yield* c.land(18); c.say('over the lava');
  // through the water, blow fire across
  yield* c.go(5); yield* c.until(() => c.ox() < 7.6 && c.o.ground);
  yield* c.run(2.2); { const h = c.L.ents.findIndex((d) => d.type === 'heart'); let n = 0; while (!c.ent(h).got) { if (++n > 900) throw new Error('no heart'); yield c.air(1.2); } }
  yield* c.until(() => c.ox() > 3.8 && c.o.ground, 900, 0);
  yield* c.run(3.8); yield* c.land(4.6);
  yield* c.go(7.4); c.say('wind in the shafts');
  yield* c.until(() => c.s.gems[c.L.gems.findIndex((g) => g.kind === 'd' && g.y < 400)] && c.ox() < 27);
  yield* c.go(5); c.say('wind over the gap');
  yield* c.until(() => c.orow() < 7.2 && c.o.ground && c.ox() > 24.6);
  yield* c.go(6.5); c.say('wind in the shafts');
  yield* c.until(() => c.on('t'));
  yield* c.run(7.4); yield* ride(c, 7.5, 7, 9.6); yield* c.jump(10); c.say('lower shaft done');
  yield* c.until(() => !c.on('t'));
  yield* c.run(11.2); yield* ride(c, 11.5, 3, 9.5); yield* c.go(5); yield* c.jump(5);
  yield* c.run(11.2); yield* ride(c, 11.5, 3, 13.6);
  yield* c.exit();
}
