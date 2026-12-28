// Proof run for level 14. Entities are looked up by type and cell, or crates by id.
const at = (c, type, x, y) => c.L.ents.findIndex((d) => d.type === type && d.x === x && d.y === y);
const isOpen = (c, x, y) => { const k = at(c, 'platform', x, y), d = c.L.ents[k]; return () => Math.abs(c.ent(k).y - (d.py + d.dy * 32)) < 2; };
const boxX = (c, id) => (c.ent(c.L.ents.findIndex((d) => d.id === id)).x + 15) / 32 - 0.5;
const heart = (c) => c.ent(at(c, 'heart', 3, 5)).got;
const lit = (c, x, y) => c.ent(at(c, 'lantern', x, y)).lit;

// Get to the far side of a crate if needed, push it to column x and step back so that it can settle.
function* push(c, id, x) {
  const b = () => boxX(c, id), s = Math.sign(x - b()); // pushing towards s, standing on the other side
  if ((b() - c.x) * s < 0) { yield* c.go(b() + s * 1.5); yield* c.jump(b() - s * 1.5); }
  yield* c.go(b() - s * 1.2);
  let n = 0;
  while ((x - b()) * s > 0.15) { if (++n > 900) throw new Error(`crate ${id} is stuck at ${b().toFixed(2)}`); yield s > 0 ? 2 : 1; }
  yield* c.go(x - s * 1.4);
  yield* c.until(() => Math.abs(b() - x) < 0.02, 200);
}
function* ring(c, x) { yield* c.go(x); yield* c.jump(x); }
// Ride a fan until above row, then steer onto x.
function* ride(c, from, row, x) { yield* c.go(from); yield* c.until(() => c.row < row); while (!c.p.ground) yield c.toward(x); yield* c.go(x); }
const hop = function* (c, from, to) { yield* c.go(from); yield* c.jump(to); };

// ---- rooms a and b
export function* fireAB(c) {
  yield* push(c, 'a', 9);
  yield* c.until(isOpen(c, 12, 19));
  yield* c.jump(10.4);
  yield* c.go(13.4);
  yield* push(c, 'b', 18);
  yield* c.until(isOpen(c, 23, 19));
  yield* c.until(() => c.ox() > 24.5);
  yield* c.jump(19.4); yield* c.go(24);                                  // hold the mirror up for her
  yield* c.until(() => c.ox() > 28.6);
  yield* c.go(26);                                  // now she holds it
  yield* c.until(isOpen(c, 27, 19));
  yield* c.go(30);
  yield* ride(c, 31.6, 14.2, 29.6);
  yield* c.until(() => lit(c, 30, 15));
}
export function* waterAB(c) {
  yield* c.until(isOpen(c, 12, 19));
  yield* c.go(7.6); yield* c.jump(10.4);
  yield* c.until(() => c.ox() > 14);
  yield* c.go(13.4);
  yield* c.until(() => c.on('low'));
  yield* c.until(isOpen(c, 23, 19));
  yield* c.go(16.6); yield* c.jump(19.4);             // over the mirror
  yield* c.go(26);
  yield* c.until(isOpen(c, 27, 19));
  yield* c.go(29);
  yield* c.until(() => c.ox() > 28);
  yield* ride(c, 31.6, 14.2, 30);
  yield* c.until(() => lit(c, 30, 15));
}
// ---- room c
export function* fireC(c) {
  yield* c.go(27.5);
  yield* c.until(() => c.row < 10.1);
  yield* c.go(20.3);
  yield* push(c, 'm3', 16);
  yield* c.until(isOpen(c, 12, 9));
  yield* c.go(17.4); yield* c.jump(14.6);
  yield* push(c, 'm4', 8);
}
export function* waterC(c) {
  yield* c.go(24);
  yield* push(c, 'm2', 24);
  yield* push(c, 'm1', 20);
  yield* c.until(() => c.on('up'));
  yield* c.until(() => c.orow() < 10.1 && c.ox() < 26);
  yield* push(c, 'm1', 16);
  yield* push(c, 'm2', 20);
  yield* c.until(() => c.on('mid'));
  yield* c.until(() => c.ox() < 11.6);
  yield* hop(c, 21.5, 18.5);
  yield* push(c, 'm1', 8);
  yield* c.until(isOpen(c, 4, 14));
  yield* hop(c, 9.4, 6.4);
  yield* c.go(3);
  yield* ride(c, 1.6, 10, 3.2);
}
// ---- the last mirror travels up with them
export function* fireD(c) {
  yield* c.until(() => c.orow() < 10.1 && c.ox() < 3.6);
  yield* push(c, 'm4', 7);
  yield* c.go(8.6); yield* c.jump(5.6);
  yield* c.until(() => c.row < 5.1 && c.p.ground);
  yield* push(c, 'm4', 11);
  yield* c.until(() => c.on('home'));
  yield* c.go(4);
  yield* c.until(() => heart(c));
  yield* c.go(9);
  yield* c.until(() => lit(c, 9, 5));
  yield* home(c);
}
export function* waterD(c) {
  yield* c.until(() => boxX(c, 'm4') < 7.05 && Math.abs(c.ox() - 5.6) < 0.3 && c.orow() > 9.9);
  yield* c.run(4.6);
  yield* c.jump(5.8);
  yield* c.until(() => c.row < 5.1 && c.p.ground);
  yield* c.go(3.4);
  yield* c.until(() => heart(c));
  yield* c.go(9.4);
  yield* c.until(() => lit(c, 9, 5));
  yield* home(c);
}
function* home(c) {
  yield* hop(c, 9.6, 12.4);
  yield* hop(c, 13.1, 16.5);
  yield* hop(c, 17.1, 20.6);
  yield* c.until(isOpen(c, 23, 4));
  yield* hop(c, 24.1, 27.4);
  yield* c.exit();
}
export function* fire(c) { yield* fireAB(c); yield* fireC(c); yield* fireD(c); }
export function* water(c) { yield* waterAB(c); yield* waterC(c); yield* waterD(c); }

// ---- plausible mistakes: each must still be won
const crateAt = (c, id, x) => () => Math.abs(boxX(c, id) - x) < 0.3;
export const mistakes = {
  // the wrong one takes the lift: Lia walks into the lava, and they start again from the lantern
  'Lia rides up into the lava': {
    fire: function* (c) {
      yield* fireAB(c);
      yield* c.go(24); yield* push(c, 'm2', 24); yield* push(c, 'm1', 20);
      yield* c.until(() => c.s.deaths > 0 && c.s.status === 'play');
      yield* c.wait(5); yield* fireC(c); yield* fireD(c);
    },
    water: function* (c) {
      yield* waterAB(c);
      yield* c.go(27.6); yield* c.until(() => c.row < 10.1);
      yield* c.until(() => c.s.deaths > 0 && c.s.status === 'play', 1200, 1);
      yield* c.wait(5); yield* waterC(c); yield* waterD(c);
    },
  },
  // the two mirrors end up side by side, where neither can be pushed apart: the bell
  'mirrors jammed together': {
    fire,
    water: function* (c) {
      yield* waterAB(c);
      yield* c.go(23.4);
      yield* c.until(() => Math.abs(boxX(c, 'm2') - boxX(c, 'm1')) < 1.1, 600, 1);
      yield* hop(c, boxX(c, 'm2') + 1.3, boxX(c, 'm2')); yield* c.jump(boxX(c, 'm1') - 1.4);
      yield* ring(c, 11);
      yield* c.until(() => crateAt(c, 'm1', 18)() && crateAt(c, 'm2', 22)());
      yield* c.go(16.4); yield* c.jump(19.8); yield* c.go(20.6); yield* c.jump(23.6);
      yield* waterC(c); yield* waterD(c);
    },
  },
  // a mirror pushed over the edge into the shaft: Lia rings the bell and starts again
  'mirror lost down the shaft': {
    fire: function* (c) { yield* fireAB(c); yield* c.go(23.4); yield* c.jump(20.6); yield* c.until(() => boxX(c, 'm2') > 30.6); yield* c.until(crateAt(c, 'm2', 22)); yield* c.jump(23.6); yield* fireC(c); yield* fireD(c); },
    water: function* (c) {
      yield* waterAB(c);
      yield* c.go(24); yield* c.go(23.4); yield* c.jump(20.6);
      yield* c.until(() => boxX(c, 'm2') > 30.6, 900, 2);
      yield* c.go(20.4); yield* c.jump(16.6); yield* ring(c, 11);
      yield* c.until(crateAt(c, 'm2', 22));
      yield* c.go(16.4); yield* c.jump(19.8); yield* c.go(20.6); yield* c.jump(23.6);
      yield* waterC(c); yield* waterD(c);
    },
  },
  // Ishir runs ahead out of the airlock and up; he has to come back down for Lia
  'one goes ahead': {
    fire: function* (c) {
      yield* push(c, 'a', 9); yield* c.until(isOpen(c, 12, 19)); yield* c.jump(10.4); yield* c.go(13.4);
      yield* push(c, 'b', 18); yield* c.until(isOpen(c, 23, 19)); yield* c.jump(19.4); yield* c.go(26);
      yield* c.until(isOpen(c, 27, 19));
      yield* c.go(30); yield* ride(c, 31.6, 14.2, 29.6); yield* c.wait(60);
      yield* c.run(33.4); yield* c.land(33.6);                   // over the fan and down behind it
      yield* c.go(33); yield* c.until(() => c.p.ground); 
      while (c.x > 29.2) yield 1;
      yield* c.go(29); yield* c.until(() => c.ox() > 29);
      yield* c.go(30); yield* ride(c, 31.6, 14.2, 29.6);
      yield* c.until(() => lit(c, 30, 15));
      yield* fireC(c); yield* fireD(c);
    },
    water: function* (c) {
      yield* c.until(isOpen(c, 12, 19)); yield* c.go(7.6); yield* c.jump(10.4); yield* c.until(() => c.ox() > 25);
      yield* c.go(16.6); yield* c.jump(19.4); yield* c.go(24);   // she holds the mirror up for him
      yield* c.until(() => c.ox() > 30); yield* c.go(25);        // lets go, and is locked in
      yield* c.until(() => c.on('high') && Math.abs(c.ox() - 29) < 0.3); yield* c.until(isOpen(c, 27, 19));
      yield* c.go(30); yield* ride(c, 31.6, 14.2, 30);
      yield* c.until(() => lit(c, 30, 15));
      yield* waterC(c); yield* waterD(c);
    },
  },
  // the last mirror is pushed past the beam, between the pools: ring the bell upstairs, drop back and fetch it again
  'last mirror pushed too far': {
    fire: function* (c) {
      yield* fireAB(c); yield* fireC(c);
      yield* c.until(() => c.orow() < 10.1 && c.ox() < 3.6);
      yield* push(c, 'm4', 7); yield* c.go(8.6); yield* c.jump(5.6);
      yield* c.until(() => c.row < 5.1 && c.p.ground);
      yield* c.until(() => boxX(c, 'm4') > 16.4, 900, 2);
      yield* c.go(3.2);
yield 5; while (c.row < 7) yield c.toward(1.4);              // rings and falls through to the fan
      while (!c.p.ground) yield c.toward(3.2);
      yield* c.until(crateAt(c, 'm4', 10));
      yield* c.go(3.2);
      yield* c.go(8.6); yield* c.jump(11.4);
      yield* c.until(() => c.ox() < 3.6 && c.ent(at(c, 'platform', 5.5, 11)).y > 351); // the lift must be down before the crate goes on it
      yield* fireD(c);
    },
    water: function* (c) {
      yield* waterAB(c); yield* waterC(c);
      yield* c.until(() => boxX(c, 'm4') < 7.05 && Math.abs(c.ox() - 5.6) < 0.3 && c.orow() > 9.9);
      yield* c.go(4.3);                                           // sends him up, stays below
      yield* c.until(() => boxX(c, 'm4') > 16.4); yield* c.until(crateAt(c, 'm4', 10));
      yield* c.until(() => c.ox() > 11); yield* c.go(3.2);
      yield* waterD(c);
    },
  },
};
