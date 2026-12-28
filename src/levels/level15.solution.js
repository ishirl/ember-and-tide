// Proof run for level 15. Entities are looked up by type and cell.
//
// The bot cannot see, so this is the check by hand. A light is full to about 4 tiles and gone at 6.4 (centre to centre).
// Everybody always sees floors, plates, bells and stones of their own colour next to them; listed are the jumps at things
// that only the PARTNER lights, with the places where the partner can stand and the distance in tiles.
//  start  Ishir -> ledge (3.5,19), Lia's light:    she stands on the floor under it or at her spawn: 1.5-2
//         Lia -> step (7.7,20), Ishir's light:     he stands beside it or on the wall at x 9-10: 1-3
//  pit 1  Lia -> stones (15.2 / 18,17.8), Ishir's: he wades in the lava right below: 1.6; or stands on the island x 21: 3.6 to the 2nd
//  pit 2  Ishir -> stones (25.2 / 28,17.8), Lia's: she wades in the water right below: 1.6; or on the right bank x 31: 3.6 to the 2nd
//  crate  (17.5,9.5), Lia's light: she stands in the lane below: 2.8 (and may follow it all along), or in the gallery itself.
//         No jump, no danger: unseen it is only something that can be bumped into.
//  goo    Lia -> stone (11,12.5), Ishir's: he stands on the block x 13: 2.8, or on the 2nd stone: 2.8
//         Lia -> stone (8.6,12), Ishir's: he stands on the far bank x 5: 3.4, or on the first stone: 2.6. From the block it is 5 (faint): one of them moves up first.
//  lake   Ishir -> 1st stone (10.9,5.6), Lia's: from the bank x 8: 2.5, or from the 2nd stone: 2.8
//         Lia -> 2nd stone (13.5,5.6), Ishir's: from the 1st or the 3rd stone: 2.7
//         Ishir -> 3rd stone (16.1,5.6), Lia's: from the 2nd stone: 2.7, or the far bank x 18.5: 2.6
//  home   Lia -> stones (26 / 28.4,5.5), Ishir's: he stands at the edge of the far bank x 30: 4.4 and 2.2. On the far plate: 6.3 and more, dark.
//         Ishir sees these two himself, so he goes first while Lia holds the near plate.
// Jumps between floors, blocks and banks (dark but unmarked) are at most 3.5 tiles, inside the jumper's own light. Pools always glow.
const T = 32;
const idx = (c, type, x, y) => c.L.ents.findIndex((d) => d.type === type && d.x === x && d.y === y);
const find = (c, type, x, y) => c.ent(idx(c, type, x, y));
const up = (c, x, y) => { const k = idx(c, 'platform', x, y), d = c.L.ents[k]; return () => Math.abs(c.ent(k).y - (d.py + d.dy * T)) < 2; };
const crateX = (c) => (find(c, 'box', 17, 9).x + 15) / T - 0.5;
const near = (c, x, row, d = 1.2) => () => Math.abs(c.ox() - x) < d && Math.abs(c.orow() - row) < 0.4 && c.o.ground;

// --- start and pits
function* fireStart(c) {
  yield* c.until(near(c, 2, 20, 2));
  yield* c.go(5);
  yield* c.jump(3.4);
  yield* c.go(5.4);
  yield* c.jump(7.2);
  yield* c.until(near(c, 5.6, 20, 3));
  yield* c.jump(9.6);
}
function* waterStart(c) {
  yield* c.until(near(c, 7.2, 19));
  yield* c.go(5.4);
  yield* c.until(() => c.orow() < 17.3);
  yield* c.jump(7.2);
  yield* c.jump(9.6);
}
function* firePits(c) {
  yield* c.go(12);
  yield* c.run(13.2); yield* c.land(14.2);
  yield* c.go(14.7);
  yield* c.until(near(c, 14.7, 16.8));
  yield* c.go(17);
  yield* c.until(() => find(c, 'heart', 17, 18).got);
  yield* c.go(19.6);
  yield* c.until(() => c.ox() > 20.5);
  yield* c.jump(21.3);
  yield* c.go(22);
  yield* c.until(near(c, 24.7, 19));
  yield* c.jump(24.7);
  yield* c.until(near(c, 27.5, 19));
  yield* c.jump(27.5);
  yield* c.jump(31.2);
}
function* waterPits(c) {
  yield* c.until(near(c, 14.7, 19));
  yield* c.go(12);
  yield* c.jump(14.7);
  yield* c.until(near(c, 17, 19));
  yield* c.jump(17.5);
  yield* c.go(17.2);
  yield* c.until(() => find(c, 'heart', 17, 18).got);
  yield* c.go(17.9);
  yield* c.jump(21.3);
  yield* c.go(22);
  yield* c.run(23.2); yield* c.land(24.2);
  yield* c.go(24.7);
  yield* c.until(near(c, 24.7, 16.8));
  yield* c.go(27.5);
  yield* c.until(() => c.ox() > 30.5);
  yield* c.go(29.6);
  yield* c.jump(31.3);
}
const lit = (c, x, y) => () => find(c, 'lantern', x, y).lit;
function* climb(c) { // from the lantern up to the middle floor
  yield* c.until(lit(c, 32, 17));
  yield* c.go(32.8);
  yield* c.jump(34);
  yield* c.jump(32);
  yield* c.jump(30.9);
}
// --- gallery
function* fireUp(c) { // over the lava into the gallery
  yield* c.go(31);
  yield* c.jump(33.2);
  yield* c.go(34); yield* c.go(33);
  yield* c.jump(30);
  yield* c.go(22.6);
}
function* pushCrate(c) {
  yield* c.go(crateX(c) + 1.4);
  yield* c.jump(crateX(c)); // the ceiling is low: onto the crate, then down behind it
  yield* c.run(crateX(c) - 1.05); yield* c.land(crateX(c) - 1.3);
  while (crateX(c) < 23.9) yield 2;
  yield* c.wait(5);
}
function* toBlock(c) { yield* c.go(15.2); yield* c.run(14.6); yield* c.land(13); yield* c.go(13); }
function* fireOver(c) { // leads over the goo and lights the way back
  yield* c.until(up(c, 10.4, 13.1));
  yield* c.until(near(c, 13.2, 11, 2));
  yield* c.go(12.8);
  yield* c.jump(10.5);
  yield* c.jump(8.1);
  yield* c.until(near(c, 10.5, 11.5));
  yield* c.jump(5);
  yield* c.go(4.6);
}
function* waterLane(c) {
  yield* c.go(17.4);
  yield* c.until(() => crateX(c) > 23.5);
  yield* c.go(14.3);
  yield* c.jump(13);
}
function* waterOver(c) {
  yield* c.until(up(c, 10.4, 13.1));
  yield* c.until(near(c, 8.1, 11));
  yield* c.go(12.8);
  yield* c.jump(10.5);
  yield* c.until(near(c, 4.8, 10));
  yield* c.jump(8.1);
  yield* c.jump(5);
  yield* c.go(4);
}
// --- top
function* rise(c) {
  yield* c.until(lit(c, 4, 10));
  yield* c.go(3.6);
  yield* c.jump(2);
  if (!c.i) { yield* c.go(1); }
  yield* c.go(2.1);
  yield* c.jump(4);
  yield* c.jump(5.4);
}
function* fireLake(c) {
  yield* c.go(7);
  yield* c.until(near(c, 10.4, 4.6));
  yield* c.go(8.3);
  yield* c.jump(10.4);
  yield* c.until(near(c, 13, 4.6));
  yield* c.jump(13);
  yield* c.until(near(c, 15.6, 4.6));
  yield* c.jump(15.6);
  yield* c.jump(18.4);
}
function* waterLake(c) {
  yield* c.go(8.3);
  yield* c.jump(10.4);
  yield* c.until(near(c, 10.4, 4.6));
  yield* c.jump(13);
  yield* c.until(near(c, 13, 4.6));
  yield* c.jump(15.6);
  yield* c.until(() => c.ox() > 14.9); // he is here, or already across
  yield* c.jump(18.4);
}
function* fireHome(c) {
  yield* c.go(22);
  yield* c.until(up(c, 25.4, 6.1));
  yield* c.go(23.2);
  yield* c.jump(25.5);
  yield* c.jump(27.9);
  yield* c.jump(30.4);
  const far = find(c, 'button', 34, 5);
  while (c.ox() < 29.5) { // press, walk back, give light; once more if the plate has run out before she could cross
    yield* c.go(34);
    yield* c.go(30.1);
    yield* c.until(() => c.ox() > 29.5 || (!far.on && c.ox() < 24));
  }
  yield* c.exit();
}
function* waterHome(c) {
  yield* c.go(19);
  const far = find(c, 'button', 34, 5);
  yield* c.until(() => near(c, 30.1, 5)() && far.on && far.t > 330); // lit, and plenty of time left
  yield* c.go(23.2);
  yield* c.jump(25.5);
  yield* c.jump(27.9);
  yield* c.jump(30.6);
  yield* c.exit();
}

export function* fire(c) {
  yield* fireStart(c); yield* firePits(c); yield* climb(c);
  yield* fireUp(c); yield* c.until(near(c, 17.4, 12)); yield* pushCrate(c); yield* toBlock(c); yield* fireOver(c);
  yield* rise(c); yield* fireLake(c); yield* fireHome(c);
}
export function* water(c) {
  yield* waterStart(c); yield* waterPits(c); yield* climb(c);
  yield* waterLane(c); yield* waterOver(c);
  yield* rise(c); yield* waterLake(c); yield* waterHome(c);
}

// --- plausible mistakes; every run must still be won
const both = (f, w) => ({ fire: f, water: w });
const deaths = (c, n) => () => c.s.deaths >= n && c.s.status === 'play';
function* top(c) { yield* rise(c); yield* (c.i ? waterLake(c) : fireLake(c)); yield* (c.i ? waterHome(c) : fireHome(c)); }
function* fireMid(c) { yield* fireUp(c); yield* c.until(near(c, 17.4, 12)); yield* pushCrate(c); yield* toBlock(c); yield* fireOver(c); }
function* waterMid(c) { yield* waterLane(c); yield* waterOver(c); }
export const mistakes = {
  // Ishir pushes the crate the wrong way, off the gallery. It drops into the slot and shuts Lia's lane; the bell brings it back.
  crateOffTheGallery: both(function* (c) {
    yield* fireStart(c); yield* firePits(c); yield* climb(c); yield* fireUp(c);
    yield* c.until(near(c, 17.4, 12));
    while (find(c, 'box', 17, 9).y < 11 * T) yield 1;
    yield* c.land(); yield* c.wait(30);
    if (c.row > 9.5) yield* c.jump(15.3);
    yield* c.go(21); yield* c.jump(21);
    yield* c.until(() => Math.abs(crateX(c) - 17) < 0.1);
    yield* pushCrate(c); yield* toBlock(c); yield* fireOver(c); yield* top(c);
  }, function* (c) { yield* waterStart(c); yield* waterPits(c); yield* climb(c); yield* waterMid(c); yield* top(c); }),
  // Ishir drops to the lane before the crate is on the plate. The block beside the gallery lets him climb back.
  leftTheGalleryEarly: both(function* (c) {
    yield* fireStart(c); yield* firePits(c); yield* climb(c); yield* fireUp(c);
    yield* c.go(crateX(c) + 1.4); yield* c.jump(crateX(c)); yield* c.run(crateX(c) - 1.05); yield* c.land();
    yield* toBlock(c); yield* c.wait(60);
    yield* c.jump(15.4);
    while (crateX(c) < 23.9) yield 2;
    yield* c.wait(5); yield* toBlock(c); yield* fireOver(c); yield* top(c);
  }, function* (c) { yield* waterStart(c); yield* waterPits(c); yield* climb(c); yield* waterMid(c); yield* top(c); }),
  // Lia leaves the near plate before Ishir has pressed the far one: the stones sink, she falls into the goo and both restart at the second lantern.
  deathAfterTheLantern: both(function* (c) {
    yield* fireStart(c); yield* firePits(c); yield* climb(c); yield* fireMid(c); yield* rise(c); yield* fireLake(c);
    yield* c.go(22); yield* c.until(up(c, 25.4, 6.1)); yield* c.go(23.2); yield* c.jump(25.5); yield* c.jump(27.9); yield* c.jump(30.1); yield* c.go(30.1);
    yield* c.until(deaths(c, 1)); yield* c.land(); yield* top(c);
  }, function* (c) {
    yield* waterStart(c); yield* waterPits(c); yield* climb(c); yield* waterMid(c); yield* rise(c); yield* waterLake(c);
    yield* c.go(19); yield* c.until(near(c, 30.1, 5)); while (c.s.status === 'play') yield 2;
    yield* c.until(deaths(c, 1)); yield* c.land(); yield* top(c);
  }),
  // Ishir runs ahead over the first island and falls into the water that nobody lit for him: restart from the beginning.
  aheadIntoTheWater: both(function* (c) {
    yield* fireStart(c); yield* c.go(12); yield* c.run(13.2); yield* c.land(14.2); yield* c.go(19.6); yield* c.jump(21.3); while (c.s.status === 'play') yield 2;
    yield* c.until(deaths(c, 1)); yield* c.land(); yield* fire(c);
  }, function* (c) { yield* waterStart(c); yield* c.until(deaths(c, 1)); yield* c.land(); yield* water(c); }),
};
