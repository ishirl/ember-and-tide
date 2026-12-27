// Proof run for level 10. Entities are looked up by type and cell so that edits to the level don't shift indices.
const find = (c, type, x, y) => c.ent(c.L.ents.findIndex((d) => d.type === type && d.x === x && d.y === y));
const isOpen = (c, x, y) => { const k = c.L.ents.findIndex((d) => d.type === 'platform' && d.x === x && d.y === y), d = c.L.ents[k]; return () => Math.abs(c.ent(k).y - (d.py + d.dy * 32)) < 2; };
const boxX = (b) => (b.x + 15) / 32 - 0.5;
// Float up a fan until above the ledge, then steer onto it.
function* ride(c, x, row, land) { yield* c.go(x); yield* c.until(() => c.row < row); while (!c.p.ground) yield c.toward(land); }

export function* fire(c) {
  const crate = find(c, 'box', 6, 20), gift = find(c, 'box', 10, 4);
  // floor 1: push the crate into the goo, cross on it, hold the plate for water
  yield* c.until(isOpen(c, 3, 18));
  while (c.x < 7.25) yield 2;
  yield* c.go(7.3);
  yield* c.jump(boxX(crate));
  yield* c.go(boxX(crate) + 0.35);
  yield* c.jump(13.4);
  yield* c.go(14);
  yield* c.until(() => c.on('wind'));
  yield* ride(c, 15.5, 13.5, 14);
  // floor 2: hold her gate, then follow the light
  yield* c.go(13);
  yield* c.until(() => c.ox() > 27);
  yield* c.go(12.2);
  yield* c.jump(8.95);
  yield* c.until(isOpen(c, 8, 13));
  yield* c.go(3);
  yield* ride(c, 1.5, 7.9, 3.2);
  // floor 3: spring up, push the crate down the shaft and through the wall
  yield* c.go(3.7);
  yield* c.jump(7);
  yield* c.go(7);
  yield* c.until(() => !c.on('hatch'));
  yield* spring(c, 7);
  yield* c.go(7);
  yield* c.jump(8.6);
  while (gift.y < 200) yield 2;
  while (!c.p.ground) yield c.air(11);
  yield* c.wait(20);
  if (c.x > boxX(gift) - 0.8) { yield* c.go(boxX(gift) - 1.4); }
  yield* c.until(isOpen(c, 15, 8));
  while (boxX(gift) < 16.6) yield c.x < 15.4 ? 2 : 0;
  yield* c.go(13);
  yield* c.jump(12.4);
  yield* c.until(() => c.on('gift'));
  // floor 4: back up, through the door she opened, and call the wind for her
  yield* c.run(9.4);
  yield* c.jump(7.4);
  yield* spring(c, 3);
  while (c.x < 30) yield 1;
  while (c.x > 30) yield 1;
  yield* c.land(29);
  yield* c.go(26);
  yield* c.until(isOpen(c, 23, 2));
  yield* c.go(20.6);
  yield* c.until(() => c.ent(c.L.ents.length - 1).got);
  yield* c.exit();
}
// Step onto the spring, then steer to x while high enough to clear the ledges.
function* spring(c, x) {
  yield* c.go(c.x < 5 ? 3.8 : 6.2);
  let n = 0; while (c.p.vy > -10) { if (++n > 200) throw new Error('missed the spring'); yield c.toward(5); }
  do yield c.row > 3.4 && c.p.vy < 0 ? c.air(5) : c.air(x); while (!c.p.ground);
}
export function* water(c) {
  const gift = find(c, 'box', 10, 4);
  yield* c.go(28.3);
  yield* c.jump(24.9);
  yield* c.go(24.3);
  yield* c.jump(20.9);
  yield* c.go(20.5);
  yield* c.until(() => c.on('gust'));
  yield* ride(c, 20, 13.5, 21);
  yield* c.go(22.4);
  yield* c.jump(25.3);
  yield* c.until(isOpen(c, 26, 13));
  yield* c.go(28);
  yield* c.until(() => !c.on('rise'));
  yield* c.go(29.2);
  yield* c.jump(32.1);
  yield* ride(c, 33.5, 7.9, 32.2);
  yield* c.go(31);
  yield* c.jump(29.6);
  yield* c.until(isOpen(c, 28, 7));
  yield* c.go(25.4);
  yield* c.jump(24.2);
  yield* c.run(23.2); yield* c.land(22.6);
  yield* c.go(22.3); yield* c.jump(22);
  // she waits on the right of the belt, hops over the crate and posts it into the slot
  yield* c.go(22.6);
  yield* c.until(() => boxX(gift) > 21.45 && Math.abs(gift.vx) < 0.01 && gift.y > 280);
  yield* c.go(boxX(gift) + 1.3);
  yield* c.jump(boxX(gift));
  while (c.x > boxX(gift) - 1.1 || !c.p.ground) yield 1;
  while (!c.on('gift')) yield 2;
  yield* c.go(22.4);
  yield* c.jump(24.4);
  yield* c.go(27);
  yield* c.until(isOpen(c, 28, 7));
  yield* c.go(30);
  yield* c.until(() => !c.on('home'));
  yield* c.go(31.5);
  yield* c.until(() => c.row < 3.6);
  while (!c.p.ground) yield c.toward(29.6);
  yield* c.go(28);
  yield* c.until(isOpen(c, 23, 2));
  yield* c.go(21.8);
  yield* c.until(() => c.ent(c.L.ents.length - 1).got);
  yield* c.exit();
}
