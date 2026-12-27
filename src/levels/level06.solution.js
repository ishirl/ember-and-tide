const T = 32;
// Entity index of the platform at tile x,y; `up` = it has finished rising.
const plat = (c, x, y) => c.L.ents.findIndex((d) => d.type === 'platform' && d.x === x && d.y === y);
const up = (c, x, y) => { const k = plat(c, x, y), d = c.L.ents[k]; return c.ent(k).y <= d.py + d.dy * T + 1; };
const heart = (c) => c.ent(c.L.ents.findIndex((d) => d.type === 'heart')).got;
const crate = (c) => c.ent(c.L.ents.findIndex((d) => d.type === 'box'));
const down = (c, r) => Math.abs(c.row - r) < 0.05;

export function* fire(c) {
  // Floor 1: push the crate into the pit, the light gets through.
  yield* c.go(11); while (crate(c).y < 19.8 * T) yield 2;
  yield* c.go(17.9); yield* c.until(() => up(c, 22, 18)); yield* c.jump(21.5);
  yield* c.go(24.8); yield* c.jump(27); yield* c.jump(28); yield* c.jump(29.3); yield* c.jump(27);
  // Floor 2: water holds the mirror button for us.
  yield* c.go(19.5); yield* c.until(() => up(c, 18, 13)); yield* c.go(16); yield* c.jump(16);
  // The lever turns the left light up to water's gate.
  yield* c.go(8.1); yield* c.jump(4.5); yield* c.go(3);
  yield* c.jump(1.8); yield* c.jump(4); yield* c.jump(5); yield* c.jump(6.2);
  yield* c.jump(3.8); yield* c.go(2); yield* c.run(4.8); yield* c.land(6.2); yield* c.go(6.8); yield* c.jump(9.2);
  // Hall: ride lift 1, then hold the ceiling mirror for water.
  yield* c.go(10.5); yield* c.until(() => up(c, 10, 7) && down(c, 3)); yield* c.go(24); yield* c.jump(24);
  yield* c.go(25); yield* c.until(() => c.orow() < 3.05 && c.ox() < 29.5);
  yield* c.go(17); yield* c.until(() => heart(c)); yield* c.exit();
}

export function* water(c) {
  yield* c.go(7.1); yield* c.until(() => crate(c).y > 19.8 * T); yield* c.jump(10.6);
  yield* c.go(18.6); yield* c.until(() => up(c, 22, 18)); yield* c.go(20); yield* c.jump(20.5);
  yield* c.go(24.8); yield* c.jump(27); yield* c.jump(28); yield* c.jump(29.7); yield* c.jump(31.2);
  yield* c.go(32); yield* c.jump(33.3); yield* c.jump(31);
  // Floor 3: the gate is open by default; hold the button until fire is through.
  yield* c.go(18.6); yield* c.jump(17); yield* c.go(14); yield* c.until(() => c.ox() < 16.8 && c.orow() > 13);
  yield* c.go(12.2); yield* c.until(() => up(c, 11, 9)); yield* c.go(9);
  yield* c.jump(8); yield* c.jump(6.8); yield* c.jump(9.2);
  // Hall: hold the floor mirror until fire is up, then take lift 2.
  yield* c.go(23); yield* c.until(() => c.orow() > 5.95 && Math.abs(c.ox() - 10.5) < 0.3); yield* c.go(26); yield* c.until(() => c.orow() < 3.05 && c.ox() > 11.8);
  yield* c.go(30.5); yield* c.until(() => up(c, 30, 7) && down(c, 3));
  yield* c.go(19); yield* c.until(() => heart(c)); yield* c.exit();
}
