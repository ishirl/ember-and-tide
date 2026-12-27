const T = 32;
// Entity lookup by type and tile position, so the script doesn't depend on list order.
const find = (c, type, x, y) => c.L.ents.findIndex((d) => d.type === type && d.x === x && (y === undefined || d.y === y));
const plat = (c, x, y) => c.ent(find(c, 'platform', x, y));
// Is the auto platform that starts at x0,y0 resting at x,y with some of its pause left?
const at = (c, x0, y0, x, y, left) => { const e = plat(c, x0, y0); return Math.abs(e.x / T - x) < 0.01 && Math.abs(e.y / T - y) < 0.01 && e.w > left; };
const stone = (c, x) => c.until(() => c.ent(find(c, 'crumble', x)).s === 0); // wait until the crumbling stone is there

function* gate(c) { // floor 1: over the belt and through the gate; go back and press again if the clock ran out
  for (;;) {
    let n = 0;
    while (c.x < 17.4 && n++ < 260) yield 2;
    if (c.x >= 17.4) return;
    yield* c.go(6);
  }
}
function* pools(c) {
  for (const edge of [20.1, 24.1]) { yield* c.run(edge); yield* c.jump(edge + 3.4); }
}
function* spring(c, x, off) { // step on the pad and steer to the ledge
  yield* c.run(x);
  yield* c.until(() => c.p.vy < -5, 60);
  yield* c.land(off);
}
// Is this player standing on the platform that starts at x0,y0?
const riding = (c, x0, y0) => { const e = plat(c, x0, y0), w = c.L.ents[find(c, 'platform', x0, y0)].w; return c.p.ground && Math.abs(c.row + 1 - e.y / T) < 0.05 && c.x + 0.5 > e.x / T && c.x + 0.5 < e.x / T + w; };
function* raft(c) { // floor 2: ride from the right bank to the left; fire hops for the white gem on the way. Whoever falls springs back up.
  const down = () => c.row > 17.5, white = c.L.gems.findIndex((g) => g.kind === 'd' && g.y === 14.5 * T);
  for (;;) {
    if (down()) {
      yield* c.land();
      if (c.x < 25) { yield* c.go(23.5); yield* c.run(24.1); yield* c.jump(27.5); }
      yield* spring(c, 33, 30.6);
    }
    yield* c.go(29.5);
    yield* c.until(() => at(c, 26, 16.78, 26, 16.78, 30));
    yield* c.run(28); yield* c.go(c.i ? 27.3 : 26.7);
    if (!c.i && !c.s.gems[white]) {
      yield* c.until(() => down() || (c.x < 24.8 && c.x > 24 && plat(c, 26, 16.78).vx < 0));
      if (!down()) yield* c.jump(c.x - 0.6);
    }
    yield* c.until(() => down() || at(c, 26, 16.78, 20, 16.78, 10));
    if (down()) continue;
    yield* c.go(18.6);
    if (!down()) return;
  }
}
function* lift(c, x, y, side, seat, off) { // an auto lift going 3.5 up: board from `side`, get off at `off`; try again after a missed ride
  for (;;) {
    yield* c.go(side);
    yield* c.until(() => at(c, x, y, x, y, 40));
    yield* c.jump(seat);
    if (!riding(c, x, y)) continue;
    yield* c.until(() => at(c, x, y, x, y - 3.5, 20));
    yield* c.go(off);
    if (c.row < y - 3.4) return;
  }
}
// Floor 4 to 5. Side 19 is clear of button t.
const rideUp = (c) => lift(c, 17, 8.5, c.i ? 19 : 18.9, c.i ? 17.8 : 17.2, 16);
function* heart(c) { // both hop at about the same time until it is caught
  yield* c.until(() => c.ox() > 15.5 && c.ox() < 16.5 && c.orow() < 4.1);
  while (!c.ent(find(c, 'heart', 17)).got) { yield* c.jump(16); yield 0; }
}

export function* fire(c) {
  yield* c.go(6);                                      // a: start the clock for the gate and run
  yield* c.run(8.5); yield* c.jump(12);                // white gem over the belt
  yield* gate(c);
  yield* pools(c);
  yield* spring(c, 33, 30.6);
  yield* raft(c);
  yield* c.until(() => plat(c, 16, 16.5).y < 14 * T);  // walk under the lift while it is up
  yield* c.go(14.4);
  yield* c.go(10.9); yield* c.jump(9.2);               // over the lava, red gem
  yield* c.go(5);                                      // p: opens the hatch over water's spring
  yield* c.until(() => c.on('q') && c.orow() < 9);
  yield* c.go(3.6);
  yield* c.until(() => plat(c, 1, 13).x > 3.9 * T);
  yield* spring(c, 2, 4.4);
  yield* c.run(10.6); yield* c.jump(13.2);             // against the belt, red gem
  yield* c.go(14);                                     // r: raises the causeway
  yield* c.until(() => c.ox() < 24.4 && c.orow() < 9);
  yield* c.until(() => c.on('t') && plat(c, 7, 9).x < 3.1 * T);
  yield* c.go(10); yield* stone(c, 7);
  yield* c.jump(7.6); yield* c.jump(5.4, 3);           // crumbling step, out through the hatch
  yield* c.go(2.4);                                    // red gem
  yield* c.until(() => plat(c, 7, 9).x > 6.95 * T);    // the hatch has closed again
  yield* rideUp(c);
  yield* heart(c);
  yield* c.go(13);                                     // v: opens water's gate
  yield* c.until(() => c.on('w'));
  yield* stone(c, 9); yield* c.jump(10.3); yield* c.jump(7); // crumbling stone, red gem
  yield* c.exit();
}

export function* water(c) {
  yield* c.until(() => c.on('a'));
  yield* gate(c);
  yield* pools(c);
  yield* spring(c, 33, 30.6);
  yield* raft(c);
  yield* lift(c, 16, 16.5, 18.5, 16.7, 18.6);
  yield* c.go(21.4); yield* c.jump(24); yield* c.go(31.4); // water pool, blue gem, belt
  yield* c.until(() => c.on('p') && plat(c, 32, 9).x < 29.1 * T);
  yield* spring(c, 33, 31.2);
  yield* c.go(30);                                     // q: opens the hatch over fire's spring
  yield* c.until(() => c.orow() < 13.5 && c.ox() > 3.5);
  yield* c.until(() => c.on('r') && plat(c, 25, 9.2).y < 8.8 * T);
  yield* c.go(23.4); yield* c.jump(21.2);              // causeway, water pool, blue gem
  yield* c.go(20);                                     // t: opens the hatch over the crumbling step
  yield* c.until(() => c.orow() < 8.5 && c.ox() < 11);
  yield* rideUp(c);
  yield* heart(c);
  yield* c.until(() => at(c, 17, 8.5, 17, 5, 30));     // cross the shaft on the lift
  yield* c.go(22);                                     // w: opens fire's gate
  yield* c.until(() => c.on('v'));
  yield* stone(c, 24); yield* c.jump(24.7); yield* c.jump(28); // crumbling stone, blue gem
  yield* c.exit();
}
