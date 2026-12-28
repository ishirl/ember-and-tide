import { UP } from '../const.js';
// Proof run for level 19.
//
// Who sees what, and how each step can be known without guessing (x = tile column; the bot can't prove this part).
// Always on both screens: walls, pools, gems, springs, buttons with their symbols, plates, doors, the code lock, both eyes, both characters.
// Room a
//  1. Ishir's gap (left): stones at 6.5, 10, 12.5 are on Lia's screen only. She tells him: short hop, long one, short one a bit higher.
//  2. Lia's gap (right): stones at 29, 26.5, 23 are on Ishir's screen only. He tells her: short, medium, long and a bit higher.
//     Each sees stones across the partner's gap and none in their own, so the first question is "how do you get over?".
//     While somebody stands on a stone it shimmers for them, so they know that they are on it. The gem below shows that the floor is safe.
// Room b (six places on the wall, left to right)
//  3. sun ? star ? eye ?   on Ishir's screen     ? leaf ? key eye moon   on Lia's screen
//     Sun and star are at Lia's end, so he tells her; leaf, key and moon are at Ishir's end, so she tells him.
//  4. The eye in place five is on both screens but on no button. The same eye is painted again above Lia's end; Ishir sees a sun beside it,
//     Lia sees nothing there. So he can tell her: eye = sun. Sun is used twice and every button is used, so leaving out can't give it away.
//  5. The lock shows on both screens how many are right. Buttons are passed by hopping over them.
// Room c
//  6. First walkway: stones 7.5 and 13.5 on Ishir's screen, 11 (a bit higher) on Lia's. Whoever walks sees their own and is told the rest.
//  7. Ishir's plate (flame) raises stones at 22 and 25.5, on his screen only: he has to stay, she walks, he tells her: medium, then long.
//  8. Her plate on the far side (drop) raises other stones, at 21.5, 24 and 26, on her screen only: she tells him: short, short, short.
//     He remembers 22 and 25.5, which are gone; she can see that hers stand elsewhere and says so.
// Cost of a wrong guess: rooms a and c a fall to a safe floor and a spring back to the start of the gap; only under the very last hop are pools
// (visible to both), right behind the lantern. Room b: the code starts over.
// Guessing the code: 4 buttons to choose from each time, 1.5 wrong on average, each followed by all the earlier ones again: about 38 presses
// spread over both ends of the room, against 6 when they talk.
const idx = (c, type, x, y) => c.L.ents.findIndex((d) => d.type === type && d.x === x && d.y === y);
const get = (c, type, x, y) => c.ent(idx(c, type, x, y));
const upBy = (c, x, ch) => { const k = c.L.ents.findIndex((d) => d.type === 'platform' && d.x === x && d.chs?.includes(ch)); return () => Math.abs(c.ent(k).y - 5 * 32) < 1; };
const code = (c) => get(c, 'code', 18, 9);
const seq = (c, n) => () => code(c).i >= n;
const solved = (c) => () => code(c).on;
// Hop from `from` to `to`, from a standstill.
function* hop(c, from, to) { yield* c.go(from); yield* c.jump(to); }
// Bounce on a spring and steer to x once above the ledge (row = the feet row of the ledge).
function* bounce(c, sx, x, row) {
  const s = get(c, 'spring', sx, row + 3); yield* c.run(sx + (c.x > sx ? 0.35 : -0.35));
  let n = 0; while (c.p.vy > -9) { if (++n > 200) throw new Error('missed the spring'); yield c.toward(sx); }
  while (!c.p.ground) yield c.row > row - 0.1 && c.p.vy < 0 ? c.air(sx) : c.air(x);
}
function* ride(c, x, row, land) { yield* c.go(x); yield* c.until(() => c.row < row); while (!c.p.ground) yield c.air(land); }

function* fireA(c) {
  // the gem on the safe floor first, back up with the spring
  yield* c.run(6.6); yield* c.land(7.5); yield* c.go(9); yield* bounce(c, 5, 3.8, 17);
  yield* hop(c, 4.7, 6.5); yield* hop(c, 6.75, 10); yield* hop(c, 10.2, 12.5); yield* hop(c, 12.7, 15.3);
  yield* ride(c, 17.5, 12, 15.4);
}
function* waterA(c) {
  yield* c.run(28.4); yield* c.land(27.5); yield* c.go(26); yield* bounce(c, 30, 31.2, 17);
  yield* hop(c, 30.3, 29); yield* hop(c, 28.8, 26.5); yield* hop(c, 26.25, 23); yield* hop(c, 22.8, 20.2);
  yield* ride(c, 17.5, 12, 19.6);
}
function* fireB(c) {
  yield* hop(c, 14.6, 11.4); yield* hop(c, 10.6, 7.2);
  yield* c.until(seq(c, 1)); yield* c.go(5);
  yield* c.go(3); yield* hop(c, 3.4, 6.9);
  yield* hop(c, 7.4, 10.8); yield* c.until(seq(c, 3)); yield* c.go(13);
  yield* c.go(11.2); yield* c.until(seq(c, 5)); yield* c.go(9);
  yield* c.until(solved(c));
  yield* hop(c, 7.4, 7); // gem above
}
function* waterB(c) {
  yield* hop(c, 21.4, 24.9); yield* c.go(28);
  yield* c.go(27); yield* c.jump(27);
  yield* c.until(seq(c, 2)); yield* c.go(23);
  yield* c.go(26); yield* c.until(seq(c, 4)); yield* c.go(28);
  yield* c.until(solved(c)); yield* c.go(31.8);
}
function* fireC(c) {
  yield* hop(c, 5.2, 7.5); yield* hop(c, 7.75, 11); yield* hop(c, 11.2, 13.5); yield* hop(c, 13.7, 16.3);
}
export function* fire(c) {
  yield* fireA(c); yield* fireB(c);
  yield* fireToIsland(c);
  yield* fireEnd(c);
}
function* fireEnd(c) {
  yield* c.go(17); yield* c.until(() => get(c, 'lantern', 17, 4).lit);
  yield* c.go(19); yield* c.until(() => c.on('hers')); yield* c.until(upBy(c, 21.5, 'hers'));
  yield* hop(c, 19.7, 21.5); yield* hop(c, 21.7, 24); yield* hop(c, 24.2, 26); yield* hop(c, 26.2, 29.2);
  yield* c.exit();
}
export function* water(c) {
  yield* waterA(c); yield* waterB(c);
  yield* c.until(() => get(c, 'heart', 33, 11).got);
  yield* waterToIsland(c); yield* waterEnd(c);
}
function* waterToIsland(c) {
  yield* c.go(19.6); yield* c.jump(15.6); yield* ride(c, 1.5, 3.8, 4);
  yield* hop(c, 4, 4); // white gem
  yield* c.run(6.8); yield* c.land(8); yield* c.go(14.5); yield* bounce(c, 6, 4.4, 4);
  yield* fireC(c);
}
function* waterEnd(c) {
  yield* c.go(17.6); yield* c.until(() => get(c, 'lantern', 17, 4).lit);
  yield* c.until(() => c.on('his')); yield* c.until(upBy(c, 22, 'his'));
  yield* hop(c, 19.7, 22); yield* hop(c, 22.25, 25.5); yield* hop(c, 25.75, 29.2);
  yield* c.go(29); yield* c.until(() => c.ox() > 28.5);
  yield* c.exit();
}

const again = (c) => () => c.s.deaths === 1 && c.s.status === 'play';
const heart = (c) => () => get(c, 'heart', 33, 11).got;
function* fireToIsland(c) {
  yield* c.run(15.4); yield* c.jump(19.8); yield* c.go(32); yield* c.until(heart(c));
  yield* c.go(20); yield* c.jump(15.6); yield* ride(c, 1.5, 3.8, 4);
  yield* c.run(6.8); yield* c.land(8); yield* c.go(9); yield* bounce(c, 6, 4.4, 4); yield* fireC(c);
}
export const mistakes = {
  // both take the gap in room a at a run without asking, fall, and come back up
  'jump blindly': {
    *fire(c) { yield* c.go(2); yield* c.run(4.6); yield* c.jump(14); yield* c.go(9); yield* bounce(c, 5, 3.8, 17); yield* fire(c); },
    *water(c) { yield* c.go(33); yield* c.run(30.4); yield* c.jump(21); yield* c.go(26); yield* bounce(c, 30, 31.2, 17); yield* water(c); },
  },
  // he takes the eye for his own business and presses moon in place five: the code starts over and they do it all again
  'wrong symbol for the eye': {
    *fire(c) {
      yield* fireA(c);
      yield* hop(c, 14.6, 11.4); yield* hop(c, 10.6, 7.2); yield* c.until(seq(c, 1)); yield* c.go(5);
      yield* hop(c, 7.4, 10.8); yield* c.until(seq(c, 3)); yield* c.go(13); yield* c.go(9);
      yield* c.until(() => code(c).i === 0); yield* c.go(11); yield* c.jump(14.6); yield* c.go(14.6);
      yield* fireB(c); yield* fireToIsland(c); yield* fireEnd(c);
    },
    *water(c) {
      yield* waterA(c); yield* hop(c, 21.4, 24.9); yield* c.go(28); yield* c.go(26);
      yield* c.until(seq(c, 2)); yield* c.go(23); yield* c.go(21.4);
      yield* c.until(() => code(c).i === 0); yield* c.until(() => c.ox() > 14);
      yield* waterB(c); yield* c.until(heart(c)); yield* waterToIsland(c); yield* waterEnd(c);
    },
  },
  // he leaves his plate while she is on the second stone: it sinks to the floor with her, she takes the spring and they start the crossing again
  'plate let go too early': {
    *fire(c) {
      yield* fireA(c); yield* fireB(c); yield* fireToIsland(c);
      yield* c.go(17); yield* c.until(() => get(c, 'lantern', 17, 4).lit); yield* c.go(19);
      yield* c.until(() => c.ox() > 25 && c.o.ground); yield* c.go(17); yield* c.until(() => c.orow() > 6.9); yield* c.until(() => c.orow() < 4.1 && c.o.ground);
      yield* fireEnd(c);
    },
    *water(c) {
      yield* waterA(c); yield* waterB(c); yield* c.until(heart(c)); yield* waterToIsland(c);
      yield* c.go(17.6); yield* c.until(() => c.on('his')); yield* c.until(upBy(c, 22, 'his'));
      yield* hop(c, 19.7, 22); yield* hop(c, 22.25, 25.5); yield* c.until(() => c.row > 6.9); yield* bounce(c, 20, 18.3, 4);
      yield* waterEnd(c);
    },
  },
  // after the lantern: she jumps too short at the end and lands in the lava; both are back on the island with everything solved
  'death after the lantern': {
    *fire(c) {
      yield* fireA(c); yield* fireB(c); yield* fireToIsland(c);
      yield* c.go(17); yield* c.until(() => get(c, 'lantern', 17, 4).lit); yield* c.go(19);
      yield* c.until(again(c)); yield* fireEnd(c);
    },
    *water(c) {
      yield* waterA(c); yield* waterB(c); yield* c.until(heart(c)); yield* waterToIsland(c);
      yield* c.go(17.6); yield* c.until(() => c.on('his')); yield* c.until(upBy(c, 22, 'his'));
      yield* hop(c, 19.7, 22); yield* hop(c, 22.25, 25.5); yield* c.go(25.75); yield UP; while (!again(c)()) yield c.s.status === 'play' ? c.air(28.05) : 0;
      yield* waterEnd(c);
    },
  },
  // she goes back for him: jumps down from the far side while he is in the gap, so his stones sink; both climb back and start over
  'far plate let go': {
    *fire(c) {
      yield* fireA(c); yield* fireB(c); yield* fireToIsland(c);
      yield* c.go(17); yield* c.until(() => get(c, 'lantern', 17, 4).lit);
      yield* c.go(19); yield* c.until(() => c.on('hers')); yield* c.until(upBy(c, 21.5, 'hers'));
      yield* hop(c, 19.7, 21.5); yield* hop(c, 21.7, 24); yield* c.until(() => c.row > 6.9); yield* bounce(c, 20, 18.3, 4);
      yield* c.until(() => c.ox() < 20 && c.o.ground); yield* fireEnd(c);
    },
    *water(c) {
      yield* waterA(c); yield* waterB(c); yield* c.until(heart(c)); yield* waterToIsland(c);
      yield* c.go(17.6); yield* c.until(() => c.on('his')); yield* c.until(upBy(c, 22, 'his'));
      yield* hop(c, 19.7, 22); yield* hop(c, 22.25, 25.5); yield* hop(c, 25.75, 29.2); yield* c.go(29);
      yield* c.until(() => c.ox() > 23.5 && c.o.ground); yield* c.go(28.8); yield* c.jump(25.4);
      yield* c.until(() => c.ox() < 20); yield* bounce(c, 20, 17.6, 4); yield* waterEnd(c);
    },
  },
};
