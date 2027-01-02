// Proof run for level 29. What the bots press is what the partner would read out to them:
//  Ishir hears  a) sun star moon   b) star moon star sun moon   c) sun star moon star (the stars lie in Lia's tunnel: she presses them)
//  Lia hears    a) wave heart leaf   b) heart leaf wave heart wave   c) wave heart leaf heart (the hearts lie in Ishir's tunnel)
// They only wait for things that both can see: the lights on the locks, gates, the wind, each other.
const find = (c, type, x, y) => c.ent(c.L.ents.findIndex((d) => d.type === type && d.x === x && d.y === y));
const LOCK = { a: [[10, 18], [25, 18]], b: [[15, 11], [20, 11]], c: [[11, 2], [24, 2]] };
const lock = (c, room, who) => find(c, 'code', ...LOCK[room][who]);
const filled = (c, room, who, n) => () => lock(c, room, who).on || lock(c, room, who).i >= n;
const both = (c, room) => () => lock(c, room, 0).on && lock(c, room, 1).on;
const lit = (c, y) => () => find(c, 'lantern', 17, y).lit;
const open = (c, x, y, dy) => () => Math.abs(find(c, 'platform', x, y).y - (y + dy) * 32) < 1;
const M = (c, x) => (c.i ? 35 - x : x); // Lia's half is his in the mirror: all x below are for the left half
const go = (c, x) => c.go(M(c, x)), run = (c, x) => c.run(M(c, x));
function* hop(c, from, to) { yield* go(c, from); yield* c.jump(M(c, to)); }
// Onto a spring at sx, then to x as soon as the feet are above the ledge (row = feet row up there).
function* bounce(c, sx, x, row) {
  const s = M(c, sx), to = M(c, x); let n = 0;
  while (c.p.vy > -9) { if (++n > 400) throw new Error('missed the spring'); yield c.toward(s); }
  while (!c.p.ground) yield c.row > row - 0.1 && c.p.vy < 0 ? c.air(s) : c.air(to);
}
function* drop(c, x, row) { let n = 0; while (!(c.p.ground && c.row > row - 0.1)) { if (++n > 400) throw new Error('did not fall'); yield c.p.ground ? c.toward(M(c, x)) : c.air(M(c, x)); } }
function* ride(c, x, row, land) { yield* c.go(x); yield* c.until(() => c.row < row); while (!c.p.ground) yield c.air(land); }

// ---- room a
function* firstA(c) { yield* go(c, 5); yield* hop(c, 6.4, 9.7); yield* go(c, 11); yield* go(c, 8); yield* hop(c, 9.4, 12.2); }
function* secondA(c) { yield* hop(c, 3.6, 6.5); yield* go(c, 8); yield* go(c, 11); yield* hop(c, 9.6, 6.4); yield* go(c, 5); yield* hop(c, 6.4, 9.6); yield* hop(c, 9.6, 12.2); }
function* roomA(c) {
  yield* (c.i ? secondA : firstA)(c);
  yield* c.until(open(c, c.i ? 22 : 13, 18, 3));
  yield* ride(c, c.i ? 16 : 15, 15.9, c.i ? 18 : 17.2); yield* c.go(c.i ? 18 : 17); yield* c.until(lit(c, 15));
}
// ---- room b: pieces of the ring
function* toDeck(c) { yield* go(c, 14.2); yield* bounce(c, 13, 10.9, 12); }
function* hole(c) { yield* drop(c, 6.5, 15); }
function* fireB(c) {
  yield* toDeck(c); yield* go(c, 9); yield* hole(c);       // star, down the hole
  yield* run(c, 11.9); yield* bounce(c, 13, 10.9, 12);     // moon on the way out, up again
  yield* go(c, 9);                                         // star
  yield* hop(c, 7.5, 5); yield* go(c, 4); yield* drop(c, 2, 15); // over the hole, down at the far end
  yield* go(c, 4); yield* go(c, 6.5); yield* go(c, 9); yield* run(c, 11.9); yield* bounce(c, 13, 14.3, 15); // sun, moon
}
function* waterB(c) { // the belt on her deck runs towards the hole
  yield* toDeck(c); yield* run(c, 8.2); yield* hop(c, 7.5, 5); yield* go(c, 4); yield* drop(c, 2, 15); // heart, over the hole, down at the far end
  yield* go(c, 4); yield* go(c, 6.5); yield* go(c, 9); yield* run(c, 11.9); yield* bounce(c, 13, 10.9, 12); // leaf, wave, up again
  yield* run(c, 8.2); yield* hole(c);                      // heart, down the hole
  yield* run(c, 11.9); yield* bounce(c, 13, 14.3, 15);     // wave
}
function* roomB(c) {
  yield* (c.i ? waterB : fireB)(c);
  yield* c.until(both(c, 'b'));
  if (!c.i) { yield* c.go(17.5); yield* c.until(() => c.orow() < 9); }
  yield* ride(c, c.i ? 20 : 19, 8.9, c.i ? 18 : 17.5); yield* c.go(c.i ? 18 : 17); yield* c.until(lit(c, 8));
}
// ---- room c
function* up(c) { yield* run(c, 2.4); yield* bounce(c, 1, 3.3, 4); }
const down = (c) => drop(c, 9.6, 8);
function* fireC(c) {
  yield* go(c, 7); yield* c.until(filled(c, 'c', 1, 1));    // sun; her wave has to come before her heart
  yield* up(c); yield* c.until(filled(c, 'c', 0, 2)); yield* go(c, 5); yield* down(c); // heart, moon
  yield* c.until(filled(c, 'c', 1, 3)); yield* c.until(filled(c, 'c', 0, 4)); yield* up(c); // heart
}
function* waterC(c) {
  yield* go(c, 8.3); yield* c.until(filled(c, 'c', 0, 1)); yield* c.jump(M(c, 6)); // his sun before his star
  yield* up(c); yield* go(c, 5); yield* down(c);             // star, wave
  yield* c.until(filled(c, 'c', 1, 2)); yield* go(c, 7);     // leaf
  yield* c.until(filled(c, 'c', 0, 3)); yield* up(c);        // star
}
function* end(c) {
  yield* hop(c, 3.7, 6.8); yield* hop(c, 8.2, 11.6); yield* go(c, 12); yield* c.until(open(c, c.i ? 22 : 13, 3, -2));
  yield* c.go(c.i ? 18.4 : 16.4); yield* c.until(() => find(c, 'heart', 17, 3).got); yield* c.exit();
}
export function* fire(c) { yield* roomA(c); yield* roomB(c); yield* fireC(c); yield* end(c); }
export function* water(c) { yield* roomA(c); yield* roomB(c); yield* waterC(c); yield* end(c); }

const again = (c) => () => c.s.deaths === 1 && c.s.status === 'play';
const empty = (c, room, who) => () => !lock(c, room, who).on && lock(c, room, who).i <= 1;
export const mistakes = {
  // room a: both just walk along their row and press the plates as they come
  'plates in the order they lie': {
    *fire(c) { yield* go(c, 11); yield* go(c, 3); yield* fire(c); },
    *water(c) { yield* go(c, 11); yield* hop(c, 9.6, 6.4); yield* hop(c, 6.4, 3.3); yield* water(c); },
  },
  // room b: she takes the near tunnel to her leaf and loses her heart to the wave; he does the same with his sun
  'through the wrong tunnel': {
    *fire(c) { yield* roomA(c); yield* toDeck(c); yield* go(c, 9); yield* hole(c); yield* go(c, 4); yield* c.until(empty(c, 'b', 0)); yield* run(c, 11.9); yield* bounce(c, 13, 14.3, 15); yield* roomB(c); yield* fireC(c); yield* end(c); },
    *water(c) { yield* roomA(c); yield* toDeck(c); yield* run(c, 8.2); yield* hole(c); yield* go(c, 9); yield* c.until(empty(c, 'b', 1)); yield* run(c, 11.9); yield* bounce(c, 13, 14.3, 15); yield* roomB(c); yield* waterC(c); yield* end(c); },
  },
  // room c: he lands on his sun after the moon, so three right become one; they go round once more
  'up at the wrong moment': {
    *fire(c) {
      yield* roomA(c); yield* roomB(c); yield* go(c, 7); yield* c.until(filled(c, 'c', 1, 1)); yield* up(c); yield* c.until(filled(c, 'c', 0, 2)); yield* go(c, 5);
      yield* down(c); yield* go(c, 7); yield* c.until(filled(c, 'c', 1, 1)); // moon, then the sun by mistake: one right again
      yield* fireC(c); yield* end(c);
    },
    *water(c) {
      yield* roomA(c); yield* roomB(c); yield* go(c, 8.3); yield* c.until(filled(c, 'c', 0, 1)); yield* c.jump(M(c, 6));
      yield* up(c); yield* go(c, 5); yield* down(c); yield* go(c, 7); // star, wave, leaf
      yield* go(c, 8.8); yield* c.until(() => lock(c, 'c', 0).i === 1 && c.ox() > 6); yield* waterC(c); yield* end(c);
    },
  },
  // after the second lantern Lia walks into his lava; both start again under the lantern with rooms a and b done
  'death after the lantern': {
    *fire(c) { yield* roomA(c); yield* roomB(c); yield* go(c, 7); yield* c.until(again(c)); yield* fireC(c); yield* end(c); },
    *water(c) { yield* roomA(c); yield* roomB(c); while (!again(c)()) yield c.s.status === 'play' ? 1 : 0; yield* waterC(c); yield* end(c); },
  },
};
