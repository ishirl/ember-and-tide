// Shared moves. `lead` goes through the first gate first, the other one holds it open.
function* bottom(c, i) {
  // the other element's pool and the goo are jumped; the own pool is walked through
  if (i) { yield* c.go(9); yield* c.jump(12.6); } else yield* c.go(12.6);
  if (i) yield* c.go(18.6); else { yield* c.go(15); yield* c.jump(18.6); }
  yield* c.go(21); yield* c.jump(24.6);
  yield* c.go(33); yield* c.jump(29.8); // up the slope, then left onto the second floor
}
function* toHill(c) {
  yield* c.go(12); yield* c.run(10.4); yield* c.jump(6.8); // over the goo, taking the white gem if it's still there
  yield* c.go(2); yield* c.jump(5.3); // up the steps
  yield* c.go(8.3);
}
function* finish(c, i) {
  yield* c.go(26.9); yield* c.jump(24.5); // top floor
  const g = i ? 17 : 20;
  yield* c.go(g); yield* c.jump(g); // gem overhead
  yield* c.go(13);
  yield* c.until(() => c.L.ents.every((d, k) => d.type !== 'heart' || c.ent(k).got)); // the heart needs both
  yield* c.exit();
}

export function* fire(c) {
  yield* bottom(c, 0);
  yield* c.go(27); // hold the gate for water
  yield* c.until(() => c.ox() < 22 && c.on('A') && Math.abs(c.ox() - 19) < 0.4);
  yield* c.go(17);
  yield* toHill(c);
  yield* c.go(11.2); yield* c.jump(13.2); // onto the lava lane
  yield* c.go(21); // opens the gate below
  yield* c.until(() => c.on('C'));
  yield* finish(c, 0);
}

export function* water(c) {
  yield* bottom(c, 1);
  yield* c.go(28.5);
  yield* c.until(() => c.on('A'));
  yield* c.go(19); // through, now hold it for fire
  yield* c.until(() => c.ox() < 22);
  yield* toHill(c);
  yield* c.go(10.5); yield* c.run(8.2); yield* c.jump(4); yield* c.go(2); // white gem on the ledge
  yield* c.go(5.2); yield* c.go(6.5); yield* c.land();
  yield* c.go(12.4); yield* c.land(); // down into the water lane
  yield* c.go(20);
  yield* c.until(() => c.on('B'));
  yield* c.go(26); // opens the gate above
  yield* c.until(() => c.ox() > 24.5 || c.orow() < 4);
  yield* c.go(33); yield* c.jump(29.9);
  yield* c.jump(28);
  yield* finish(c, 1);
}
