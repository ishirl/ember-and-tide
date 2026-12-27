// Fire starts bottom left, water bottom right. Everything they do opens the other one's way; they only meet at the top.
const LEFT = 1, RIGHT = 2;
const got = (c) => c.ent(c.L.ents.findIndex((d) => d.type === 'heart')).got;

export function* fire(c) {
  // floor 1: over the water, through the lava, hold A until water is through her gate
  yield* c.run(3.6); yield* c.jump(7.6); yield* c.go(8.6); yield* c.jump(9.4); yield* c.go(11);
  yield* c.until(() => c.ox() < 25.2);
  yield* c.until(() => c.on('B')); yield* c.go(15.1); yield* c.jump(16); yield* c.jump(14.2);
  // floor 2: lever C starts her lift, button G holds the bridge up
  yield* c.go(12); yield* c.jump(12); yield* c.go(11);
  yield* c.until(() => c.ox() > 26.2 || c.on('D'));
  yield* c.until(() => c.on('D')); yield* c.until(() => c.x > 25, 300, LEFT);
  // floor 3, now on the right half: over the water, hold E, through gate F
  yield* c.go(32); yield* c.run(31.2); yield* c.jump(28.2); yield* c.go(27);
  yield* c.until(() => c.ox() > 10.8 && c.ox() < 17);
  yield* c.until(() => c.on('F')); yield* c.go(22.4); yield* c.jump(22);
  yield* c.go(20.4); yield* c.until(() => !c.on('X')); yield* c.wait(45); yield* c.jump(19); yield* c.jump(21.2);
  // floor 4: over the water, portal to the left half, hold J for her, ride the fan she starts
  yield* c.run(22); yield* c.jump(25.2); yield* c.until(() => c.x < 10, 300, RIGHT);
  yield* c.go(4); yield* c.until(() => c.ox() > 28);
  yield* c.until(() => !c.on('K')); yield* c.go(5.4); yield* c.until(() => c.row < 3.6);
  // top floor: touch the lever at the far end, run back to the middle
  yield* c.go(1.2); yield* c.go(3.4); yield* c.go(12); yield* c.jump(12); yield* c.go(16);
  yield* c.until(() => !c.on('V')); yield* c.wait(150); yield* c.go(16.6); yield* c.until(() => got(c));
  yield* c.exit();
}

export function* water(c) {
  // floor 1: over the lava, through gate A, hold B until fire is through his
  yield* c.run(31.4); yield* c.jump(28); yield* c.until(() => c.on('A')); yield* c.go(23.4); yield* c.jump(23); yield* c.go(22);
  yield* c.until(() => c.ox() > 13.8 || c.orow() < 18);
  // the lift, then the bridge while fire holds it
  const lift = c.L.ents.findIndex((d) => d.type === 'platform' && d.auto);
  while (c.row > 16.1) {
    yield* c.go(21.2); yield* c.until(() => !c.on('C') && c.ent(lift).y > 20.9 * 32);
    yield* c.go(19.5); yield* c.until(() => c.row < 16.1 || c.ent(lift).y > 20.9 * 32 || c.ent(lift).y < c.p.y);
    if (c.row < 16.1) yield* c.go(21);
  }
  yield* c.until(() => c.on('G')); yield* c.wait(40); yield* c.go(24); yield* c.jump(24); yield* c.go(26.4);
  // visit his side, pull lever D for him, go back, then swap halves
  yield* c.until(() => c.x < 10, 300, RIGHT); yield* c.go(1.2); yield* c.until(() => c.x > 25, 300, RIGHT);
  yield* c.until(() => c.x < 10, 300, RIGHT);
  // floor 3, now on the left half: over the lava, through gate E, hold F
  yield* c.go(3); yield* c.run(3.6); yield* c.jump(7.4); yield* c.go(8);
  yield* c.until(() => c.on('E')); yield* c.go(12); yield* c.jump(12); yield* c.go(13); yield* c.until(() => c.ox() < 24.2);
  yield* c.go(15.1); yield* c.jump(16); yield* c.jump(14.2);
  // floor 4: lever X pushes out his step; gate J; portal to the right half; lever K starts his fan
  yield* c.go(12.2); yield* c.until(() => c.on('J')); yield* c.go(10); yield* c.jump(10); yield* c.until(() => c.x > 18, 300, LEFT);
  yield* c.go(30.4);
  yield* c.until(() => c.on('U')); yield* c.go(29.5); yield* c.until(() => c.row < 3.6);
  // top floor
  yield* c.go(34); yield* c.go(31.6); yield* c.go(23); yield* c.jump(23); yield* c.go(19);
  yield* c.until(() => c.on('U') && !c.on('V')); yield* c.wait(150); yield* c.go(18.4); yield* c.until(() => got(c));
  yield* c.exit();
}
