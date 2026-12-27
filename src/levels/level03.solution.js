import { LEFT, RIGHT } from '../const.js';

const STONE = 0, STEP = 2, DROP = 3, RAFT1 = 4, RAFT2 = 5, STAIR = 7, GATE = 8; // entity indices
const bx = (c, k) => (c.ent(k).x + 15) / 32 - 0.5; // crate centre in columns
const dropped = (c) => c.ent(DROP).ground && c.ent(DROP).y > 450;
const aboard = (c, k) => c.o.ground && Math.abs(c.o.y + 44 - c.ent(k).y) < 2 && Math.abs(c.ox() - bx(c, k)) < 0.6;
// Push crate k until its centre passes column x.
function* push(c, k, x) {
  const right = x > bx(c, k);
  yield* c.until(() => (right ? bx(c, k) >= x : bx(c, k) <= x), 900, right ? RIGHT : LEFT);
  yield 0;
}
// Over the goo by way of the crate, then up to the second floor.
function* stoneAndUp(c) {
  yield* c.go(17.6); yield* c.jump(bx(c, STONE)); yield* c.jump(23.6);
  yield* c.go(26); yield* c.jump(27.6); yield* c.jump(29.6);
}
// From the second floor onto the third by the sliding step.
function* stepUp(c) {
  yield* c.go(5.4); yield* c.jump(3.8); yield* c.go(4); yield* c.jump(7.6);
  yield* c.go(9.6); yield* c.jump(12.2);
}

export function* fire(c) {
  yield* push(c, STONE, 11.6);                       // crate across the lava, then it is her turn
  yield* c.until(() => bx(c, STONE) > 18.6);
  yield* c.go(13); yield* c.jump(16.4);
  yield* c.until(() => c.ox() > 23);
  yield* stoneAndUp(c);
  yield* c.go(29.2); yield* c.jump(25.8);
  yield* c.go(10.6);
  yield* c.until(() => c.on('step') && c.ent(STEP).x >= 96);
  yield* stepUp(c);
  yield* c.jump(bx(c, DROP)); yield* c.go(14.4); yield* push(c, DROP, 11.1); yield* c.until(() => dropped(c)); // a crate for the button
  yield* c.go(17.6);
  yield* c.until(() => aboard(c, RAFT1));
  yield* push(c, RAFT1, 28.6);                       // she rides
  yield* c.until(() => c.ox() > 30.5);
  yield* c.go(27.2); yield* c.jump(30); yield* c.go(33); yield* c.jump(30.8);
  yield* c.go(29.6); yield* c.jump(bx(c, RAFT2));    // now he rides
  yield* c.until(() => bx(c, RAFT2) < 17.6);
  yield* c.go(9); yield* push(c, STAIR, 4.1);      // the step to the top floor
  yield* c.jump(4); yield* c.jump(2.6); yield* c.go(3); yield* c.jump(6.8);
  yield* c.go(21.5); yield* c.until(() => c.on('gate') && c.ent(GATE).y < -60);
  yield* c.exit();
}

export function* water(c) {
  yield* c.until(() => bx(c, STONE) > 11.5);
  yield* c.go(6); yield* c.jump(9.6);
  yield* push(c, STONE, 18.7);
  yield* stoneAndUp(c);
  yield* c.go(32.6); yield* c.go(29.2); yield* c.jump(25.8);
  yield* c.go(9);                                    // hold the step out for him
  yield* c.until(() => dropped(c));
  yield* c.jump(bx(c, DROP)); yield* c.go(12.4); yield* push(c, DROP, 9.05);
  yield* c.go(10.4); yield* c.jump(9); yield* c.run(7);
  yield* c.until(() => c.on('step') && c.ent(STEP).x >= 96);
  yield* stepUp(c);
  yield* c.go(17.6); yield* c.jump(bx(c, RAFT1));
  yield* c.until(() => bx(c, RAFT1) > 28.4);
  yield* c.go(33); yield* c.jump(30.8);
  yield* c.until(() => aboard(c, RAFT2));
  yield* push(c, RAFT2, 14.1);                       // he rides, then the crate goes on the gate button
  yield* c.go(15.4); yield* c.jump(12.6);
  yield* c.go(6); yield* c.until(() => bx(c, STAIR) < 4.3 && c.orow() < 4);
  yield* c.go(5.2); yield* c.jump(4); yield* c.jump(2.6); yield* c.go(3); yield* c.jump(6.8);
  yield* c.go(18); yield* c.jump(18);
  yield* c.exit();
}
