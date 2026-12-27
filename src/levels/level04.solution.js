// Entities: 1 traded crate, 4 gate button B, 6 climbing crate, 13 dropped crate.
const T = 32, bx = (c, k) => c.ent(k).x / T, still = (c, k) => Math.abs(c.ent(k).vx) < 0.05 && c.ent(k).ground;
// Stop near x on ice: steer against the slide.
function* glide(c, x, tol = 0.25) {
  for (let n = 0; n < 900; n++) {
    const d = x - c.x, v = c.p.vx / T, stop = v * Math.abs(v) * T / 0.26;
    if (Math.abs(d) < tol && Math.abs(v) < 0.01) return;
    yield Math.abs(d) < tol * 0.6 && Math.abs(v) < 0.012 ? 0 : stop < d ? 2 : 1;
  }
  throw new Error('glide timed out');
}

export function* fire(c) {
  yield* c.run(9.2); yield* c.jump(5.8);
  yield* c.go(3.8); yield* c.jump(1.8); yield* c.go(2);
  yield* c.jump(5); yield* c.jump(6); yield* c.jump(7); yield* c.go(7);
  // Lia's crate comes gliding in: get behind it and push it into the nook.
  yield* c.until(() => bx(c, 1) < 15.6 && still(c, 1));
  c.say('crate at', bx(c, 1).toFixed(2));
  yield* c.run(bx(c, 1) - 1.6); yield* c.jump(bx(c, 1) + 1.1);
  yield* glide(c, Math.min(16.5, bx(c, 1) + 1.1), 0.2);
  yield* c.run(8.1); yield* c.until(() => c.on('A'), 120, 1);
  // Up to the third room, with a hop to the left for the gem.
  yield* c.go(8); yield* c.jump(7); yield* c.go(7); yield* c.jump(5); yield* c.go(3); yield* c.go(4.9);
  yield* c.jump(7); yield* c.go(7); yield* c.jump(9); yield* c.go(9.4);
  yield* c.until(() => c.on('B') && c.ent(5).y <= 8 * T);
  yield* c.run(13.9); yield* c.until(() => bx(c, 6) > 14.95 && still(c, 6), 200, 2);
  yield* c.until(() => Math.abs(c.p.vx) < 0.05);
  yield* c.jump(15); yield* c.jump(16);
  yield* c.until(() => c.o.ground && c.ox() < 20.4 && c.orow() < 11); yield* c.go(17);
  // Hold the lift button until Lia is up.
  yield* c.until(() => c.o.ground && c.orow() < 8.1 && c.ox() < 18.6 && c.ent(9).got);
  yield* c.go(18); yield* c.jump(21.3); yield* c.run(30.6); yield* c.go(32.9);
  // Hold the gate until the crate drops down, then climb on it.
  yield* c.until(() => bx(c, 13) > 30.9 && c.ent(13).ground && c.ent(13).y > 6 * T);
  yield* c.jump(bx(c, 13)); yield* c.go(bx(c, 13)); yield* c.jump(30);
  yield* c.run(27.4); yield* c.jump(26); yield* c.run(22.5); yield* c.exit();
}

export function* water(c) {
  yield* c.run(25.8); yield* c.jump(29.2);
  yield* c.go(31.2); yield* c.jump(33.2); yield* c.go(33);
  yield* c.jump(30); yield* c.go(27.2);
  yield* c.until(() => c.o.ground && c.orow() < 13.5);
  // Run-up from the bump, kick the crate under the icicles.
  yield* c.run(18.3); yield* glide(c, 20, 0.4);
  yield* c.jump(20); // white gem
  yield* c.run(27); yield* c.go(28.6);
  yield* c.until(() => c.on('A') && c.row < 13.1);
  yield* c.go(29); yield* c.jump(31); yield* c.go(33); yield* c.go(31.1); yield* c.jump(29); yield* c.go(28.5); yield* c.jump(26.8);
  yield* c.run(25.6); yield* c.go(25);
  yield* c.until(() => c.o.ground && c.orow() < 8.1); // Ishir needs the gate until he is up
  yield* c.run(24.1); yield* c.jump(21); yield* c.go(19.6);
  yield* c.until(() => c.row < 8.1); yield* c.go(17.5);
  yield* c.until(() => c.ent(9).got);
  yield* c.go(16); yield* c.jump(14); yield* c.go(7.6);
  yield* c.until(() => c.on('D') && c.ent(12).y <= 4 * T + 1);
  yield* c.go(3.6); yield* c.jump(1.9); yield* c.go(2); yield* c.jump(5);
  yield* c.run(9.2); yield* c.jump(11); yield* c.run(26.6); yield* c.land();
  // Push the crate over the edge for Ishir.
  yield* c.until(() => bx(c, 13) > 30.9, 300, 2);
  yield* glide(c, 28, 0.4); yield* c.run(27.4); yield* c.jump(25.9); yield* c.run(19); yield* c.exit();
}
