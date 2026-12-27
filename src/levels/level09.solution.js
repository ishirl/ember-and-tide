// The map is mirrored: columns are written for the left half, and R(x) is the same place in the right half.
const L = (x) => x, R = (x) => 35 - x;
// Is some platform that belongs at x,y fully in its active place?
const open = (c, x, y) => () => c.L.ents.some((d, k) => d.type === 'platform' && d.x === x && d.y === y && Math.abs(c.ent(k).y - (d.y + d.dy) * 32) < 1);
const heart = (c) => c.L.ents.some((d, k) => d.type === 'heart' && c.ent(k).got);
const LIFT = [16, 12.9];

export function* water(c) {
  // 1: over the water to the blue plate; the red plate opens the stairs
  yield* c.go(12); yield* c.until(open(c, 10, 19)); yield* floor1(c, L);
  // 2: return the favour from upstairs, then meet in the gatehouse
  yield* c.go(13); yield* c.until(() => c.orow() < 16.1); yield* c.until(open(c, 15, 15)); yield* c.go(17);
  yield* c.until(() => heart(c) && open(c, 20, 15)()); yield* floor2(c, R);
  // 3: Ishir raises the bridge over the lava, Lia drops the crate in the pit
  yield* c.go(R(7)); yield* c.until(open(c, 25, 13.5)); yield* c.go(R(11)); yield* c.jump(R(13.2), 6);
  yield* c.go(17); yield* c.jump(17); yield* c.go(15.5); yield* c.run(13.5); yield* c.until(() => c.on('x'), 200, 1);
  yield* c.go(17); yield* c.until(open(c, ...LIFT));
  // 4: fetch the gem on the watery side, come back, then cross the lava on the bridge Ishir holds
  yield* c.go(R(7.5)); yield* c.go(20); yield* c.until(open(c, ...LIFT)); yield* c.go(14.2);
  yield* c.until(open(c, 11, 9.5)); yield* c.go(9); yield* c.until(() => c.ox() > 25);
  yield* c.go(6); yield* floor4(c, L, 5);
  yield* c.exit();
}
export function* fire(c) {
  yield* c.go(23); yield* c.until(() => c.orow() < 16.1 && open(c, 25, 19)()); yield* floor1(c, R);
  yield* c.go(22); yield* c.until(open(c, 20, 15)); yield* c.go(18);
  yield* c.until(() => heart(c) && open(c, 15, 15)()); yield* floor2(c, L);
  yield* c.go(5); yield* c.until(() => c.on('x')); yield* c.until(open(c, 8, 13.5)); yield* c.go(18); yield* c.until(open(c, ...LIFT));
  // 4: the gem on the lava side first, then hold the bridge for Lia, then cross on hers
  yield* c.go(7.5); yield* c.go(15); yield* c.until(open(c, ...LIFT)); yield* c.go(21);
  yield* c.until(() => c.ox() < 10); yield* c.until(open(c, 22, 9.5)); yield* c.go(29); yield* floor4(c, R, 30);
  yield* c.go(18); yield* c.jump(17.4);
  yield* c.exit();
}
// Hop over the step to the gem in the corner, then up the stairs.
function* floor1(c, m) {
  yield* c.go(m(9.1)); yield* c.jump(m(8), 8); yield* c.go(m(6.5)); yield* c.land(); yield* c.go(m(2));
  yield* c.go(m(6.9)); yield* c.jump(m(8), 8); yield* c.jump(m(10.2), 8);
}
// Down through the stairwell, over the own pool, up to floor 3.
function* floor2(c, m) {
  yield* c.go(m(10.3)); yield* c.run(m(9.2)); yield* c.land(m(8.6)); yield* c.go(m(9.1)); yield* c.jump(m(8), 8); yield* c.jump(m(5.8), 8);
  yield* c.go(m(2)); yield* c.jump(m(1), 8); yield* c.jump(m(3.2), 8);
}
// Through the last gates, up, and over the wrong pool.
function* floor4(c, m, gate) {
  yield* c.until(open(c, gate, 7)); yield* c.go(m(3)); yield* c.jump(m(1.8), 8); yield* c.jump(m(4.2), 8);
  yield* c.go(m(6.9)); yield* c.jump(m(10.4));
}
